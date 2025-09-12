import fetch from "node-fetch";
import * as cheerio from "cheerio";
import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL: 0 }); // manejamos TTL manualmente

interface CachedItem {
  url: string;
  expiresAt?: number;
}

function normalizeReelUrl(url: string): string {
  let u = url.trim();
  if (!u.endsWith("/")) u += "/";
  return u;
}

function looksLikeAvatar(cdnUrl: string): boolean {
  // Heurísticas típicas de avatar de Instagram (CDN):
  // - tamaños s150x150
  // - profile_pic en efg
  // - path con t51.2885-19 (avatars)
  return /s150x150|profile_pic|\/t51\.2885-19\//i.test(cdnUrl);
}

function parseExpiryFromCdnUrl(cdnUrl: string): number | null {
  try {
    const u = new URL(cdnUrl);
    const oe = u.searchParams.get("oe"); // suele venir en HEX (epoch)
    if (!oe) return null;
    const ts = parseInt(oe, 16);
    if (Number.isFinite(ts)) return ts * 1000; // ms
    return null;
  } catch {
    return null;
  }
}

async function fetchText(url: string, headers: Record<string, string> = {}): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      ...headers,
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
}

// Hace una petición liviana para comprobar si el link sigue vivo.
// Algunos edges responden mal a HEAD; usamos GET con Range 0-0 como fallback.
async function isAlive(url: string): Promise<boolean> {
  try {
    let res = await fetch(url, { 
      method: "HEAD",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      }
    });
    if (res.ok) return true;
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, { 
        method: "GET", 
        headers: { 
          Range: "bytes=0-0",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        } 
      });
      return res.ok;
    }
    return false;
  } catch {
    return false;
  }
}

// Scrape del embed para sacar og:image (sin login), evitando avatares
async function fetchThumbFromEmbed(reelUrl: string): Promise<string> {
  const embedUrl = normalizeReelUrl(reelUrl) + "embed/";
  console.log(`Trying embed: ${embedUrl}`);
  const html = await fetchText(embedUrl);
  const $ = cheerio.load(html);
  const candidates: string[] = [];
  
  $('meta[property="og:image"]').each((_, el) => {
    const c = $(el).attr("content");
    if (c) candidates.push(c);
  });
  
  $("img[src]").each((_, el) => {
    const c = $(el).attr("src");
    if (c && c.includes('instagram.com') && !c.includes('data:')) candidates.push(c);
  });
  
  console.log(`Embed candidates: ${candidates.length}`);
  const good = candidates.find((u) => !looksLikeAvatar(u));
  if (!good) throw new Error("Embed devolvió avatar o nada");
  console.log(`Embed success: ${good}`);
  return good;
}

// Scrape de la página normal del Reel
async function fetchThumbFromWatchPage(reelUrl: string): Promise<string> {
  console.log(`Trying watch page: ${reelUrl}`);
  const html = await fetchText(normalizeReelUrl(reelUrl));
  const $ = cheerio.load(html);

  const og = $('meta[property="og:image"]').attr("content");
  if (og && !looksLikeAvatar(og)) {
    console.log(`Watch page og:image success: ${og}`);
    return og;
  }

  const ldBlocks = $('script[type="application/ld+json"]').map((_, el) => $(el).text()).get();
  for (const blob of ldBlocks) {
    try {
      const data = JSON.parse(blob);
      const arr = Array.isArray(data) ? data : [data];
      for (const item of arr) {
        const t = item?.thumbnailUrl || item?.image || item?.video?.thumbnailUrl || item?.mainEntity?.thumbnailUrl;
        const first = Array.isArray(t) ? t?.[0] : t;
        if (first && !looksLikeAvatar(first)) {
          console.log(`Watch page LD+JSON success: ${first}`);
          return first;
        }
      }
    } catch {}
  }
  throw new Error("Watch page no trajo cover útil");
}

// Fallback JSON no oficial (?__a=1)
async function fetchThumbFromA1(reelUrl: string): Promise<string> {
  const url = normalizeReelUrl(reelUrl) + "?__a=1&__d=dis";
  console.log(`Trying a=1: ${url}`);
  const txt = await fetchText(url);
  const data = JSON.parse(txt);
  
  const cand =
    data?.graphql?.shortcode_media?.display_url ||
    data?.graphql?.shortcode_media?.thumbnail_src ||
    data?.items?.[0]?.image_versions2?.candidates?.[0]?.url ||
    null;
    
  if (cand && !looksLikeAvatar(cand)) {
    console.log(`a=1 success: ${cand}`);
    return cand;
  }
  throw new Error("a=1 no trajo cover");
}

// Construir URL del reel desde video ID
function buildReelUrl(videoId: string): string {
  // Si ya es una URL completa, usarla
  if (videoId.startsWith('https://')) {
    return videoId;
  }
  // Si es solo el ID, construir la URL
  return `https://www.instagram.com/reel/${videoId}/`;
}

// API principal: siempre te devuelve un thumbnail **vigente**
export async function getFreshReelThumb(videoId: string): Promise<string> {
  // Manejar placeholders
  if (!videoId || videoId.includes('PLACEHOLDER') || videoId.includes('placeholder')) {
    throw new Error('Video ID is placeholder or invalid');
  }

  const reelUrl = buildReelUrl(videoId);
  const key = new URL(normalizeReelUrl(reelUrl)).pathname; // /reel/SHORTCODE/
  
  console.log(`Getting thumbnail for ${videoId} -> ${reelUrl}`);
  
  const cached = cache.get(key) as CachedItem | undefined;
  if (cached) {
    // 1) si tenemos expiry y no venció, devolvémoslo
    if (cached.expiresAt && Date.now() < cached.expiresAt) {
      console.log(`Using cached thumbnail (not expired): ${cached.url}`);
      return cached.url;
    }
    // 2) o si sigue vivo en el CDN, devolvémoslo
    if (await isAlive(cached.url)) {
      console.log(`Using cached thumbnail (still alive): ${cached.url}`);
      return cached.url;
    }
    console.log(`Cached thumbnail expired or dead, refreshing...`);
  }

  // Intentos: embed -> watch page -> a=1
  const sources = [fetchThumbFromEmbed, fetchThumbFromWatchPage, fetchThumbFromA1];
  let fresh: string | undefined;
  let lastErr: Error | undefined;
  
  for (const fn of sources) {
    try {
      fresh = await fn(reelUrl);
      if (fresh) break;
    } catch (err) {
      lastErr = err as Error;
      console.log(`Source failed: ${err}`);
    }
  }

  if (!fresh) {
    throw new Error(`All thumbnail sources failed. Last error: ${lastErr?.message || 'Unknown error'}`);
  }

  // Cache con TTL basado en expiración del CDN
  const expiresAt = parseExpiryFromCdnUrl(fresh);
  cache.set(key, { url: fresh, expiresAt: expiresAt || undefined });
  console.log(`Fresh thumbnail cached: ${fresh}`);
  
  return fresh;
}