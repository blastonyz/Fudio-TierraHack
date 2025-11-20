import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ChefHat, Sparkles, Trophy, Users, Wallet } from "lucide-react";
import { useState } from "react";

export default function Landing() {
  const { createGuestSession, connectWallet, walletError } = useAuth();
  const [, navigate] = useLocation();
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState("");

  const handleStartCooking = () => {
    createGuestSession();
    navigate("/chat");
  };

  const handleWalletConnect = async () => {
    setIsConnecting(true);
    setError("");
    
    const result = await connectWallet();
    
    if (result.error) {
      setError(result.error);
      setIsConnecting(false);
    } else if (result.address) {
      // Successfully connected
      navigate("/chat");
    } else {
      setIsConnecting(false);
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

          {/* Login con Wallet - Secundario */}
          <Button
            onClick={handleWalletConnect}
            disabled={isConnecting}
            variant="outline"
            className="w-full py-6 text-base font-semibold rounded-2xl border-2 hover:bg-accent/10 transition-all duration-300"
            data-testid="button-wallet-connect"
          >
            {isConnecting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-orange-500 border-b-transparent mr-3"></div>
                Conectando wallet...
              </>
            ) : (
              <>
                <Wallet className="w-5 h-5 mr-3" />
                Conectar Wallet
              </>
            )}
          </Button>
          
          {(error || walletError) && (
            <p className="text-xs text-red-500 text-center -mt-2">
              {error || walletError}
            </p>
          )}
          
          <p className="text-xs text-muted-foreground text-center pt-2">
            Al continuar aceptas nuestros términos y política de privacidad
          </p>
        </div>
      </div>
    </div>
  );
}
