import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { ChefHat, Sparkles, Trophy, Users, Heart } from "lucide-react";
import { useState } from "react";

export default function Landing() {
  const { createGuestSession } = useAuth();
  const [, navigate] = useLocation();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleStartCooking = () => {
    createGuestSession();
    navigate("/chat");
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}`,
        }
      });

      if (error) {
        console.error('Google auth error:', error);
        setIsLoggingIn(false);
      }
    } catch (err: any) {
      console.error('Error starting Google auth:', err);
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col px-6 py-8 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-100/30 to-amber-100/30 dark:from-orange-900/10 dark:to-amber-900/10"></div>
      <div className="absolute -top-20 -right-20 w-60 h-60 bg-orange-200/30 rounded-full blur-3xl dark:bg-orange-500/10"></div>
      <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-amber-200/30 rounded-full blur-3xl dark:bg-amber-500/10"></div>
      
      <div className="relative z-10 flex flex-col flex-1">
        {/* Header con Logo */}
        <div className="text-center space-y-4 pt-8 animate-fade-in">
          <div className="w-20 h-20 food-gradient rounded-3xl flex items-center justify-center mx-auto shadow-lg animate-bounce-soft">
            <ChefHat className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-foreground">Fudio</h1>
        </div>

        {/* Hero Message */}
        <div className="text-center space-y-3 mt-8 animate-slide-up" style={{animationDelay: '0.1s'}}>
          <h2 className="text-2xl font-bold text-foreground leading-tight">
            Cocina mejor,<br />gana recompensas
          </h2>
          <p className="text-base text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Descubre recetas personalizadas con IA, completa tus platos y conecta con creadores de contenido
          </p>
        </div>

        {/* Beneficios Cards */}
        <div className="space-y-3 mt-8 animate-slide-up" style={{animationDelay: '0.2s'}}>
          {/* Recetas Personalizadas */}
          <div className="glass-card rounded-2xl p-4 border border-orange-200/30 dark:border-orange-800/30 flex items-start gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground text-sm mb-1">Recetas con IA</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sube fotos de tus ingredientes o describe lo que tienes y recibe recetas perfectas al instante
              </p>
            </div>
          </div>

          {/* Recompensas */}
          <div className="glass-card rounded-2xl p-4 border border-amber-200/30 dark:border-amber-800/30 flex items-start gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground text-sm mb-1">Gana recompensas</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Completa recetas exitosamente y acumula puntos por comer mejor cada día
              </p>
            </div>
          </div>

          {/* Interacción con Creadores */}
          <div className="glass-card rounded-2xl p-4 border border-green-200/30 dark:border-green-800/30 flex items-start gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground text-sm mb-1">Conecta con creadores</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Interactúa con chefs y creadores de contenido, aprende sus secretos y mejora tus habilidades
              </p>
            </div>
          </div>
        </div>

        {/* CTA Principal - Empezar sin registro */}
        <div className="mt-auto pt-8 space-y-4 animate-slide-up" style={{animationDelay: '0.3s'}}>
          <Button
            onClick={handleStartCooking}
            className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white py-6 text-lg font-bold rounded-2xl shadow-lg hover:scale-[1.02] transition-all duration-300"
            data-testid="button-start-cooking"
          >
            <ChefHat className="w-5 h-5 mr-2" />
            Empezar a cocinar
          </Button>
          
          <p className="text-xs text-center text-muted-foreground">
            5 búsquedas gratis • Sin registro necesario
          </p>

          {/* Divider */}
          <div className="flex items-center gap-3 py-2">
            <div className="flex-1 h-px bg-border"></div>
            <span className="text-xs text-muted-foreground">o</span>
            <div className="flex-1 h-px bg-border"></div>
          </div>

          {/* Login con Google - Secundario */}
          <Button
            onClick={handleGoogleLogin}
            disabled={isLoggingIn}
            variant="outline"
            className="w-full py-6 text-base font-semibold rounded-2xl border-2 hover:bg-accent/10 transition-all duration-300"
            data-testid="button-google-login"
          >
            {isLoggingIn ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-orange-500 border-b-transparent mr-3"></div>
                Iniciando sesión...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar con Google
              </>
            )}
          </Button>
          
          <p className="text-xs text-muted-foreground text-center pt-2">
            Al continuar aceptas nuestros términos y política de privacidad
          </p>
        </div>
      </div>
    </div>
  );
}
