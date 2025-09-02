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
      {/* Modern Header */}
      <header className="sticky top-0 z-50 glass-card px-4 py-2 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 food-gradient rounded-xl flex items-center justify-center shadow-md">
              <i className="fas fa-shopping-cart text-white text-sm"></i>
            </div>
            <h1 className="text-lg font-bold text-foreground">Lista de compras</h1>
          </div>
          <button 
            className="p-2 hover:bg-muted/50 rounded-xl transition-all duration-300 hover:scale-105"
            onClick={() => setShowGenerateModal(true)}
            data-testid="button-add-shopping-list"
          >
            <i className="fas fa-plus text-muted-foreground text-sm"></i>
          </button>
        </div>
      </header>

      <main className="px-3 py-4 pb-20">
        {!user?.isPremium && !shoppingList ? (
          /* Premium Feature Placeholder */
          <div className="text-center py-8">
            <div className="w-16 h-16 food-gradient rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg animate-bounce-soft">
              <i className="fas fa-shopping-list text-white text-xl"></i>
            </div>
            
            <h2 className="text-xl font-bold text-foreground mb-3">Lista de compras automática</h2>
            
            <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto leading-relaxed">
              Genera listas de compras basadas en tus recetas guardadas y menús semanales con IA.
            </p>

            <div className="space-y-3">
              <div className="glass-card rounded-xl p-3 border border-primary/20 animate-slide-up" style={{animationDelay: '0.1s'}}>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-magic text-primary text-sm"></i>
                  </div>
                  <span className="text-sm text-foreground font-medium">Generación automática de listas</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-3 border border-accent/20 animate-slide-up" style={{animationDelay: '0.2s'}}>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-check-circle text-accent text-sm"></i>
                  </div>
                  <span className="text-sm text-foreground font-medium">Organización por categorías</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-3 border border-secondary/20 animate-slide-up" style={{animationDelay: '0.3s'}}>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-share text-secondary text-sm"></i>
                  </div>
                  <span className="text-sm text-foreground font-medium">Compartir con la familia</span>
                </div>
              </div>

              <Button 
                className="w-full food-gradient text-white rounded-xl hover:scale-105 transition-all duration-300 shadow-md mt-6 animate-slide-up"
                style={{animationDelay: '0.4s'}}
                data-testid="button-upgrade-for-shopping-list"
              >
                <i className="fas fa-crown mr-2"></i>
                Obtener Premium (Próximamente)
              </Button>
            </div>
          </div>
          ) : shoppingList ? (
            /* Show Generated Shopping List */
            <div className="space-y-4">
              <div className="glass-card rounded-xl p-3 border border-primary/20 animate-fade-in">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 food-gradient rounded-lg flex items-center justify-center">
                      <i className="fas fa-list text-white text-xs"></i>
                    </div>
                    <h3 className="font-semibold text-sm text-foreground">Tu lista de compras</h3>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-lg font-medium">
                    {shoppingList.totalItems} items
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Costo estimado: <span className="font-semibold text-foreground">{shoppingList.estimatedCost}</span>
                  </p>
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-clock text-muted-foreground text-xs"></i>
                    <span className="text-xs text-muted-foreground">Actualizada</span>
                  </div>
                </div>
              </div>

              {groupedIngredients && Object.entries(groupedIngredients).map(([category, ingredients], categoryIndex) => (
                <div key={category} className="space-y-2 animate-slide-up" style={{animationDelay: `${categoryIndex * 0.1}s`}}>
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="w-5 h-5 bg-muted/50 rounded-lg flex items-center justify-center">
                      <i className="fas fa-tag text-muted-foreground text-xs"></i>
                    </div>
                    <h4 className="font-semibold text-foreground text-sm uppercase tracking-wide">
                      {category}
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {ingredients.map((ingredient, idx) => {
                      const globalIndex = shoppingList.ingredients.findIndex(
                        item => item.name === ingredient.name && item.category === ingredient.category
                      );
                      return (
                        <div key={`${ingredient.name}-${idx}`} className="glass-card rounded-xl p-3 border border-border/50 hover:border-primary/30 transition-all duration-300">
                          <div className="flex items-center space-x-3">
                            <Checkbox
                              checked={ingredient.checked}
                              onCheckedChange={() => toggleIngredientCheck(globalIndex)}
                              data-testid={`checkbox-ingredient-${globalIndex}`}
                              className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            />
                            <div className="flex-1">
                              <span className={`text-sm transition-all duration-300 ${
                                ingredient.checked 
                                  ? 'line-through text-muted-foreground' 
                                  : 'text-foreground font-medium'
                              }`}>
                                {ingredient.name}
                              </span>
                              <p className="text-xs text-muted-foreground mt-0.5">{ingredient.quantity}</p>
                            </div>
                            {ingredient.checked && (
                              <div className="w-6 h-6 bg-primary/10 rounded-lg flex items-center justify-center">
                                <i className="fas fa-check text-primary text-xs"></i>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="space-y-3 pt-4">
                <Button
                  onClick={() => setShoppingList(null)}
                  variant="outline"
                  className="w-full rounded-xl hover:scale-105 transition-all duration-300 border-2"
                  data-testid="button-clear-shopping-list"
                >
                  <i className="fas fa-refresh mr-2"></i>
                  Nueva lista
                </Button>
              </div>
            </div>
          ) : (
            /* Premium User - Empty State */
            <div className="text-center py-8">
              <div className="w-16 h-16 food-gradient rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg animate-bounce-soft">
                <i className="fas fa-shopping-cart text-white text-xl"></i>
              </div>
              
              <h2 className="text-xl font-bold text-foreground mb-3">Genera tu lista de compras</h2>
              
              <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto leading-relaxed">
                Selecciona recetas de tu colección y genera automáticamente una lista de compras optimizada.
              </p>

              <Button 
                onClick={() => setShowGenerateModal(true)}
                className="food-gradient text-white rounded-xl hover:scale-105 transition-all duration-300 shadow-md"
                data-testid="button-create-shopping-list"
              >
                <i className="fas fa-magic mr-2"></i>
                Crear lista de compras
              </Button>
            </div>
          )}
        </main>

        {/* Generate Shopping List Modal */}
        <Dialog open={showGenerateModal} onOpenChange={setShowGenerateModal}>
          <DialogContent className="max-w-sm mx-auto rounded-2xl border-0 glass-card">
            <DialogHeader className="text-center pb-2">
              <div className="w-12 h-12 food-gradient rounded-xl flex items-center justify-center mx-auto mb-3">
                <i className="fas fa-magic text-white"></i>
              </div>
              <DialogTitle className="text-lg">Crear lista de compras</DialogTitle>
              <DialogDescription className="text-sm">
                Selecciona las recetas y el número de personas para generar tu lista.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleGenerateShoppingList} className="space-y-4">
              <div>
                <Label htmlFor="servings" className="text-sm font-medium">Número de personas</Label>
                <Input
                  id="servings"
                  type="number"
                  min="1"
                  max="20"
                  value={servings}
                  onChange={(e) => setServings(parseInt(e.target.value) || 4)}
                  className="rounded-xl border-2 mt-1"
                  data-testid="input-servings"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Recetas guardadas</Label>
                <div className="max-h-48 overflow-y-auto space-y-2 mt-2 p-1">
                  {savedRecipes?.length === 0 ? (
                    <div className="text-center py-6">
                      <div className="w-12 h-12 bg-muted/50 rounded-xl flex items-center justify-center mx-auto mb-2">
                        <i className="fas fa-bookmark text-muted-foreground"></i>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        No tienes recetas guardadas. Guarda algunas recetas primero.
                      </p>
                    </div>
                  ) : (
                    savedRecipes?.map((recipe) => (
                      <div key={recipe.id} className="glass-card rounded-xl p-3 border border-border/50 hover:border-primary/30 transition-all duration-300">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={selectedRecipes.includes(recipe.id)}
                            onCheckedChange={() => toggleRecipeSelection(recipe.id)}
                            data-testid={`checkbox-recipe-${recipe.id}`}
                            className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{recipe.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {recipe.ingredients.length} ingredientes
                            </p>
                          </div>
                          {selectedRecipes.includes(recipe.id) && (
                            <div className="w-6 h-6 bg-primary/10 rounded-lg flex items-center justify-center">
                              <i className="fas fa-check text-primary text-xs"></i>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowGenerateModal(false)}
                  className="rounded-xl flex-1"
                  data-testid="button-cancel-shopping-list"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={generateShoppingListMutation.isPending || selectedRecipes.length === 0}
                  className="food-gradient text-white rounded-xl hover:scale-105 transition-all duration-300 shadow-md flex-1"
                  data-testid="button-generate-shopping-list"
                >
                  {generateShoppingListMutation.isPending ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2 text-sm"></i>
                      Generando...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-magic mr-2 text-sm"></i>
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
