import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { ChefHat, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AccessPage() {
  const [, navigate] = useLocation();
  const [error, setError] = useState("");
  const { isAuthenticated, isLoading, connectWallet, isConnectingWallet, walletError } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleWalletConnect = async () => {
    setError("");
    
    const result = await connectWallet();
    
    if (result.error) {
      setError(result.error);
    } else if (result.address) {
      navigate("/");
    }
  };

  // Mostrar pantalla de login con botón
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <ChefHat className="w-16 h-16 text-orange-500" />
          <Wallet className="w-12 h-12 text-amber-500" />
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          ¡Bienvenido a Fudio!
        </h1>
        
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Descubre recetas con IA
        </p>
        
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
          Conecta tu wallet para acceder a todas las funciones
        </p>

        <Button
          onClick={handleWalletConnect}
          disabled={isConnectingWallet}
          className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold py-6 rounded-xl shadow-lg flex items-center justify-center gap-3"
          data-testid="button-wallet-connect"
        >
          {isConnectingWallet ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-b-transparent"></div>
              Conectando wallet...
            </>
          ) : (
            <>
              <Wallet className="w-5 h-5" />
              Conectar Wallet
            </>
          )}
        </Button>
        
        {(error || walletError) && (
          <p className="text-sm text-red-500 mt-4">
            {error || walletError}
          </p>
        )}
        
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
          Necesitas MetaMask u otra wallet Web3 instalada
        </p>
      </div>
    </div>
  );
}