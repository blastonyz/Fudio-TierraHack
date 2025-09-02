import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import BottomNavigation from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface Recipe {
  id: string;
  title: string;
  description: string;
  ingredients: string[];
  isSaved: boolean;
}

interface ShoppingList {
  ingredients: {
    name: string;
    quantity: string;
    category: string;
    checked: boolean;
  }[];
  totalItems: number;
  estimatedCost: string;
}

export default function ShoppingList() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedRecipes, setSelectedRecipes] = useState<string[]>([]);
  const [servings, setServings] = useState(4);
  const [shoppingList, setShoppingList] = useState<ShoppingList | null>(null);

  const { data: savedRecipes } = useQuery<Recipe[]>({
    queryKey: ["/api/recipes/saved"],
  });

  const generateShoppingListMutation = useMutation({
    mutationFn: async ({ recipeIds, servings }: { recipeIds: string[]; servings: number }) => {
      const response = await apiRequest('POST', '/api/shopping-list/generate', {
        recipeIds,
        servings,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.requiresPremium) {
          throw new Error(`PREMIUM_REQUIRED:${errorData.message}`);
        }
        throw new Error(errorData.message || 'Failed to generate shopping list');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      setShoppingList(data);
      setShowGenerateModal(false);
      toast({
        title: "¡Lista creada!",
        description: `Lista de compras generada con ${data.totalItems} ingredientes.`,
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

      const errorMessage = (error as Error).message;
      if (errorMessage.startsWith('PREMIUM_REQUIRED:')) {
        const premiumMessage = errorMessage.replace('PREMIUM_REQUIRED:', '');
        toast({
          title: "Premium Required",
          description: premiumMessage,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Error",
        description: "No se pudo generar la lista de compras.",
        variant: "destructive",
      });
    },
  });

  const handleGenerateShoppingList = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRecipes.length === 0) {
      toast({
        title: "Error",
        description: "Selecciona al menos una receta.",
        variant: "destructive",
      });
      return;
    }
    generateShoppingListMutation.mutate({ recipeIds: selectedRecipes, servings });
  };

  const toggleRecipeSelection = (recipeId: string) => {
    setSelectedRecipes(prev => 
      prev.includes(recipeId) 
        ? prev.filter(id => id !== recipeId)
        : [...prev, recipeId]
    );
  };

  const toggleIngredientCheck = (index: number) => {
    if (!shoppingList) return;
    
    const updatedList = { ...shoppingList };
    updatedList.ingredients[index].checked = !updatedList.ingredients[index].checked;
    setShoppingList(updatedList);
  };

  const groupedIngredients = shoppingList?.ingredients.reduce((groups, ingredient) => {
    const category = ingredient.category;
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(ingredient);
    return groups;
  }, {} as Record<string, typeof shoppingList.ingredients>);

  return (
    <div className="min-h-screen max-w-md mx-auto bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Lista de compras</h1>
          <button 
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            onClick={() => setShowGenerateModal(true)}
            data-testid="button-add-shopping-list"
          >
            <i className="fas fa-plus text-muted-foreground"></i>
          </button>
        </div>
      </header>

      <main className="px-4 py-6">
        {!user?.isPremium && !shoppingList ? (
          /* Premium Feature Placeholder */
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="fas fa-shopping-list text-white text-2xl"></i>
            </div>
            
            <h2 className="text-2xl font-bold text-foreground mb-4">Lista de compras automática</h2>
            
            <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
              Genera listas de compras basadas en tus recetas guardadas y menús semanales con IA.
            </p>

            <div className="space-y-4">
              <div className="bg-muted/50 rounded-xl p-4 border border-border">
                <div className="flex items-center space-x-3">
                  <i className="fas fa-magic text-primary"></i>
                  <span className="text-sm text-muted-foreground">Generación automática de listas</span>
                </div>
              </div>

              <div className="bg-muted/50 rounded-xl p-4 border border-border">
                <div className="flex items-center space-x-3">
                  <i className="fas fa-check-circle text-accent"></i>
                  <span className="text-sm text-muted-foreground">Organización por categorías</span>
                </div>
              </div>

              <div className="bg-muted/50 rounded-xl p-4 border border-border">
                <div className="flex items-center space-x-3">
                  <i className="fas fa-share text-secondary"></i>
                  <span className="text-sm text-muted-foreground">Compartir con la familia</span>
                </div>
              </div>

              <Button 
                className="w-full bg-primary text-primary-foreground mt-8"
                data-testid="button-upgrade-for-shopping-list"
              >
                Obtener Premium (Próximamente)
              </Button>
            </div>
          </div>
          ) : shoppingList ? (
            /* Show Generated Shopping List */
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-xl p-4 border border-border">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-foreground">Lista de compras</h3>
                  <span className="text-xs text-muted-foreground">
                    {shoppingList.totalItems} ingredientes
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Costo estimado: {shoppingList.estimatedCost}
                </p>
              </div>

              {groupedIngredients && Object.entries(groupedIngredients).map(([category, ingredients]) => (
                <div key={category} className="space-y-2">
                  <h4 className="font-medium text-foreground text-sm uppercase tracking-wide">
                    {category}
                  </h4>
                  <div className="space-y-2">
                    {ingredients.map((ingredient, idx) => {
                      const globalIndex = shoppingList.ingredients.findIndex(
                        item => item.name === ingredient.name && item.category === ingredient.category
                      );
                      return (
                        <div key={`${ingredient.name}-${idx}`} className="flex items-center space-x-3 p-3 bg-background border border-border rounded-lg">
                          <Checkbox
                            checked={ingredient.checked}
                            onCheckedChange={() => toggleIngredientCheck(globalIndex)}
                            data-testid={`checkbox-ingredient-${globalIndex}`}
                          />
                          <div className="flex-1">
                            <span className={`${ingredient.checked ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                              {ingredient.name}
                            </span>
                            <p className="text-xs text-muted-foreground">{ingredient.quantity}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <Button
                onClick={() => setShoppingList(null)}
                variant="outline"
                className="w-full"
                data-testid="button-clear-shopping-list"
              >
                Nueva lista
              </Button>
            </div>
          ) : (
            /* Premium User - Empty State */
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-6">
                <i className="fas fa-shopping-cart text-white text-2xl"></i>
              </div>
              
              <h2 className="text-2xl font-bold text-foreground mb-4">Genera tu lista de compras</h2>
              
              <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
                Selecciona recetas de tu colección y genera automáticamente una lista de compras optimizada.
              </p>

              <Button 
                onClick={() => setShowGenerateModal(true)}
                className="bg-primary text-primary-foreground"
                data-testid="button-create-shopping-list"
              >
                <i className="fas fa-plus mr-2"></i>
                Crear lista de compras
              </Button>
            </div>
          )}
        </main>

        {/* Generate Shopping List Modal */}
        <Dialog open={showGenerateModal} onOpenChange={setShowGenerateModal}>
          <DialogContent className="max-w-sm mx-auto">
            <DialogHeader>
              <DialogTitle>Crear lista de compras</DialogTitle>
              <DialogDescription>
                Selecciona las recetas y el número de personas para generar tu lista.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleGenerateShoppingList} className="space-y-4">
              <div>
                <Label htmlFor="servings">Número de personas</Label>
                <Input
                  id="servings"
                  type="number"
                  min="1"
                  max="20"
                  value={servings}
                  onChange={(e) => setServings(parseInt(e.target.value) || 4)}
                  data-testid="input-servings"
                />
              </div>

              <div>
                <Label>Recetas guardadas</Label>
                <div className="max-h-48 overflow-y-auto space-y-2 mt-2">
                  {savedRecipes?.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      No tienes recetas guardadas. Guarda algunas recetas primero.
                    </p>
                  ) : (
                    savedRecipes?.map((recipe) => (
                      <div key={recipe.id} className="flex items-center space-x-2 p-2 border border-border rounded">
                        <Checkbox
                          checked={selectedRecipes.includes(recipe.id)}
                          onCheckedChange={() => toggleRecipeSelection(recipe.id)}
                          data-testid={`checkbox-recipe-${recipe.id}`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{recipe.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {recipe.ingredients.length} ingredientes
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowGenerateModal(false)}
                  data-testid="button-cancel-shopping-list"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={generateShoppingListMutation.isPending || selectedRecipes.length === 0}
                  data-testid="button-generate-shopping-list"
                >
                  {generateShoppingListMutation.isPending ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Generando...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-magic mr-2"></i>
                      Generar lista
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <BottomNavigation currentPage="shopping-list" />
      </div>
    );
  }
