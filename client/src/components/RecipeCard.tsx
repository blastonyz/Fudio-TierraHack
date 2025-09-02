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
    <div className="recipe-card glass-card rounded-2xl overflow-hidden shadow-lg border border-border/50 animate-fade-in hover:shadow-xl transition-all duration-300">
      {/* Recipe Image Container - Vertical aspect ratio */}
      <div className="relative overflow-hidden">
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          className="w-full h-48 object-cover cursor-pointer transition-transform duration-500 hover:scale-110"
          onClick={handleOpenVideo}
          data-testid={`img-recipe-${recipe.id}`}
        />
        
        {/* Play Button Overlay - Mejorado */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 hover:opacity-100 transition-all duration-300 flex items-center justify-center cursor-pointer"
             onClick={handleOpenVideo}>
          <div className="w-14 h-14 bg-white/95 backdrop-blur-sm rounded-full flex items-center justify-center shadow-xl hover:scale-110 transition-all duration-300">
            <i className="fas fa-play text-primary text-lg ml-0.5"></i>
          </div>
        </div>

        {/* Bookmark Button - Mejorado */}
        <button
          onClick={handleSaveToggle}
          disabled={saveMutation.isPending}
          className="absolute top-3 right-3 w-9 h-9 bg-white/95 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg hover:scale-110 transition-all duration-300 hover:bg-white"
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

        {/* Difficulty Badge - Mejorado */}
        <div className="absolute bottom-3 left-3">
          <span className="px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-xl text-xs font-semibold text-foreground shadow-lg border border-white/20">
            <i className="fas fa-signal mr-1.5 text-primary"></i>
            {getDifficultyLabel(recipe.difficulty)}
          </span>
        </div>

        {/* Tiempo Badge */}
        <div className="absolute bottom-3 right-3">
          <span className="px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-xl text-xs font-semibold text-white shadow-lg">
            <i className="fas fa-clock mr-1.5 text-orange-400"></i>
            {recipe.cookingTimeMinutes}min
          </span>
        </div>
      </div>

      {/* Recipe Content */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-bold text-base text-foreground line-clamp-2 leading-tight mb-2">
            {recipe.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {truncateText(recipe.description, 80)}
          </p>
        </div>

        {/* Tags */}
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            {recipe.tags.slice(0, 2).map((tag, index) => (
              <span key={index} className="px-2.5 py-1 bg-primary/10 text-primary text-xs rounded-full font-medium">
                #{tag}
              </span>
            ))}
            {recipe.tags.length > 2 && (
              <span className="px-2.5 py-1 bg-muted/50 text-muted-foreground text-xs rounded-full font-medium">
                +{recipe.tags.length - 2}
              </span>
            )}
          </div>
        )}

        {/* Creator Section - Mejorado */}
        <div className="flex items-center space-x-3 pt-2">
          <div className="w-8 h-8 food-gradient rounded-full flex items-center justify-center shadow-md">
            <i className="fas fa-chef-hat text-white text-xs"></i>
          </div>
          <div className="flex-1 min-w-0">
            {(recipe.creatorInstagram || recipe.creatorTiktok) ? (
              <button
                onClick={handleOpenCreatorProfile}
                className="text-sm font-semibold text-foreground hover:text-primary transition-colors truncate block"
                data-testid={`button-creator-${recipe.id}`}
              >
                {recipe.creatorName}
              </button>
            ) : (
              <span className="text-sm font-semibold text-foreground truncate block">{recipe.creatorName}</span>
            )}
            <div className="flex items-center space-x-2 mt-0.5">
              {recipe.creatorInstagram && (
                <i className="fab fa-instagram text-pink-500 text-xs"></i>
              )}
              {recipe.creatorTiktok && (
                <i className="fab fa-tiktok text-black text-xs"></i>
              )}
              <span className="text-xs text-muted-foreground">Chef</span>
            </div>
          </div>
        </div>

        {/* Action Button - Mejorado */}
        <div className="pt-2">
          <Button
            onClick={handleOpenVideo}
            className="w-full food-gradient text-white py-3 rounded-xl hover:scale-105 transition-all duration-300 shadow-md font-semibold"
            data-testid={`button-watch-video-${recipe.id}`}
          >
            <i className="fas fa-play mr-2"></i>
            Ver receta completa
          </Button>
        </div>
      </div>
    </div>
  );
}
