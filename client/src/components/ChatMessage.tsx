import RecipeCard from "./RecipeCard";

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
}

interface ChatMessageProps {
  message: ChatMessage;
}

export default function ChatMessage({ message }: ChatMessageProps) {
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
            <i className="fas fa-robot text-white text-xs"></i>
          </div>
          <div className="chat-bubble chat-bubble-ai shadow-md max-w-[80%] sm:max-w-xs">
            <p className="text-foreground leading-relaxed text-sm">{message.content}</p>
          </div>
        </div>

        {/* Recipes if available */}
        {message.recipes && message.recipes.length > 0 && (
          <div className="ml-9">
            <div className="grid grid-cols-2 gap-3">
              {message.recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
            
            {/* Botón Ver más recetas */}
            <div className="mt-3 flex justify-center">
              <button 
                className="px-4 py-2 text-sm bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-800/40 text-blue-600 dark:text-blue-400 rounded-lg border border-blue-200 dark:border-blue-700 transition-colors"
                onClick={() => {
                  // TODO: Implementar ver más recetas
                  alert('¡Próximamente! Ver más recetas');
                }}
              >
                Ver más recetas →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
