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
        <div className="space-y-4 pt-4">
          {/* Título perfecto y elegante */}
          <div className="flex flex-col items-center space-y-4 animate-slide-up" style={{animationDelay: '0.35s'}}>
            {/* Contenedor principal del título */}
            <div className="relative group">
              {/* Multiple glow layers para depth */}
              <div className="absolute -inset-2 bg-gradient-to-r from-orange-300/30 via-red-300/30 to-pink-300/30 blur-2xl rounded-full animate-pulse-glow opacity-70"></div>
              <div className="absolute -inset-1 bg-gradient-to-r from-orange-400/20 via-red-400/20 to-pink-400/20 blur-xl rounded-full animate-pulse-glow" style={{animationDelay: '1s'}}></div>
              
              {/* Texto principal perfeccionado */}
              <h2 className="relative px-6 py-2 text-3xl font-extralight tracking-widest bg-gradient-to-r from-orange-600 via-red-500 via-pink-500 to-orange-600 bg-clip-text text-transparent animate-text-shine bg-size-200">
                Comenzar a cocinar
              </h2>
              
              {/* Subtle shadow para profundidad */}
              <div className="absolute inset-0 text-3xl font-extralight tracking-widest text-orange-200/10 blur-sm">
                Comenzar a cocinar
              </div>
            </div>
            
            {/* Elementos decorativos refinados */}
            <div className="flex items-center justify-center space-x-6">
              {/* Líneas laterales con sparkles */}
              <div className="flex items-center space-x-2">
                <div className="w-12 h-px bg-gradient-to-r from-transparent via-orange-300/70 to-orange-400/40 animate-fade-in" style={{animationDelay: '0.7s'}}></div>
                <div className="w-0.5 h-0.5 bg-orange-300/80 rounded-full animate-pulse-gentle" style={{animationDelay: '1.2s'}}></div>
              </div>
              
              {/* Centro decorativo mejorado */}
              <div className="relative">
                <div className="w-2 h-2 bg-gradient-to-r from-orange-400 to-pink-400 rounded-full animate-pulse-elegant shadow-lg shadow-orange-200/50" style={{animationDelay: '0.8s'}}></div>
                <div className="absolute inset-0 w-2 h-2 bg-gradient-to-r from-orange-400 to-pink-400 rounded-full animate-ping opacity-30" style={{animationDelay: '0.8s'}}></div>
              </div>
              
              <div className="flex items-center space-x-2">
                <div className="w-0.5 h-0.5 bg-pink-300/80 rounded-full animate-pulse-gentle" style={{animationDelay: '1.4s'}}></div>
                <div className="w-12 h-px bg-gradient-to-l from-transparent via-pink-300/70 to-pink-400/40 animate-fade-in" style={{animationDelay: '0.9s'}}></div>
              </div>
            </div>
          </div>
          
          <Link href="/access">
            <div className="relative p-[2px] rounded-2xl bg-gradient-to-r from-blue-500 via-purple-500 via-pink-500 to-orange-500 bg-[length:200%_200%] animate-gradient-shift">
              <Button 
                className="w-full bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 py-3 text-base font-semibold rounded-2xl hover:scale-[1.02] transition-all duration-300 shadow-lg animate-slide-up border-0"
                style={{animationDelay: '0.4s'}}
                data-testid="button-login"
              >
                <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar con Google
              </Button>
            </div>
          </Link>
          
          <p className="text-xs text-muted-foreground animate-slide-up" style={{animationDelay: '0.5s'}}>
            Al continuar aceptas nuestros términos y política de privacidad
          </p>
        </div>
      </div>
    </div>
  );
}
