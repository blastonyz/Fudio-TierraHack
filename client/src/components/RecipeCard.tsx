import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";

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

  const saveMutation = useMutation({
    mutationFn: async (isSaving: boolean) => {
      if (isSaving) {
        await apiRequest('POST', `/api/recipes/${recipe.id}/save`);
      } else {
        await apiRequest('DELETE', `/api/recipes/${recipe.id}/save`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipes/saved"] });
      queryClient.invalidateQueries({ queryKey: ["/api/search"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }

      toast({
        title: "Error",
        description: "No se pudo guardar la receta.",
        variant: "destructive",
      });
    },
  });

  const handleSaveToggle = () => {
    saveMutation.mutate(!recipe.isSaved);
  };

  const handleOpenVideo = () => {
    window.open(recipe.videoUrl, '_blank');
  };

  const handleOpenCreatorProfile = () => {
    if (recipe.creatorInstagram) {
      window.open(`https://instagram.com/${recipe.creatorInstagram.replace('@', '')}`, '_blank');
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
    <div 
      className="recipe-card glass-card rounded-2xl overflow-hidden shadow-lg border border-border/50 animate-fade-in hover:shadow-xl hover:scale-[1.02] transition-all duration-300 cursor-pointer"
      onClick={handleOpenVideo}
      data-testid={`card-recipe-${recipe.id}`}
    >
      {/* Recipe Image Container - Formato 9:16 exacto */}
      <div className="relative overflow-hidden" style={{ aspectRatio: '9/16' }}>
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          className="w-full h-full object-cover transition-transform duration-500"
          data-testid={`img-recipe-${recipe.id}`}
        />
        
        {/* Gradient Overlay para legibilidad */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
        
        {/* Bookmark Button - Único elemento no clickeable */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSaveToggle();
          }}
          disabled={saveMutation.isPending}
          className="absolute top-3 right-3 w-9 h-9 bg-white/95 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg hover:scale-110 transition-all duration-300 hover:bg-white z-10"
          data-testid={`button-save-recipe-${recipe.id}`}
        >
          <i 
            className={`text-base transition-all duration-300 ${
              recipe.isSaved 
                ? "fas fa-heart text-red-500" 
                : "far fa-heart text-muted-foreground hover:text-red-400"
            }`}
          ></i>
        </button>

        {/* Content Overlay - Todo sobre la imagen */}
        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
          {/* Title */}
          <h3 className="font-bold text-lg text-white line-clamp-2 leading-tight mb-2">
            {recipe.title}
          </h3>
          
          {/* Creator destacado - Como @kulinariarecetas */}
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-8 h-8 food-gradient rounded-full flex items-center justify-center shadow-lg">
              <i className="fas fa-chef-hat text-white text-sm"></i>
            </div>
            <div className="flex-1 min-w-0">
              {recipe.creatorInstagram ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenCreatorProfile();
                  }}
                  className="text-sm font-bold text-white hover:text-primary transition-colors truncate block"
                  data-testid={`button-creator-${recipe.id}`}
                >
                  @{recipe.creatorInstagram.replace('@', '')}
                </button>
              ) : recipe.creatorTiktok ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenCreatorProfile();
                  }}
                  className="text-sm font-bold text-white hover:text-primary transition-colors truncate block"
                  data-testid={`button-creator-${recipe.id}`}
                >
                  @{recipe.creatorTiktok.replace('@', '')}
                </button>
              ) : (
                <span className="text-sm font-bold text-white truncate block">
                  {recipe.creatorName}
                </span>
              )}
              <div className="flex items-center space-x-2 mt-0.5">
                {recipe.creatorInstagram && (
                  <i className="fab fa-instagram text-pink-300 text-xs"></i>
                )}
                {recipe.creatorTiktok && (
                  <i className="fab fa-tiktok text-white text-xs"></i>
                )}
                <span className="text-xs text-white/80">Chef</span>
              </div>
            </div>
          </div>

          {/* Stats y Tags en la parte inferior */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-1">
                <i className="fas fa-clock text-orange-300 text-xs"></i>
                <span className="text-xs font-medium text-white">{recipe.cookingTimeMinutes}min</span>
              </div>
              
              <div className="flex items-center space-x-1">
                <i className="fas fa-signal text-green-300 text-xs"></i>
                <span className="text-xs font-medium text-white">{getDifficultyLabel(recipe.difficulty)}</span>
              </div>
            </div>

            {/* Tags - Máximo 2 para no saturar */}
            {recipe.tags && recipe.tags.length > 0 && (
              <div className="flex gap-1">
                {recipe.tags.slice(0, 2).map((tag, index) => (
                  <span key={index} className="px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white text-xs rounded-full font-medium">
                    #{tag}
                  </span>
                ))}
                {recipe.tags.length > 2 && (
                  <span className="px-2 py-0.5 bg-white/15 backdrop-blur-sm text-white/70 text-xs rounded-full font-medium">
                    +{recipe.tags.length - 2}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
