import { useState } from "react";
import { Button } from "@/components/ui/button";
import RecipeCard from "./RecipeCard";
import { useQuery } from "@tanstack/react-query";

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

interface ChatMessage {
  type: 'user' | 'ai';
  content: string;
  images?: File[];
  recipes?: Recipe[];
  additionalRecipes?: Recipe[];
  remainingRecipeIds?: string[];
}

interface ChatMessageProps {
  message: ChatMessage;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const [loadMoreRecipes, setLoadMoreRecipes] = useState(false);
  
  // Query para cargar recetas adicionales cuando se presiona "Ver más"
  const { data: additionalRecipes, isLoading: loadingMore } = useQuery({
    queryKey: ['additional-recipes', message.remainingRecipeIds],
    queryFn: async () => {
      if (!message.remainingRecipeIds || message.remainingRecipeIds.length === 0) {
        return [];
      }
      const response = await fetch('/api/recipes/by-ids', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipeIds: message.remainingRecipeIds
        }),
      });
      if (!response.ok) {
        throw new Error('Error cargando recetas adicionales');
      }
      return response.json();
    },
    enabled: loadMoreRecipes && !!message.remainingRecipeIds && message.remainingRecipeIds.length > 0,
  });
  if (message.type === 'user') {
    return (
      <div className="flex justify-end animate-fade-in px-1">
        <div className="chat-bubble chat-bubble-user shadow-lg max-w-[85%] sm:max-w-xs">
          <p className="text-white leading-relaxed text-sm">{message.content}</p>
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {message.images.map((image, index) => (
                <div key={index} className="w-12 h-12 rounded-lg overflow-hidden bg-white/20 shadow-md">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`Imagen ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start animate-fade-in px-1">
      <div className="flex flex-col space-y-3 w-full">
        {/* AI Message */}
        <div className="flex items-start space-x-2">
          <div className="w-7 h-7 food-gradient rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
            <i className="fas fa-utensils text-white text-xs"></i>
          </div>
          <div className="chat-bubble chat-bubble-ai shadow-md max-w-[80%] sm:max-w-xs">
            <p className="text-foreground leading-relaxed text-sm">{message.content}</p>
          </div>
        </div>

        {/* Recipes if available */}
        {message.recipes && message.recipes.length > 0 && (
          <div className="ml-9 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {message.recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
            
            {/* Additional recipes when "Ver más" is clicked */}
            {loadMoreRecipes && additionalRecipes && additionalRecipes.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {additionalRecipes.map((recipe: Recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            )}
            
            {/* Loading state para recetas adicionales */}
            {loadMoreRecipes && loadingMore && (
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-card rounded-xl p-3 animate-pulse">
                    <div className="bg-muted rounded-lg w-full h-24 mb-2"></div>
                    <div className="bg-muted rounded w-3/4 h-3 mb-1"></div>
                    <div className="bg-muted rounded w-1/2 h-3"></div>
                  </div>
                ))}
              </div>
            )}
            
            {/* "Ver más" button */}
            {message.remainingRecipeIds && message.remainingRecipeIds.length > 0 && !loadMoreRecipes && (
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLoadMoreRecipes(true)}
                  className="text-sm"
                  data-testid="button-ver-mas"
                >
                  Ver más opciones ({message.remainingRecipeIds.length})
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
