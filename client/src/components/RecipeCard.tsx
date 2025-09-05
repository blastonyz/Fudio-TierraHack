import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import SaveToCollectionModal from "./SaveToCollectionModal";
import LazyImage from "./LazyImage";
import { usePexelsImage } from "@/hooks/usePexelsImage";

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
  
  // Get Instagram thumbnail or fallback to Pexels
  const getInstagramThumbnail = (videoId: string) => {
    // Si no hay videoId o es placeholder, return null para usar Pexels
    if (!videoId || videoId.includes('PLACEHOLDER') || videoId.includes('placeholder')) {
      return null;
    }
    
    // Si ya es una URL completa, extraer el ID
    if (videoId.startsWith('https://')) {
      const match = videoId.match(/\/(?:reel|p)\/([A-Za-z0-9_-]+)/);
      if (match) {
        videoId = match[1];
      } else {
        return null;
      }
    }
    
    // Probar usando el thumbnail embed de Instagram
    // Instagram expone thumbnails a través de su embed system
    try {
      return `https://www.instagram.com/p/${videoId}/media/?size=m`;
    } catch (error) {
      console.log('Instagram thumbnail failed, using Pexels fallback');
      return null;
    }
  };

  const instagramImageUrl = getInstagramThumbnail(recipe.videoUrl);
  const { imageUrl, alt, isUsingPexels, photographer } = usePexelsImage(recipe.title, instagramImageUrl || recipe.imageUrl);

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
    // Construir la URL completa de Instagram automáticamente
    const getVideoUrl = (videoId: string) => {
      // Si ya es una URL completa, usarla tal como está
      if (videoId.startsWith('https://')) {
        return videoId;
      }
      // Si es solo el ID, construir la URL
      return `https://www.instagram.com/reel/${videoId}`;
    };
    
    window.open(getVideoUrl(recipe.videoUrl), '_blank');
  };

  const handleOpenCreatorProfile = () => {
    if (recipe.creatorInstagram) {
      // If creatorInstagram already contains the full URL, use it directly
      if (recipe.creatorInstagram.startsWith('https://')) {
        window.open(recipe.creatorInstagram, '_blank');
      } else {
        // Otherwise, construct the URL
        window.open(`https://instagram.com/${recipe.creatorInstagram.replace('@', '')}`, '_blank');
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
          src={imageUrl || recipe.imageUrl}
          alt={alt}
          className="w-full h-full object-cover transition-transform duration-500"
          data-testid={`img-recipe-${recipe.id}`}
        />
        
        {/* Pexels Attribution - Only show if using Pexels image */}
        {isUsingPexels && photographer && (
          <div className="absolute bottom-1 right-1 px-1 py-0.5 bg-black/50 backdrop-blur-sm rounded text-xs text-white/70">
            📸 {photographer}
          </div>
        )}
        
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
          
          {/* Creator y tiempo - mismo peso visual para armonía */}
          <div className="mb-2 flex items-center justify-between">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenCreatorProfile();
              }}
              className="text-xs font-semibold text-white/90 hover:text-white hover:underline transition-all duration-200"
              data-testid={`link-creator-${recipe.id}`}
            >
              @{recipe.creatorName}
              {recipe.creatorInstagram && (
                <span className="ml-1 text-white/70">({recipe.creatorInstagram.replace('https://www.instagram.com/', '').replace('@', '')})</span>
              )}
            </button>
            <div className="flex items-center space-x-1">
              <i className="fas fa-clock text-orange-300/70 text-xs"></i>
              <span className="text-xs font-semibold text-white/90">{recipe.cookingTimeMinutes}min</span>
            </div>
          </div>

          {/* Mini descripción del plato - Destacada pero compacta */}
          <div className="mb-2">
            <p className="text-xs text-white font-bold leading-snug line-clamp-2">
              {truncateText(recipe.description, 90)}
            </p>
          </div>

          {/* Tags - Más compactos */}
          {recipe.tags && recipe.tags.length > 0 && (
            <div className="flex gap-1">
              {recipe.tags.slice(0, 2).map((tag, index) => (
                <span key={index} className="px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white text-xs rounded-full font-medium">
                  #{tag}
                </span>
              ))}
              {recipe.tags.length > 2 && (
                <span className="px-1.5 py-0.5 bg-white/15 backdrop-blur-sm text-white/70 text-xs rounded-full font-medium">
                  +{recipe.tags.length - 2}
                </span>
              )}
            </div>
          )}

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
