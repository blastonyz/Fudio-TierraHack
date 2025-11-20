import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { Wallet, ChefHat } from "lucide-react";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const { connectWallet, isConnectingWallet, walletError, isLoading } = useAuth();
  const [error, setError] = useState("");

  const handleWalletConnect = async () => {
    setError("");
    
    const result = await connectWallet();
    
    if (result.error) {
      setError(result.error);
    } else if (result.address) {
      navigate("/");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 food-gradient rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ChefHat className="text-white w-8 h-8" />
          </div>
          <CardTitle className="text-2xl font-bold">Bienvenido a Fudio</CardTitle>
          <CardDescription>
            Conecta tu wallet para acceder
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {(error || walletError) && (
            <Alert variant="destructive">
              <AlertDescription>{error || walletError}</AlertDescription>
            </Alert>
          )}

          {/* Wallet Connect */}
          <div className="space-y-4">
            <Button
              type="button"
              className="w-full h-14 text-base font-semibold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
              onClick={handleWalletConnect}
              disabled={isConnectingWallet}
              data-testid="button-wallet-connect"
            >
              {isConnectingWallet ? (
                <div className="flex items-center">
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2"></div>
                  Conectando...
                </div>
              ) : (
                <>
                  <Wallet className="w-5 h-5 mr-2" />
                  Conectar Wallet
                </>
              )}
            </Button>
            
            <p className="text-xs text-center text-muted-foreground">
              Necesitas tener MetaMask u otra wallet Web3 instalada
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}