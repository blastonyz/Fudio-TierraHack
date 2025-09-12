// @ts-ignore - InstagramDownloader types
import InstagramDownloader from "@xncn/instadownloader";

/**
 * Service for getting Instagram media thumbnails using @xncn/instadownloader
 */

interface MediaItem {
  type?: string;
  api?: string;
  thumbnail?: string;
  media?: string;
}

interface InstagramData {
  title?: string;
  media?: MediaItem[];
}

export async function getInstagramThumbnail(instagramUrl: string): Promise<string> {
  console.log('🔍 [Instagram Service] Starting thumbnail extraction...');
  console.log('📍 [Instagram Service] URL received:', instagramUrl);
  
  try {
    // Validate URL format
    if (!instagramUrl || typeof instagramUrl !== 'string') {
      console.error('❌ [Instagram Service] Invalid URL provided:', instagramUrl);
      throw new Error('Invalid Instagram URL provided');
    }
    
    // Log the attempt
    console.log('⚡ [Instagram Service] Calling InstagramDownloader with:');
    console.log('   - URL:', instagramUrl);
    console.log('   - Retry count: 2');
    
    // Call the Instagram downloader
    const startTime = Date.now();
    
    // Try different ways to call the downloader
    let data: InstagramData;
    try {
      console.log('🔄 [Instagram Service] Calling InstagramDownloader...');
      data = await InstagramDownloader({
        retryCount: 2,
        url: instagramUrl,
      });
    } catch (error) {
      console.log('⚠️ [Instagram Service] First method failed, trying with minimal parameters...');
      // Try with minimal parameters but still include retryCount
      data = await InstagramDownloader({
        retryCount: 1,
        url: instagramUrl,
      });
    }
    
    const endTime = Date.now();
    
    console.log(`✅ [Instagram Service] API call completed in ${endTime - startTime}ms`);
    console.log('📦 [Instagram Service] Raw response received:');
    console.log('   - Title:', data.title || 'N/A');
    console.log('   - Media count:', data.media ? data.media.length : 0);
    
    // Log detailed media information
    if (data.media && data.media.length > 0) {
      console.log('🎬 [Instagram Service] Media details:');
      data.media.forEach((item, index) => {
        console.log(`   [${index}] Type: ${item.type || 'Unknown'}`);
        console.log(`   [${index}] API: ${item.api || 'Unknown'}`);
        console.log(`   [${index}] Has thumbnail: ${!!item.thumbnail}`);
        console.log(`   [${index}] Has media: ${!!item.media}`);
        if (item.thumbnail) {
          console.log(`   [${index}] Thumbnail URL: ${item.thumbnail}`);
        }
      });
      
      // Extract the thumbnail from the first media item
      const firstMedia = data.media[0];
      if (firstMedia.thumbnail) {
        console.log('🖼️ [Instagram Service] Successfully extracted thumbnail URL');
        console.log('🎯 [Instagram Service] Final thumbnail:', firstMedia.thumbnail);
        return firstMedia.thumbnail;
      } else {
        console.error('❌ [Instagram Service] First media item has no thumbnail');
        throw new Error('No thumbnail found in media');
      }
    } else {
      console.error('❌ [Instagram Service] No media items found in response');
      console.log('📋 [Instagram Service] Full response:', JSON.stringify(data, null, 2));
      throw new Error('No media found in Instagram response');
    }
    
  } catch (error: any) {
    console.error('💥 [Instagram Service] Error occurred:');
    console.error('   - Error type:', error.constructor.name);
    console.error('   - Error message:', error.message);
    console.error('   - Error stack:', error.stack);
    
    // Log additional context for debugging
    console.error('🔍 [Instagram Service] Debug context:');
    console.error('   - Original URL:', instagramUrl);
    console.error('   - Timestamp:', new Date().toISOString());
    
    // Re-throw with additional context
    throw new Error(`Instagram thumbnail extraction failed: ${error.message}`);
  }
}

/**
 * Helper function to build Instagram URL from post ID
 */
export function buildInstagramUrl(postId: string): string {
  console.log('🔗 [Instagram Service] Building Instagram URL from post ID:', postId);
  
  if (!postId || typeof postId !== 'string') {
    console.error('❌ [Instagram Service] Invalid post ID:', postId);
    throw new Error('Invalid post ID provided');
  }
  
  // Clean the post ID (remove any existing URL parts)
  const cleanPostId = postId.replace(/.*\/p\//, '').replace(/\/.*$/, '');
  console.log('🧹 [Instagram Service] Cleaned post ID:', cleanPostId);
  
  const fullUrl = `https://www.instagram.com/p/${cleanPostId}/`;
  console.log('✅ [Instagram Service] Built Instagram URL:', fullUrl);
  
  return fullUrl;
}

/**
 * Fallback function using the original scraping method
 */
async function getInstagramThumbnailFallback(postId: string): Promise<string> {
  console.log('🔄 [Instagram Service] Using fallback scraping method for:', postId);
  
  try {
    // Import the original thumbnail extraction function
    const { getFreshReelThumb } = await import('./instagram-thumbnail.ts');
    
    console.log('🔧 [Instagram Service] Calling original scraping method...');
    const thumbnailUrl = await getFreshReelThumb(postId);
    
    console.log('✅ [Instagram Service] Fallback method succeeded:', thumbnailUrl);
    return thumbnailUrl;
    
  } catch (error: any) {
    console.error('💥 [Instagram Service] Fallback method also failed:', error.message);
    throw new Error(`Both new library and fallback scraping failed: ${error.message}`);
  }
}

/**
 * Main function that combines URL building and thumbnail extraction with fallback
 */
export async function getInstagramThumbnailFromPostId(postId: string): Promise<string> {
  console.log('🚀 [Instagram Service] Starting full process for post ID:', postId);
  
  try {
    // First try the new library method
    console.log('🆕 [Instagram Service] Attempting new library method first...');
    
    const instagramUrl = buildInstagramUrl(postId);
    const thumbnailUrl = await getInstagramThumbnail(instagramUrl);
    
    console.log('🎉 [Instagram Service] New library method succeeded!');
    console.log('📤 [Instagram Service] Returning thumbnail URL:', thumbnailUrl);
    
    return thumbnailUrl;
    
  } catch (error: any) {
    console.warn('⚠️ [Instagram Service] New library method failed, trying fallback...');
    console.warn('   - Library error:', error.message);
    
    try {
      // Try the fallback method with original scraping
      const fallbackThumbnail = await getInstagramThumbnailFallback(postId);
      
      console.log('🎯 [Instagram Service] Fallback method successful!');
      console.log('📤 [Instagram Service] Returning fallback thumbnail URL:', fallbackThumbnail);
      
      return fallbackThumbnail;
      
    } catch (fallbackError: any) {
      console.error('💥 [Instagram Service] Both methods failed for post ID:', postId);
      console.error('   - Library error:', error.message);
      console.error('   - Fallback error:', fallbackError.message);
      
      throw new Error(`All Instagram thumbnail extraction methods failed. Library: ${error.message}, Fallback: ${fallbackError.message}`);
    }
  }
}