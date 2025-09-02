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
    <div className="recipe-card bg-card rounded-2xl overflow-hidden shadow-sm border border-border hover:scale-105 transition-transform">
      {/* Recipe Image */}
      <img
        src={recipe.imageUrl}
        alt={recipe.title}
        className="recipe-card-image w-full cursor-pointer"
        onClick={handleOpenVideo}
        data-testid={`img-recipe-${recipe.id}`}
      />

      {/* Recipe Info */}
      <div className="p-3 space-y-2">
        <h4 className="font-semibold text-sm text-card-foreground line-clamp-2">
          {recipe.title}
        </h4>
        <p className="text-xs text-muted-foreground line-clamp-2">
          {truncateText(recipe.description, 100)}
        </p>

        {/* Time and Difficulty */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center space-x-1">
            <i className="fas fa-clock"></i>
            <span>{recipe.cookingTimeMinutes} min</span>
          </span>
          <span className="flex items-center space-x-1">
            <i className="fas fa-signal"></i>
            <span>{getDifficultyLabel(recipe.difficulty)}</span>
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleOpenVideo}
            className="text-primary text-xs font-medium p-0 h-auto"
            data-testid={`button-watch-video-${recipe.id}`}
          >
            <i className="fas fa-play mr-1"></i>Ver video
          </Button>
          <button
            onClick={handleSaveToggle}
            disabled={saveMutation.isPending}
            className="p-1.5 hover:bg-muted rounded-lg transition-colors"
            data-testid={`button-save-recipe-${recipe.id}`}
          >
            <i 
              className={`text-xs ${
                recipe.isSaved 
                  ? "fas fa-bookmark text-accent" 
                  : "far fa-bookmark text-muted-foreground"
              }`}
            ></i>
          </button>
        </div>

        {/* Creator */}
        <div className="text-xs">
          <span className="text-muted-foreground">Por </span>
          {(recipe.creatorInstagram || recipe.creatorTiktok) ? (
            <button
              onClick={handleOpenCreatorProfile}
              className="text-primary font-medium hover:underline"
              data-testid={`button-creator-${recipe.id}`}
            >
              {recipe.creatorName}
            </button>
          ) : (
            <span className="text-primary font-medium">{recipe.creatorName}</span>
          )}
        </div>
      </div>
    </div>
  );
}
