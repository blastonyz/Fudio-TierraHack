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
    <div className="recipe-card glass-card rounded-3xl overflow-hidden shadow-lg border border-border/50 animate-fade-in">
      {/* Recipe Image Container */}
      <div className="relative overflow-hidden">
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          className="w-full h-44 object-cover cursor-pointer transition-transform duration-500 hover:scale-110"
          onClick={handleOpenVideo}
          data-testid={`img-recipe-${recipe.id}`}
        />
        
        {/* Play Button Overlay */}
        <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center cursor-pointer"
             onClick={handleOpenVideo}>
          <div className="w-14 h-14 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
            <i className="fas fa-play text-primary text-lg ml-1"></i>
          </div>
        </div>

        {/* Bookmark Button */}
        <button
          onClick={handleSaveToggle}
          disabled={saveMutation.isPending}
          className="absolute top-3 right-3 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-all duration-300"
          data-testid={`button-save-recipe-${recipe.id}`}
        >
          <i 
            className={`text-lg ${
              recipe.isSaved 
                ? "fas fa-bookmark text-accent" 
                : "far fa-bookmark text-muted-foreground"
            }`}
          ></i>
        </button>

        {/* Difficulty Badge */}
        <div className="absolute bottom-3 left-3">
          <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-medium text-foreground shadow-md">
            <i className="fas fa-signal mr-1 text-primary"></i>
            {getDifficultyLabel(recipe.difficulty)}
          </span>
        </div>
      </div>

      {/* Recipe Content */}
      <div className="p-5 space-y-3">
        <div>
          <h3 className="font-bold text-lg text-foreground line-clamp-2 leading-tight">
            {recipe.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
            {truncateText(recipe.description, 120)}
          </p>
        </div>

        {/* Time and Tags */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
              <i className="fas fa-clock text-primary"></i>
              <span className="font-medium">{recipe.cookingTimeMinutes} min</span>
            </div>
          </div>
          
          {recipe.tags && recipe.tags.length > 0 && (
            <div className="flex gap-1">
              {recipe.tags.slice(0, 2).map((tag, index) => (
                <span key={index} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">
                  {tag}
                </span>
              ))}
              {recipe.tags.length > 2 && (
                <span className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded-full">
                  +{recipe.tags.length - 2}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Creator and Action */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
              <i className="fas fa-user text-primary text-xs"></i>
            </div>
            <div>
              {(recipe.creatorInstagram || recipe.creatorTiktok) ? (
                <button
                  onClick={handleOpenCreatorProfile}
                  className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                  data-testid={`button-creator-${recipe.id}`}
                >
                  {recipe.creatorName}
                </button>
              ) : (
                <span className="text-sm font-medium text-foreground">{recipe.creatorName}</span>
              )}
              <p className="text-xs text-muted-foreground">Chef</p>
            </div>
          </div>

          <Button
            onClick={handleOpenVideo}
            className="food-gradient text-white px-4 py-2 rounded-2xl hover:scale-105 transition-all duration-300 shadow-md"
            data-testid={`button-watch-video-${recipe.id}`}
          >
            <i className="fas fa-play mr-2"></i>
            Ver receta
          </Button>
        </div>
      </div>
    </div>
  );
}
