import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Heart, Plus, Bookmark, Star } from "lucide-react";

interface Collection {
  id: string;
  name: string;
  recipeCount?: number;
}

interface SaveToCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipe: {
    id: string;
    title: string;
    isSaved: boolean;
  };
}

export default function SaveToCollectionModal({ isOpen, onClose, recipe }: SaveToCollectionModalProps) {
  const { toast } = useToast();
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");

  // Fetch user collections
  const { data: collections = [], isLoading: collectionsLoading } = useQuery<Collection[]>({
    queryKey: ["/api/collections"],
    enabled: isOpen,
  });

  // Save to default favorites
  const saveFavoritesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', `/api/recipes/${recipe.id}/save`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipes/saved"] });
      queryClient.invalidateQueries({ queryKey: ["/api/search"] });
      toast({
        title: "¡Guardado!",
        description: "Receta guardada en favoritos",
      });
      onClose();
    },
    onError: handleError,
  });

  // Remove from favorites
  const removeFavoritesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('DELETE', `/api/recipes/${recipe.id}/save`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipes/saved"] });
      queryClient.invalidateQueries({ queryKey: ["/api/search"] });
      toast({
        title: "Removido",
        description: "Receta removida de favoritos",
      });
      onClose();
    },
    onError: handleError,
  });

  // Create new collection
  const createCollectionMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest('POST', '/api/collections', { name });
      return response as Collection;
    },
    onSuccess: (newCollection: Collection) => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      // Automatically add recipe to the new collection
      addToCollectionMutation.mutate(newCollection.id);
    },
    onError: handleError,
  });

  // Add to collection
  const addToCollectionMutation = useMutation({
    mutationFn: async (collectionId: string) => {
      await apiRequest('POST', `/api/collections/${collectionId}/recipes/${recipe.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      queryClient.invalidateQueries({ queryKey: ["/api/search"] });
      toast({
        title: "¡Añadido!",
        description: "Receta añadida a la colección",
      });
      onClose();
    },
    onError: handleError,
  });

  function handleError(error: Error) {
    if (isUnauthorizedError(error)) {
      toast({
        title: "Sesión expirada",
        description: "Redirigiendo al login...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/access";
      }, 500);
      return;
    }

    toast({
      title: "Error",
      description: "No se pudo completar la acción",
      variant: "destructive",
    });
  }

  const handleCreateCollection = () => {
    if (!newCollectionName.trim()) {
      toast({
        title: "Nombre requerido",
        description: "Ingresa un nombre para la colección",
        variant: "destructive",
      });
      return;
    }
    createCollectionMutation.mutate(newCollectionName.trim());
  };

  const resetCreateForm = () => {
    setShowCreateNew(false);
    setNewCollectionName("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500" />
            Guardar receta
          </DialogTitle>
          <DialogDescription>
            ¿Dónde quieres guardar "<strong>{recipe.title}</strong>"?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {/* Quick action - Favorites */}
          <div className="space-y-2">
            {recipe.isSaved ? (
              <Button
                onClick={() => removeFavoritesMutation.mutate()}
                disabled={removeFavoritesMutation.isPending}
                variant="outline"
                className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50"
                data-testid="button-remove-favorites"
              >
                <Heart className="w-4 h-4 mr-2 fill-current" />
                {removeFavoritesMutation.isPending ? "Removiendo..." : "Remover de favoritos"}
              </Button>
            ) : (
              <Button
                onClick={() => saveFavoritesMutation.mutate()}
                disabled={saveFavoritesMutation.isPending}
                className="w-full justify-start bg-red-500 hover:bg-red-600"
                data-testid="button-save-favorites"
              >
                <Heart className="w-4 h-4 mr-2" />
                {saveFavoritesMutation.isPending ? "Guardando..." : "Guardar en favoritos"}
              </Button>
            )}
          </div>

          {/* Collections */}
          {collectionsLoading ? (
            <div className="text-center py-4 text-gray-500">
              Cargando colecciones...
            </div>
          ) : (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700 mb-2">O añadir a una colección:</h4>
              
              {collections.length > 0 ? (
                collections.map((collection) => (
                  <Button
                    key={collection.id}
                    onClick={() => addToCollectionMutation.mutate(collection.id)}
                    disabled={addToCollectionMutation.isPending}
                    variant="outline"
                    className="w-full justify-start"
                    data-testid={`button-add-collection-${collection.id}`}
                  >
                    <Bookmark className="w-4 h-4 mr-2" />
                    {collection.name}
                    {collection.recipeCount && (
                      <span className="ml-auto text-xs text-gray-500">
                        {collection.recipeCount} recetas
                      </span>
                    )}
                  </Button>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-2">
                  No tienes colecciones aún
                </p>
              )}

              {/* Create new collection section */}
              {showCreateNew ? (
                <div className="space-y-2 p-3 border rounded-lg bg-gray-50">
                  <Input
                    placeholder="Nombre de la colección"
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateCollection()}
                    data-testid="input-collection-name"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={handleCreateCollection}
                      disabled={createCollectionMutation.isPending}
                      size="sm"
                      className="flex-1"
                      data-testid="button-create-collection"
                    >
                      {createCollectionMutation.isPending ? "Creando..." : "Crear"}
                    </Button>
                    <Button
                      onClick={resetCreateForm}
                      variant="outline"
                      size="sm"
                      data-testid="button-cancel-create"
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={() => setShowCreateNew(true)}
                  variant="outline"
                  className="w-full justify-start border-dashed"
                  data-testid="button-show-create-collection"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear nueva colección
                </Button>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={onClose}
            data-testid="button-cancel-save"
          >
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}