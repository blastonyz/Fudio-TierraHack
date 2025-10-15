import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import SaveToCollectionModal from "./SaveToCollectionModal";
import LazyImage from "./LazyImage";

interface Recipe {
  id: string;
  title: string;
  description: string;
  creatorName: string;
  creatorInstagram?: string;
  creatorTiktok?: string;
  imageUrl: string;
  videoUrl: string;
  difficulty: string;
  cookingTimeMinutes: number;
  ingredients: string[];
  tags: string[];
  isSaved: boolean;
}

interface RecipeCardProps {
  recipe: Recipe;
}

export default function RecipeCard({ recipe }: RecipeCardProps) {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [showSaveModal, setShowSaveModal] = useState(false);
  

  const handleSaveClick = () => {
    if (!isAuthenticated) {
      toast({
        title: "Inicia sesión",
        description: "Necesitas una cuenta para guardar recetas",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/access";
      }, 1000);
      return;
    }
    
    setShowSaveModal(true);
  };

  const handleOpenVideo = () => {
    // Extraer el ID del reel y validar
    const getReelData = (videoId: string) => {
      // No abrir si es placeholder
      if (videoId.includes('PLACEHOLDER') || videoId.includes('placeholder')) {
        toast({
          title: "Video no disponible",
          description: "El video de esta receta aún no está configurado",
          variant: "destructive",
        });
        return null;
      }

      // Extraer el ID del reel de la URL o usar directamente si es solo el ID
      let reelId = videoId;
      if (videoId.startsWith('https://')) {
        const match = videoId.match(/reel\/([A-Za-z0-9_-]+)/);
        reelId = match ? match[1] : videoId;
      }

      return {
        reelId,
        webUrl: `https://www.instagram.com/reel/${reelId}`
      };
    };
    
    const reelData = getReelData(recipe.videoUrl);
    if (!reelData) return;

    const userAgent = navigator.userAgent;
    const isAndroid = /Android/i.test(userAgent);
    const isIOS = /iPhone|iPad|iPod/i.test(userAgent);
    const isIpadOS = navigator.maxTouchPoints > 1 && /Macintosh/i.test(userAgent);
    
    if (isAndroid) {
      // Android: usar intent URL para abrir directamente en la app de Instagram
      const intentUrl = `intent://instagram.com/reel/${reelData.reelId}#Intent;package=com.instagram.android;scheme=https;end`;
      window.location.href = intentUrl;
    } else if (isIOS || isIpadOS) {
      // iOS/iPadOS: usar window.location.href para activar Universal Links
      // iOS automáticamente detecta y ofrece abrir en la app de Instagram
      window.location.href = reelData.webUrl;
    } else {
      // Desktop: abrir en nueva pestaña
      window.open(reelData.webUrl, '_blank');
    }
  };

  const handleOpenCreatorProfile = () => {
    if (recipe.creatorInstagram) {
      // Extraer el username usando normalizeHandle
      const normalizedHandle = normalizeHandle(recipe.creatorInstagram);
      const username = normalizedHandle.replace('@', '');
      
      if (username) {
        // URL de Instagram que el sistema puede detectar para abrir la app nativa
        const instagramUrl = `https://www.instagram.com/${username}/`;
        window.open(instagramUrl, '_blank');
      }
    } else if (recipe.creatorTiktok) {
      window.open(`https://tiktok.com/@${recipe.creatorTiktok.replace('@', '')}`, '_blank');
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    const labels: Record<string, string> = {
      muy_facil: "Muy fácil",
      facil: "Fácil",
      media: "Media",
      avanzada: "Avanzada",
    };
    return labels[difficulty] || difficulty;
  };

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    return truncated.substring(0, lastSpace) + '…';
  };

  const normalizeHandle = (input: string): string => {
    if (!input) return '';
    
    // Lowercase y trim PRIMERO
    let handle = input.trim().toLowerCase();
    
    // Guards: Detectar domain-only (sin path después del dominio) y retornar vacío
    if (/^(https?:\/\/)?(www\.)?instagram\.com(?:[?#]|$)/.test(handle)) return '';
    if (/^(https?:\/\/)?(www\.)?tiktok\.com(?:[?#]|$)/.test(handle)) return '';
    
    // Eliminar dominios SOLO si tienen path (/)
    handle = handle.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '');
    handle = handle.replace(/^(https?:\/\/)?(www\.)?tiktok\.com\/@?/, '');
    
    // Eliminar cualquier @ al inicio
    handle = handle.replace(/^@+/, '');
    
    // Si está vacío, retornar vacío
    if (!handle) return '';
    
    // Dividir por /, ?, #
    const parts = handle.split(/[/?#]/);
    
    // Manejar URLs de contenido (Instagram y TikTok)
    if (parts.length > 1 && ['reel', 'p', 'tv', 'stories', 'video'].includes(parts[0])) {
      // Para stories, el username está en la segunda posición: stories/username/ID
      if (parts[0] === 'stories' && parts[1]) {
        handle = parts[1];
      } else {
        // Para otros tipos de contenido, no podemos extraer el username
        return '';
      }
    } else {
      // Tomar solo la primera parte
      handle = parts[0];
    }
    
    // Limpiar espacios finales
    handle = handle.trim();
    
    // Si está vacío, retornar vacío
    if (!handle) return '';
    
    // Agregar @ y retornar
    return `@${handle}`;
  };

  const getCreatorHandle = () => {
    // Intentar Instagram primero
    if (recipe.creatorInstagram) {
      const handle = normalizeHandle(recipe.creatorInstagram);
      if (handle) return handle;
    }
    
    // Intentar TikTok
    if (recipe.creatorTiktok) {
      const handle = normalizeHandle(recipe.creatorTiktok);
      if (handle) return handle;
    }
    
    // Fallback al nombre del creador
    return normalizeHandle(recipe.creatorName) || '@creator';
  };

  return (
    <>
    <div 
      className="recipe-card glass-card rounded-2xl overflow-hidden shadow-lg border border-border/50 animate-fade-in hover:shadow-xl hover:scale-[1.02] transition-all duration-300 cursor-pointer"
      onClick={handleOpenVideo}
      data-testid={`card-recipe-${recipe.id}`}
    >
      {/* Recipe Image Container - Formato 9:16 exacto */}
      <div className="relative overflow-hidden" style={{ aspectRatio: '9/16' }}>
        <LazyImage
          src={recipe.imageUrl}
          alt={`${recipe.title} recipe`}
          className="w-full h-full object-cover transition-transform duration-500"
          data-testid={`img-recipe-${recipe.id}`}
        />
        
        {/* Gradient Overlay para legibilidad - Más sutil para mayor visualización */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"></div>
        
        {/* Difficulty Badge - Top Left - More Transparent */}
        <div className="absolute top-3 left-3 px-2 py-1 bg-black/30 backdrop-blur-sm rounded-lg z-10">
          <div className="flex items-center space-x-1">
            <i className="fas fa-signal text-green-300/60 text-xs"></i>
            <span className="text-xs font-medium text-white/60">{getDifficultyLabel(recipe.difficulty)}</span>
          </div>
        </div>
        
        {/* Enhanced Save Button with better animation */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSaveClick();
          }}
          className={`absolute top-3 right-3 w-10 h-10 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg transition-all duration-300 z-10 group ${
            recipe.isSaved 
              ? "bg-red-50/95 border-2 border-red-200 hover:bg-red-100/95 hover:border-red-300 hover:scale-110" 
              : "bg-white/95 border-2 border-gray-200 hover:bg-white hover:border-red-200 hover:scale-110"
          }`}
          data-testid={`button-save-recipe-${recipe.id}`}
        >
          {recipe.isSaved ? (
            <i className="fas fa-heart text-lg text-red-500 animate-pulse group-hover:scale-110 transition-transform duration-200"></i>
          ) : (
            <i className="far fa-heart text-lg text-gray-600 group-hover:text-red-500 group-hover:scale-110 transition-all duration-200"></i>
          )}
        </button>

        {/* Content Overlay - Posicionado más bajo para mayor visualización de la imagen */}
        <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
          {/* Title - Más compacto */}
          <h3 className="font-bold text-base text-white line-clamp-2 leading-tight mb-2">
            {recipe.title}
          </h3>

          {/* Mini descripción del plato - Destacada pero compacta */}
          <div className="mb-2">
            <p className="text-xs text-white font-bold leading-snug line-clamp-2">
              {truncateText(recipe.description, 90)}
            </p>
          </div>
          
          {/* Creator */}
          <div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenCreatorProfile();
              }}
              className="text-xs font-semibold text-white/90 hover:text-white hover:underline transition-all duration-200"
              data-testid={`link-creator-${recipe.id}`}
            >
              {getCreatorHandle()}
            </button>
          </div>

        </div>
      </div>
    </div>

    {/* Save to Collection Modal - Rendered outside the clickable card */}
    <SaveToCollectionModal
      isOpen={showSaveModal}
      onClose={() => setShowSaveModal(false)}
      recipe={{
        id: recipe.id,
        title: recipe.title,
        isSaved: recipe.isSaved,
      }}
    />
    </>
  );
}
