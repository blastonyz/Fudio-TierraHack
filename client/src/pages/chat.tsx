import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import BottomNavigation from "@/components/BottomNavigation";
import RecipeCard from "@/components/RecipeCard";
import FilterModal from "@/components/FilterModal";
import PhotoUpload from "@/components/PhotoUpload";
import ChatMessage from "@/components/ChatMessage";
import ChefThinkingAnimation from "@/components/ChefThinkingAnimation";
import WelcomeDialog from "@/components/WelcomeDialog";
import InstallPWAButton from "@/components/InstallPWAButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

// Helper function to get wallet address
async function getWalletAddress(): Promise<string | null> {
  if (typeof window !== 'undefined' && window.ethereum) {
    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      return accounts.length > 0 ? accounts[0] : null;
    } catch (error) {
      return null;
    }
  }
  return null;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const walletAddress = await getWalletAddress();
  if (walletAddress) {
    return { 'x-wallet-address': walletAddress };
  }
  return {};
}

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
  additionalRecipes?: Recipe[];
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

interface ChatMessage {
  id: string; // Add stable ID for React keys
  type: 'user' | 'ai';
  content: string;
  images?: File[];
  recipes?: Recipe[];
  additionalRecipes?: Recipe[];
  remainingRecipeIds?: string[];
}

interface ChatMessageDB {
  id: string;
  userId: string | null;
  sessionId: string | null;
  userMessage: string;
  aiResponse: string;
  messageType: 'text' | 'image';
  imageUrl: string | null;
  detectedIngredients: string[] | null;
  recipeResults: Recipe[] | null;
  remainingRecipeIds: string[] | null;
  createdAt: string;
}

