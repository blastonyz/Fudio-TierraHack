import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import BottomNavigation from "@/components/BottomNavigation";
import RecipeCard from "@/components/RecipeCard";
import FilterModal from "@/components/FilterModal";
import PhotoUpload from "@/components/PhotoUpload";
import ChatMessage from "@/components/ChatMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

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

interface SearchResult {
  briefResponse: string;
  recipes: Recipe[];
  detectedIngredients: string[];
  totalResults: number;
  canLoadMore: boolean;
}

interface UserStats {
  dailySearchCount: number;
  maxDailySearches: number;
  isPremium: boolean;
}

interface Filters {
  timeRange?: string;
  difficulty?: string;
  dietaryRestrictions?: string[];
  tags?: string[];
}

export default function Chat() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({});
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [currentOffset, setCurrentOffset] = useState(5);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [messages, setMessages] = useState<Array<{ type: 'user' | 'ai', content: string, images?: File[] }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/user/stats"],
    enabled: isAuthenticated,
  });

  const searchMutation = useMutation({
    mutationFn: async ({ query, images, filters }: { query: string; images: File[]; filters: Filters }) => {
      const formData = new FormData();
      formData.append('query', query);
      formData.append('filters', JSON.stringify(filters));
      
      images.forEach((image, index) => {
        formData.append('images', image);
      });

      const response = await fetch('/api/search', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 429) {
          throw new Error('LIMIT_EXCEEDED');
        }
        throw new Error(error.message || 'Search failed');
      }

      return await response.json();
    },
    onSuccess: (data: SearchResult) => {
      setSearchResults(data);
      setCurrentOffset(5);
      setMessages(prev => [...prev, { type: 'ai', content: data.briefResponse }]);
      
      // Scroll to bottom
      setTimeout(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
      }, 100);
    },
    onError: (error) => {
      if (error.message === 'LIMIT_EXCEEDED') {
        setShowLimitModal(true);
        return;
      }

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
        description: "No pudimos procesar tu búsqueda. Intenta nuevamente.",
        variant: "destructive",
      });
    },
  });

  const loadMoreMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/search/more', {
        query: messages.find(m => m.type === 'user')?.content || '',
        filters,
        detectedIngredients: searchResults?.detectedIngredients || [],
        offset: currentOffset,
      });
      return await response.json();
    },
    onSuccess: (data) => {
      if (searchResults) {
        setSearchResults({
          ...searchResults,
          recipes: [...searchResults.recipes, ...data.recipes],
        });
        setCurrentOffset(prev => prev + 5);
      }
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
        description: "No pudimos cargar más recetas.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim() && selectedImages.length === 0) return;

    // Add user message
    const userMessage = {
      type: 'user' as const,
      content: query.trim() || "🖼️ Fotos subidas",
      images: selectedImages.length > 0 ? [...selectedImages] : undefined,
    };
    setMessages(prev => [...prev, userMessage]);

    searchMutation.mutate({ 
      query: query.trim(), 
      images: selectedImages, 
      filters 
    });

    setQuery("");
    setSelectedImages([]);
  };

  const handleImageSelect = (files: File[]) => {
    if (files.length > 3) {
      toast({
        title: "Demasiadas imágenes",
        description: "Puedes subir máximo 3 imágenes a la vez.",
        variant: "destructive",
      });
      return;
    }
    setSelectedImages(files);
  };

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const showPreferenceBanner = user && (!user.dietaryRestrictions?.length && !user.cookingStyle);

  return (
    <div className="min-h-screen max-w-md mx-auto bg-background relative pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <i className="fas fa-utensils text-primary-foreground text-sm"></i>
            </div>
            <h1 className="text-xl font-bold text-foreground">Fudio</h1>
          </div>
          <div className="flex items-center space-x-3">
            <button 
              className="p-2 hover:bg-muted rounded-lg transition-colors" 
              onClick={() => setShowFilters(true)}
              data-testid="button-open-filters"
            >
              <i className="fas fa-sliders-h text-muted-foreground"></i>
            </button>
            <div className="w-8 h-8 bg-muted rounded-full overflow-hidden">
              {user?.profileImageUrl ? (
                <img 
                  src={user.profileImageUrl} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-secondary flex items-center justify-center">
                  <i className="fas fa-user text-secondary-foreground text-xs"></i>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Chat Container */}
      <main className="px-4 py-6 space-y-6" ref={chatContainerRef} data-testid="chat-container">
        
        {/* Welcome Banner */}
        {messages.length === 0 && (
          <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-2xl p-6 border border-primary/20">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <i className="fas fa-robot text-primary-foreground"></i>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">¡Hola! Soy Fudio 👋</h3>
                <p className="text-sm text-muted-foreground">Dime qué tienes en la heladera o qué te apetece cocinar. También puedes subir fotos de tus ingredientes.</p>
              </div>
            </div>
          </div>
        )}

        {/* Preferences Banner */}
        {showPreferenceBanner && (
          <div className="bg-accent/10 rounded-xl p-4 border border-accent/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <i className="fas fa-cog text-accent"></i>
                <span className="text-sm text-accent-foreground">Completa tus preferencias para mejores resultados</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-accent font-medium"
                onClick={() => window.location.href = "/profile"}
                data-testid="button-open-preferences"
              >
                Configurar
              </Button>
            </div>
          </div>
        )}

        {/* Chat Messages */}
        <div className="space-y-4">
          {messages.map((message, index) => (
            <ChatMessage key={index} message={message} />
          ))}
        </div>

        {/* Recipe Results */}
        {searchResults && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Recetas para ti</h3>
            
            <div className="grid grid-cols-2 gap-4">
              {searchResults.recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>

            {searchResults.canLoadMore && searchResults.recipes.length >= 5 && (
              <div className="flex justify-center pt-4">
                <Button
                  onClick={() => loadMoreMutation.mutate()}
                  disabled={loadMoreMutation.isPending}
                  className="bg-secondary text-secondary-foreground px-6 py-3 rounded-xl font-medium hover:bg-secondary/90 transition-colors"
                  data-testid="button-load-more"
                >
                  {loadMoreMutation.isPending ? "Cargando..." : "Ver más recetas"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Usage Limit Info */}
        {userStats && (
          <div className="bg-muted/50 rounded-xl p-4 border border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <i className="fas fa-search text-muted-foreground"></i>
                <span className="text-sm text-muted-foreground">
                  {userStats.dailySearchCount}/{userStats.maxDailySearches} búsquedas hoy
                </span>
              </div>
              {!userStats.isPremium && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary font-medium"
                  data-testid="button-open-premium"
                >
                  Más búsquedas
                </Button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Chat Input */}
      <div className="fixed bottom-20 left-0 right-0 px-4 py-3 bg-background/95 backdrop-blur-md border-t border-border">
        <div className="max-w-md mx-auto">
          <form onSubmit={handleSubmit} className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <Input
                type="text"
                placeholder="¿Qué tienes para cocinar? Escribe o sube fotos..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-input border border-border rounded-2xl px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                data-testid="input-search-query"
              />
              <button
                type="button"
                onClick={handlePhotoClick}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1.5 hover:bg-muted rounded-lg transition-colors"
                data-testid="button-attach-photos"
              >
                <i className="fas fa-camera text-muted-foreground text-sm"></i>
              </button>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  handleImageSelect(files);
                }}
                className="hidden"
              />
            </div>
            
            <Button
              type="submit"
              disabled={searchMutation.isPending || (!query.trim() && selectedImages.length === 0)}
              className="bg-primary text-primary-foreground p-3 rounded-2xl hover:bg-primary/90 transition-colors"
              data-testid="button-send-message"
            >
              {searchMutation.isPending ? (
                <i className="fas fa-spinner fa-spin text-sm"></i>
              ) : (
                <i className="fas fa-paper-plane text-sm"></i>
              )}
            </Button>
          </form>

          {/* Selected Images Preview */}
          {selectedImages.length > 0 && (
            <PhotoUpload
              images={selectedImages}
              onRemove={(index) => {
                setSelectedImages(prev => prev.filter((_, i) => i !== index));
              }}
            />
          )}
        </div>
      </div>

      {/* Filter Modal */}
      <FilterModal
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onFiltersChange={setFilters}
      />

      {/* Daily Limit Modal */}
      <AlertDialog open={showLimitModal} onOpenChange={setShowLimitModal}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Límite diario alcanzado</AlertDialogTitle>
            <AlertDialogDescription>
              Se te acabaron los tokens diarios. Vuelve mañana o suscríbete para ampliar el límite.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setShowLimitModal(false)}>
              Entendido
            </Button>
            <Button data-testid="button-view-plans">
              Ver planes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BottomNavigation currentPage="chat" />
    </div>
  );
}
