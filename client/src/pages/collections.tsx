import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import BottomNavigation from "@/components/BottomNavigation";
import RecipeCard from "@/components/RecipeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface Collection {
  id: string;
  name: string;
  description?: string;
  userId: string;
  isCollaborative: boolean;
  isWeeklyMenu: boolean;
  createdAt: string;
  updatedAt: string;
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

export default function Collections() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [newCollectionDescription, setNewCollectionDescription] = useState("");
  const [isCollaborative, setIsCollaborative] = useState(false);
  const [showWeeklyMenuModal, setShowWeeklyMenuModal] = useState(false);
  const [weeklyMenuRequest, setWeeklyMenuRequest] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { data: collections, isLoading: collectionsLoading } = useQuery<Collection[]>({
    queryKey: ["/api/collections"],
  });

  const { data: savedRecipes } = useQuery<Recipe[]>({
    queryKey: ["/api/recipes/saved"],
  });

  const { data: collectionRecipes } = useQuery<Recipe[]>({
    queryKey: ["/api/collections", selectedCollection, "recipes"],
    enabled: !!selectedCollection,
  });

  const createCollectionMutation = useMutation({
    mutationFn: async ({ name, description, isCollaborative }: { name: string; description?: string; isCollaborative: boolean }) => {
      try {
        const response = await apiRequest('POST', '/api/collections', {
          name,
          description,
          isCollaborative,
        });
        return await response.json();
      } catch (error: any) {
        // apiRequest throws with format "STATUS: JSON_TEXT"
        // Extract the JSON part to check for requiresPremium
        const errorMessage = error.message || '';
        const jsonMatch = errorMessage.match(/^\d+:\s*(\{.*\})\s*$/);
        
        if (jsonMatch) {
          try {
            const errorData = JSON.parse(jsonMatch[1]);
            if (errorData.requiresPremium) {
              throw new Error(`PREMIUM_REQUIRED:${errorData.message}`);
            }
            throw new Error(errorData.message || 'Failed to create collection');
          } catch (parseError) {
            // If JSON parsing fails, throw original error
            throw error;
          }
        }
        
        // If no JSON found, throw original error
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      setShowCreateModal(false);
      setNewCollectionName("");
      setNewCollectionDescription("");
      setIsCollaborative(false);
      toast({
        title: "Éxito",
        description: "Colección creada exitosamente.",
      });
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

      const errorMessage = (error as Error).message || '';
      
      // Check for premium requirement (403 status)
      if (errorMessage.includes('Collaborative collections require a premium subscription')) {
        toast({
          title: "Premium Required",
          description: "Las colecciones colaborativas requieren una suscripción premium.",
          variant: "destructive",
        });
        return;
      }

      // Show the actual error message if available
      toast({
        title: "Error",
        description: errorMessage || "No se pudo crear la colección.",
        variant: "destructive",
      });
    },
  });

  const createWeeklyMenuMutation = useMutation({
    mutationFn: async (request: string) => {
      const response = await apiRequest('POST', '/api/weekly-menu', {
        request,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      setShowWeeklyMenuModal(false);
      setWeeklyMenuRequest("");
      toast({
        title: "Éxito",
        description: "Menú semanal generado y guardado como colección.",
      });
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
        description: "No se pudo generar el menú semanal.",
        variant: "destructive",
      });
    },
  });

  const deleteCollectionMutation = useMutation({
    mutationFn: async (collectionId: string) => {
      try {
        const response = await apiRequest('DELETE', `/api/collections/${collectionId}`);
        return await response.json();
      } catch (error: any) {
        // apiRequest throws with format "STATUS: JSON_TEXT"
        // Extract the JSON part to get the actual error message
        const errorMessage = error.message || '';
        const jsonMatch = errorMessage.match(/^\d+:\s*(\{.*\})\s*$/);
        
        if (jsonMatch) {
          try {
            const errorData = JSON.parse(jsonMatch[1]);
            throw new Error(errorData.message || 'Failed to delete collection');
          } catch (parseError) {
            // If JSON parsing fails, throw original error
            throw error;
          }
        }
        
        // If no JSON found, throw original error
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      setSelectedCollection(null);
      toast({
        title: "Éxito",
        description: "Colección eliminada exitosamente.",
      });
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
        description: (error as Error).message || "No se pudo eliminar la colección.",
        variant: "destructive",
      });
    },
  });

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    createCollectionMutation.mutate({
      name: newCollectionName.trim(),
      description: newCollectionDescription.trim() || undefined,
      isCollaborative,
    });
  };

  const handleCreateWeeklyMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weeklyMenuRequest.trim()) return;

    createWeeklyMenuMutation.mutate(weeklyMenuRequest.trim());
  };

  if (selectedCollection) {
    const collection = collections?.find(c => c.id === selectedCollection);
    const isVirtualSaved = selectedCollection === 'saved';
    const recipesToShow = isVirtualSaved ? savedRecipes : collectionRecipes;
    const displayName = isVirtualSaved ? 'Recetas Guardadas' : collection?.name;
    
    return (
      <div className="min-h-screen max-w-md mx-auto bg-background pb-20">
        {/* Modern Header */}
        <header className="sticky top-0 z-50 glass-card px-4 py-2 animate-fade-in">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedCollection(null)}
              className="p-2 hover:bg-muted/50 rounded-xl transition-all duration-300 hover:scale-105"
              data-testid="button-back-collections"
            >
              <i className="fas fa-arrow-left text-muted-foreground text-sm"></i>
            </button>
            <div className="flex items-center space-x-2">
              {isVirtualSaved && (
                <div className="w-6 h-6 bg-primary/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-bookmark text-primary text-xs"></i>
                </div>
              )}
              <h1 className="text-lg font-bold text-foreground truncate">{displayName}</h1>
            </div>
            {!isVirtualSaved && (
              <button 
                onClick={() => setShowDeleteDialog(true)}
                className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all duration-300 hover:scale-105"
                data-testid="button-delete-collection"
              >
                <i className="fas fa-trash text-red-500 text-sm"></i>
              </button>
            )}
          </div>
        </header>

        {/* Recipe Stats */}
        {isVirtualSaved && (
          <div className="px-3 py-2">
            <div className="glass-card rounded-xl p-3 border border-primary/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 food-gradient rounded-lg flex items-center justify-center">
                    <i className="fas fa-heart text-white text-sm"></i>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {savedRecipes?.length || 0} recetas guardadas
                    </p>
                    <p className="text-xs text-muted-foreground">Tus favoritas de siempre</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Fácil acceso</p>
                  <p className="text-xs text-primary font-medium">Siempre disponibles</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Collection/Saved Recipes */}
        <main className="px-3 py-2 pb-20">
          {recipesToShow && recipesToShow.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {recipesToShow.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-br from-muted/30 to-muted/10 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                <i className={`${isVirtualSaved ? 'fas fa-bookmark' : 'fas fa-folder-open'} text-muted-foreground text-xl`}></i>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {isVirtualSaved ? 'Sin recetas guardadas' : 'Colección vacía'}
              </h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-xs mx-auto leading-relaxed">
                {isVirtualSaved 
                  ? 'Guarda tus recetas favoritas para encontrarlas fácilmente después.'
                  : 'Aún no has agregado recetas a esta colección.'
                }
              </p>
              {isVirtualSaved && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">💡 Consejo:</p>
                  <p className="text-xs text-muted-foreground">
                    Busca recetas en el chat y guárdalas tocando el ❤️
                  </p>
                </div>
              )}
            </div>
          )}
        </main>

        <BottomNavigation currentPage="collections" />

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent className="max-w-[90%] sm:max-w-md rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar colección?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. La colección "{displayName}" será eliminada permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (selectedCollection) {
                    deleteCollectionMutation.mutate(selectedCollection);
                  }
                  setShowDeleteDialog(false);
                }}
                className="bg-red-500 hover:bg-red-600 text-white"
                data-testid="button-confirm-delete"
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-md mx-auto bg-background pb-20">
      {/* Modern Header */}
      <header className="sticky top-0 z-50 glass-card px-4 py-2 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 food-gradient rounded-xl flex items-center justify-center shadow-md">
              <i className="fas fa-folder text-white text-sm"></i>
            </div>
            <h1 className="text-lg font-bold text-foreground">Colecciones</h1>
          </div>
          <button 
            className="p-2 hover:bg-muted/50 rounded-xl transition-all duration-300 hover:scale-105"
            onClick={() => setShowCreateModal(true)}
            data-testid="button-create-collection"
          >
            <i className="fas fa-plus text-muted-foreground text-sm"></i>
          </button>
        </div>
      </header>

      <main className="px-3 py-4 space-y-4 pb-20">
        {/* Quick Access */}
        <div className="grid grid-cols-2 gap-3">
          <div 
            className="glass-card rounded-2xl p-3 hover:scale-105 cursor-pointer transition-all duration-300 border border-primary/20 animate-slide-up"
            onClick={() => setSelectedCollection('saved')}
            data-testid="card-saved-recipes"
          >
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary/10 rounded-xl flex items-center justify-center">
                <i className="fas fa-bookmark text-primary text-sm"></i>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-card-foreground">Guardados</h3>
                <p className="text-xs text-muted-foreground">
                  {savedRecipes?.length || 0} recetas
                </p>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-3 hover:scale-105 cursor-pointer transition-all duration-300 border border-accent/20 animate-slide-up relative">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-accent/10 rounded-xl flex items-center justify-center">
                <i className="fas fa-users text-accent text-sm"></i>
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-1">
                  <h3 className="font-semibold text-xs text-card-foreground">Colaborativas</h3>
                  {!user?.isPremium && (
                    <span className="inline-flex items-center px-1 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300">
                      <i className="fas fa-crown text-xs"></i>
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {collections?.filter(c => c.isCollaborative).length || 0} colecciones
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Weekly Menu Generator */}
        <div className="glass-card rounded-2xl p-3 border border-secondary/20 animate-slide-up">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="font-semibold text-sm text-card-foreground">Menú semanal</h3>
              <p className="text-xs text-muted-foreground">Planifica tu semana con IA</p>
            </div>
            <i className="fas fa-calendar-alt text-secondary text-lg"></i>
          </div>
          <Button
            onClick={() => setShowWeeklyMenuModal(true)}
            className="w-full food-gradient text-white rounded-xl hover:scale-105 transition-all duration-300 shadow-md text-sm py-2"
            data-testid="button-generate-weekly-menu"
          >
            <i className="fas fa-plus mr-2 text-xs"></i>
            Crear menú
          </Button>
        </div>

        {/* My Collections */}
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-foreground flex items-center">
            <i className="fas fa-folder-open mr-2 text-primary text-sm"></i>
            Mis colecciones
          </h3>
          
          {collectionsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="glass-card rounded-2xl p-3 animate-pulse">
                  <div className="h-4 bg-muted/50 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted/50 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : collections && collections.length > 0 ? (
            <div className="space-y-3">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className="glass-card rounded-2xl p-3 hover:scale-105 cursor-pointer transition-all duration-300 border border-border/50 animate-slide-up"
                  onClick={() => setSelectedCollection(collection.id)}
                  data-testid={`card-collection-${collection.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm text-card-foreground">{collection.name}</h4>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {collection.description || "Sin descripción"}
                      </p>
                      <div className="flex gap-1 mt-2">
                        {collection.isWeeklyMenu && (
                          <span className="inline-block bg-secondary/20 text-secondary text-xs px-2 py-0.5 rounded-xl font-medium">
                            <i className="fas fa-calendar mr-1 text-xs"></i>
                            Semanal
                          </span>
                        )}
                        {collection.isCollaborative && (
                          <span className="inline-block bg-accent/20 text-accent text-xs px-2 py-0.5 rounded-xl font-medium">
                            <i className="fas fa-users mr-1 text-xs"></i>
                            Colaborativa
                          </span>
                        )}
                      </div>
                    </div>
                    <button className="p-1.5 hover:bg-muted/50 rounded-xl transition-all duration-300 hover:scale-105">
                      <i className="fas fa-ellipsis-h text-muted-foreground text-xs"></i>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="w-12 h-12 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <i className="fas fa-folder text-muted-foreground text-lg"></i>
              </div>
              <h3 className="text-base font-semibold text-foreground mb-2">Sin colecciones</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Crea tu primera colección para organizar tus recetas favoritas.
              </p>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="food-gradient text-white rounded-xl hover:scale-105 transition-all duration-300 shadow-md"
              >
                <i className="fas fa-plus mr-2 text-xs"></i>
                Crear colección
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* Create Collection Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva colección</DialogTitle>
            <DialogDescription>
              Crea una nueva colección para organizar tus recetas favoritas.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleCreateCollection} className="space-y-4">
            <div>
              <Label htmlFor="collection-name">Nombre</Label>
              <Input
                id="collection-name"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="Ej: Cenas rápidas"
                data-testid="input-collection-name"
              />
            </div>
            
            <div>
              <Label htmlFor="collection-description">Descripción (opcional)</Label>
              <Textarea
                id="collection-description"
                value={newCollectionDescription}
                onChange={(e) => setNewCollectionDescription(e.target.value)}
                placeholder="Describe tu colección..."
                data-testid="textarea-collection-description"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Switch
                  id="collaborative"
                  checked={isCollaborative}
                  onCheckedChange={(checked) => {
                    if (checked && !user?.isPremium) {
                      toast({
                        title: "Premium Required",
                        description: "Collaborative collections require a premium subscription",
                        variant: "destructive",
                      });
                      return;
                    }
                    setIsCollaborative(checked);
                  }}
                  disabled={!user?.isPremium}
                  data-testid="switch-collaborative"
                />
                <Label htmlFor="collaborative" className={!user?.isPremium ? "text-muted-foreground" : ""}>
                  Colección colaborativa
                </Label>
                {!user?.isPremium && (
                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300">
                    <i className="fas fa-crown mr-1"></i>
                    Premium
                  </span>
                )}
              </div>
              {!user?.isPremium && (
                <p className="text-xs text-muted-foreground">
                  Upgrade to Premium to create collaborative collections that can be shared with other users.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreateModal(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!newCollectionName.trim() || createCollectionMutation.isPending}
                data-testid="button-create-collection-submit"
              >
                {createCollectionMutation.isPending ? "Creando..." : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Weekly Menu Modal */}
      <Dialog open={showWeeklyMenuModal} onOpenChange={setShowWeeklyMenuModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generar menú semanal</DialogTitle>
            <DialogDescription>
              Describe qué tipo de menú semanal quieres que genere Fudio para ti.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleCreateWeeklyMenu} className="space-y-4">
            <div>
              <Label htmlFor="menu-request">Tu solicitud</Label>
              <Textarea
                id="menu-request"
                value={weeklyMenuRequest}
                onChange={(e) => setWeeklyMenuRequest(e.target.value)}
                placeholder="Ej: Quiero cenas saludables y rápidas para toda la semana, con ingredientes fáciles de conseguir..."
                rows={4}
                data-testid="textarea-menu-request"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowWeeklyMenuModal(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!weeklyMenuRequest.trim() || createWeeklyMenuMutation.isPending}
                data-testid="button-generate-menu-submit"
              >
                {createWeeklyMenuMutation.isPending ? "Generando..." : "Generar menú"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BottomNavigation currentPage="collections" />
    </div>
  );
}