// Generate unique ID for messages
const generateMessageId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export default function Chat() {
  const { user, isAuthenticated, isGuest, guestSession, updateGuestSession } = useAuth();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({});
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [currentOffset, setCurrentOffset] = useState(5);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasInitializedHistory, setHasInitializedHistory] = useState(false);
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Check if user is new and should see welcome dialog
  useEffect(() => {
    if (isAuthenticated && user) {
      const userId = (user as any).id;
      const welcomeKey = `fudio_welcome_shown_${userId}`;
      const hasSeenWelcome = localStorage.getItem(welcomeKey);
      
      if (!hasSeenWelcome) {
        setShowWelcomeDialog(true);
      }
    }
  }, [isAuthenticated, user]);

  const handleWelcomeClose = () => {
    if (user) {
      const userId = (user as any).id;
      const welcomeKey = `fudio_welcome_shown_${userId}`;
      localStorage.setItem(welcomeKey, 'true');
    }
    setShowWelcomeDialog(false);
  };

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/user/stats"],
    enabled: isAuthenticated,
  });

  // Load chat message history - OPTIMIZADO con límite
  const { data: chatHistory, isLoading: loadingHistory, refetch: refetchChat } = useQuery<ChatMessageDB[]>({
    queryKey: ["/api/chat/messages", isAuthenticated ? (user as any)?.id : 'guest-session'],
    queryFn: async () => {
      // Get auth headers
      const authHeaders = await getAuthHeaders();
      
      // Para usuarios autenticados no enviamos sessionId, para guests sí
      const queryParams = new URLSearchParams({ limit: '10' });
      if (isGuest) {
        queryParams.append('sessionId', 'guest-session');
      }
      
      // OPTIMIZADO: Solo cargar últimos 10 mensajes para inicio rápido
      const response = await fetch(`/api/chat/messages?${queryParams.toString()}`, {
        credentials: 'include',
        headers: authHeaders,
      });
      
      if (!response.ok) {
        throw new Error('Failed to load chat history');
      }
      
      return response.json();
    },
    enabled: isAuthenticated ? !!user : true, // Esperar a que el usuario esté cargado para usuarios autenticados
    retry: 1,
    staleTime: 30000, // Cache por 30 segundos para evitar recargas innecesarias
  });

  // Load previous messages from database when chatHistory is available - ONLY ONCE
  useEffect(() => {
    if (chatHistory && chatHistory.length > 0 && !hasInitializedHistory) {
      const historyMessages: ChatMessage[] = [];
      
      chatHistory.forEach(dbMessage => {
        // Add user message
        historyMessages.push({
          id: `user_${dbMessage.id}`, // Use DB ID for stable React keys
          type: 'user',
          content: dbMessage.userMessage,
          images: dbMessage.messageType === 'image' ? [] : undefined, // We don't store actual image files, just show the text
        });
        
        // Add AI response with recipes
        historyMessages.push({
          id: `ai_${dbMessage.id}`, // Use DB ID for stable React keys
          type: 'ai',
          content: dbMessage.aiResponse,
          recipes: dbMessage.recipeResults || undefined, // Include the recipes that were part of the AI response
          additionalRecipes: dbMessage.remainingRecipeIds && dbMessage.remainingRecipeIds.length > 0 ? 
            [] : // Start with empty array, will be loaded when "Ver más" is clicked
            undefined,
          remainingRecipeIds: dbMessage.remainingRecipeIds || undefined, // Store the IDs for loading later
        });
      });
      
      setMessages(historyMessages);
      setHasInitializedHistory(true); // Prevent future overwrites
      
      // Posicionar directamente al último mensaje una vez que el DOM esté listo
      setTimeout(() => {
        scrollToBottom();
      }, 0);
    }
  }, [chatHistory, hasInitializedHistory]);

  // Función para posicionar directamente al último mensaje (sin animación)
  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      const element = chatContainerRef.current;
      // Posición directa sin animación para mejor UX en conversaciones largas
      element.scrollTop = element.scrollHeight;
    }
  };

  // Posicionar al último mensaje cuando cambian los mensajes
  useEffect(() => {
    // Posicionar inmediatamente al último mensaje
    scrollToBottom();
  }, [messages]);

  // Posicionar al último mensaje cuando se entra al chat
  useEffect(() => {
    // Posicionar inmediatamente al cargar la página/componente
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, []); // Solo al montar el componente

  const searchMutation = useMutation({
    mutationFn: async ({ query, images, filters }: { query: string; images: File[]; filters: Filters }) => {
      const formData = new FormData();
      formData.append('query', query);
      formData.append('filters', JSON.stringify(filters));
      
      images.forEach((image, index) => {
        formData.append('images', image);
      });

      // Get auth headers manually for FormData requests
      const authHeaders = await getAuthHeaders();

      const response = await fetch('/api/search', {
        method: 'POST',
        body: formData,
        credentials: 'include',
        headers: authHeaders,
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
      setMessages(prev => [...prev, { 
        id: generateMessageId(), // Use stable ID for React keys
        type: 'ai', 
        content: data.briefResponse,
        recipes: data.recipes, // Include the recipes in the AI message
        additionalRecipes: data.additionalRecipes, // Include additional recipes for "Ver más"
        remainingRecipeIds: data.additionalRecipes && data.additionalRecipes.length > 0 ? 
          data.additionalRecipes.map(r => r.id) : undefined
      }]);
      
      // Only invalidate user stats - AVOID chat messages invalidation to prevent overwrite
      queryClient.invalidateQueries({ queryKey: ["/api/user/stats"] });
      
      // Posicionar directamente al último mensaje
      setTimeout(() => {
        scrollToBottom();
      }, 0);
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

    // Validar límite para invitados
    if (isGuest && guestSession) {
      if (guestSession.messagesUsed >= guestSession.maxMessages) {
        toast({
          title: "Límite alcanzado",
          description: "Has usado todos tus 5 mensajes de prueba. Regístrate para continuar.",
          variant: "destructive",
        });
        return;
      }
    }

    // FORCE CLEAR any cached search results before new search
    queryClient.removeQueries({ queryKey: ["/api/search"] });
    
    // Add user message
    const userMessage: ChatMessage = {
      id: generateMessageId(), // Use stable ID for React keys
      type: 'user' as const,
      content: query.trim() || "🖼️ Fotos subidas",
      images: selectedImages.length > 0 ? [...selectedImages] : undefined,
    };
    setMessages(prev => [...prev, userMessage]);

    // Incrementar contador para invitados
    if (isGuest && guestSession) {
      updateGuestSession({ ...(guestSession as any), messagesUsed: (guestSession as any).messagesUsed + 1 });
    }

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


  return (
    <div className="min-h-screen max-w-md mx-auto bg-background relative pb-20">
      {/* Modern Header */}
      <header className="sticky top-0 z-50 glass-card px-4 py-2 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 food-gradient rounded-xl flex items-center justify-center shadow-md">
              <i className="fas fa-utensils text-white text-sm"></i>
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Fudio</h1>
              {isGuest && guestSession ? (
                <p className="text-xs text-orange-600 leading-none font-medium">
                  Invitado - {guestSession.messagesUsed}/{guestSession.maxMessages} mensajes
                </p>
              ) : userStats ? (
                <p className="text-xs text-muted-foreground leading-none">
                  {userStats.dailySearchCount}/{userStats.maxDailySearches} búsquedas
                </p>
              ) : (
                <p className="text-xs text-muted-foreground leading-none">Asistente culinario</p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <InstallPWAButton />
            <button 
              className="p-2 hover:bg-muted/50 rounded-xl transition-all duration-300 hover:scale-105" 
              onClick={() => setShowFilters(true)}
              data-testid="button-open-filters"
            >
              <i className="fas fa-sliders-h text-muted-foreground text-sm"></i>
            </button>
            <div className="w-8 h-8 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-xl overflow-hidden border border-white shadow-md">
              {(user as any)?.profileImageUrl ? (
                <img 
                  src={(user as any).profileImageUrl} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full food-gradient flex items-center justify-center">
                  <i className="fas fa-user text-white text-xs"></i>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Guest Warning Banner */}
      {isGuest && guestSession && guestSession.messagesUsed >= 3 && (
        <div className="mx-3 mt-2 glass-card rounded-2xl p-4 border border-orange-200 bg-orange-50/50 dark:bg-orange-950/20 animate-slide-up">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-orange-100 dark:bg-orange-900 rounded-xl flex items-center justify-center">
              <i className="fas fa-exclamation-triangle text-orange-600 text-sm"></i>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-orange-800 dark:text-orange-200">
                {guestSession.messagesUsed === 5 ? "¡Límite alcanzado!" : "¡Solo te quedan " + (guestSession.maxMessages - guestSession.messagesUsed) + " mensajes!"}
              </p>
              <p className="text-xs text-orange-600 dark:text-orange-300">
                Regístrate para continuar sin límites
              </p>
            </div>
            <Button 
              onClick={() => window.location.href = "/access"}
              size="sm"
              className="bg-orange-600 hover:bg-orange-700 text-white text-xs px-3 py-1"
            >
              Registrarse
            </Button>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <main 
        className="px-3 py-1 space-y-2 pb-16 overflow-y-auto" 
        ref={chatContainerRef} 
        data-testid="chat-container"
        style={{ height: 'calc(100vh - 120px)' }}
      >
        
        {/* Loading Messages */}
        {loadingHistory && (
          <div className="glass-card rounded-3xl p-6 border border-primary/20 animate-slide-up">
            <div className="flex items-center justify-center space-x-3">
              <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              <span className="text-muted-foreground">Cargando historial...</span>
            </div>
          </div>
        )}

        {/* Welcome Banner */}
        {!loadingHistory && messages.length === 0 && (
          <div className="glass-card rounded-3xl p-4 border border-primary/20 animate-slide-up">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 food-gradient rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg animate-bounce-soft">
                <i className="fas fa-utensils text-white text-lg"></i>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {isGuest ? "¡Bienvenido a Fudio! 👋" : "¡Hola! Soy Fudio 👋"}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                  {isGuest 
                    ? "Usa Fudio para descubrir recetas con IA. Completa recetas con éxito, gana recompensas por comer mejor y conecta con creadores de contenido." 
                    : "Dime qué tienes en la heladera o qué te apetece cocinar. También puedes subir fotos de tus ingredientes para recetas personalizadas."
                  }
                </p>
                {isGuest && (
                  <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30 rounded-2xl p-3 mb-3 border border-orange-200/50 dark:border-orange-800/50">
                    <p className="text-xs font-semibold text-orange-800 dark:text-orange-200 mb-1">
                      ✨ Modo Invitado: 5 búsquedas gratis
                    </p>
                    <p className="text-xs text-orange-600 dark:text-orange-300">
                      Escribe qué ingredientes tienes o sube fotos para empezar
                    </p>
                  </div>
                )}
                <div className="flex gap-2 mt-2 flex-wrap">
                  <span className="px-3 py-1 bg-primary/10 text-primary text-xs rounded-full font-medium">🥕 Ingredientes</span>
                  <span className="px-3 py-1 bg-secondary/10 text-secondary text-xs rounded-full font-medium">📷 Fotos</span>
                  <span className="px-3 py-1 bg-accent/10 text-accent text-xs rounded-full font-medium">🍽️ Recetas</span>
                </div>
                {isGuest && (
                  <div className="mt-3 p-3 bg-gradient-to-r from-orange-500/10 to-red-500/10 rounded-2xl border border-orange-300/50 dark:border-orange-700/50">
                    <p className="text-xs font-medium text-foreground mb-2 flex items-center gap-1">
                      <i className="fas fa-trophy text-amber-500"></i>
                      ¿Te gusta Fudio?
                    </p>
                    <Button 
                      onClick={() => window.location.href = "/access"}
                      size="sm"
                      className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white text-xs py-2"
                      data-testid="button-guest-register"
                    >
                      Registrarse para acceso ilimitado
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}


        {/* Chat Messages */}
        <div className="space-y-4">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          
          {/* Chef Thinking Animation when searching */}
          {searchMutation.isPending && (
            <div className="flex justify-center py-2">
              <ChefThinkingAnimation />
            </div>
          )}
        </div>


      </main>

      {/* Modern Chat Input */}
      <div className="fixed bottom-12 left-0 right-0 px-3 py-1 bg-white/95 backdrop-blur-sm border-t border-border/20">
        <div className="max-w-md mx-auto">
          <form onSubmit={handleSubmit} className="flex items-stretch space-x-2">
            <div className="flex-1 relative bg-white border-2 border-orange-300 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
              {/* Search icon */}
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-orange-500">
                <i className="fas fa-search text-sm"></i>
              </div>
              
              <Input
                type="text"
                placeholder="Ingredientes o foto..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="border-0 bg-transparent pl-10 pr-16 py-3 text-sm placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 rounded-2xl"
                data-testid="input-search-query"
              />
              
              {/* Camera button with visual prominence */}
              <button
                type="button"
                onClick={handlePhotoClick}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 w-10 h-8 flex items-center justify-center bg-gradient-to-r from-orange-100 to-orange-50 hover:from-orange-200 hover:to-orange-100 border border-orange-200/50 rounded-xl transition-all duration-200 hover:scale-105 group shadow-sm"
                data-testid="button-attach-photos"
                title="Subir foto"
              >
                <i className="fas fa-camera text-orange-600 text-sm group-hover:scale-110 transition-transform"></i>
              </button>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  handleImageSelect(files);
                }}
                className="hidden"
              />
            </div>
            
            {/* Send button optimized for mobile */}
            <Button
              type="submit"
              disabled={searchMutation.isPending || (!query.trim() && selectedImages.length === 0)}
              className="w-12 h-12 rounded-2xl food-gradient text-white hover:scale-105 transition-all duration-300 shadow-md disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0"
              data-testid="button-send-message"
            >
              {searchMutation.isPending ? (
                <div className="animate-spin">
                  🍴
                </div>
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

      {/* Welcome Dialog for new users */}
      <WelcomeDialog 
        isOpen={showWelcomeDialog} 
        onClose={handleWelcomeClose} 
      />
    </div>
  );
}
