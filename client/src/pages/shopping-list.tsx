import BottomNavigation from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";

export default function ShoppingList() {
  return (
    <div className="min-h-screen max-w-md mx-auto bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Lista de compras</h1>
          <button className="p-2 hover:bg-muted rounded-lg transition-colors">
            <i className="fas fa-plus text-muted-foreground"></i>
          </button>
        </div>
      </header>

      <main className="px-4 py-6">
        {/* Premium Feature Placeholder */}
        <div className="text-center py-12">
          <div className="w-20 h-20 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-6">
            <i className="fas fa-shopping-list text-white text-2xl"></i>
          </div>
          
          <h2 className="text-2xl font-bold text-foreground mb-4">Lista de compras automática</h2>
          
          <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
            Genera listas de compras basadas en tus recetas guardadas y menús semanales. Disponible próximamente con Premium.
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
      </main>

      <BottomNavigation currentPage="shopping-list" />
    </div>
  );
}
