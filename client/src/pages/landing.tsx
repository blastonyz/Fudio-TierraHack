import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";

export default function Landing() {
  const { createGuestSession } = useAuth();

  return (
    <div className="min-h-screen max-w-md mx-auto bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-background dark:via-background dark:to-background flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-100/30 to-amber-100/30 dark:from-transparent dark:to-transparent"></div>
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-orange-200/20 rounded-full blur-3xl dark:bg-transparent"></div>
      <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-amber-200/20 rounded-full blur-3xl dark:bg-transparent"></div>
      
      <div className="relative z-10 text-center space-y-6 animate-fade-in">
        {/* Logo and Brand */}
        <div className="space-y-4">
          <div className="w-16 h-16 food-gradient rounded-2xl flex items-center justify-center mx-auto shadow-lg animate-bounce-soft">
            <i className="fas fa-utensils text-white text-xl"></i>
          </div>
          <h1 className="text-3xl font-bold text-foreground">Fudio</h1>
          <p className="text-base text-muted-foreground max-w-xs leading-relaxed">
            Descubre recetas perfectas con IA usando texto o fotos de tus ingredientes
          </p>
        </div>

        {/* Features */}
        <div className="space-y-3">
          <div className="glass-card rounded-2xl p-3 border border-primary/20 animate-slide-up" style={{animationDelay: '0.1s'}}>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-orange-100 to-orange-50 border border-orange-200/50 rounded-xl flex items-center justify-center shadow-sm">
                <i className="fas fa-camera text-orange-600 text-sm"></i>
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-sm text-card-foreground">Sube fotos</h3>
                <p className="text-xs text-muted-foreground">De tu heladera o ingredientes</p>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-3 border border-secondary/20 animate-slide-up" style={{animationDelay: '0.2s'}}>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center">
                <i className="fas fa-comments text-secondary text-sm"></i>
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-sm text-card-foreground">Conversa con IA</h3>
                <p className="text-xs text-muted-foreground">Dile qué quieres cocinar</p>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-3 border border-accent/20 animate-slide-up" style={{animationDelay: '0.3s'}}>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center">
                <i className="fas fa-bookmark text-accent text-sm"></i>
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-sm text-card-foreground">Guarda recetas</h3>
                <p className="text-xs text-muted-foreground">Organiza en colecciones</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="space-y-3 pt-4">
          {/* Título agregado arriba de los botones */}
          <h2 className="text-xl font-bold text-foreground animate-slide-up" style={{animationDelay: '0.35s'}}>
            Comenzar a cocinar
          </h2>
          
          <Link href="/access">
            <Button 
              className="w-full food-gradient text-white py-3 text-base font-semibold rounded-2xl hover:scale-105 transition-all duration-300 shadow-lg animate-slide-up"
              style={{animationDelay: '0.4s'}}
              data-testid="button-login"
            >
              <i className="fab fa-google mr-2"></i>
              Continuar con Google
            </Button>
          </Link>
          
          <Button 
            onClick={createGuestSession}
            variant="outline"
            className="w-full border-2 border-primary/20 text-primary py-3 text-base font-semibold rounded-2xl hover:scale-105 hover:bg-primary/5 transition-all duration-300 animate-slide-up"
            style={{animationDelay: '0.45s'}}
            data-testid="button-guest-mode"
          >
            <i className="fas fa-eye mr-2"></i>
            Probar de manera limitada
          </Button>
          
          <p className="text-xs text-muted-foreground animate-slide-up" style={{animationDelay: '0.5s'}}>
            Al continuar aceptas nuestros términos y política de privacidad
          </p>
        </div>
      </div>
    </div>
  );
}
