import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { ChefHat, Sparkles } from "lucide-react";

export default function AccessPage() {
  const [, navigate] = useLocation();
  const [hasAttempted, setHasAttempted] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Auto-start Google OAuth when page loads
  useEffect(() => {
    const startGoogleAuth = async () => {
      // Solo intentar una vez
      if (hasAttempted || isLoading || isAuthenticated) return;
      
      setHasAttempted(true);

      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}`,
          }
        });

        // Si hay error o el usuario cancela, volver al landing
        if (error) {
          console.error('Google auth error:', error);
          navigate("/");
        }
      } catch (err: any) {
        console.error('Error starting Google auth:', err);
        navigate("/");
      }
    };

    startGoogleAuth();
  }, [hasAttempted, isLoading, isAuthenticated, navigate]);

  // Mostrar spinner mientras se redirige a Google
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <ChefHat className="w-12 h-12 text-orange-500 animate-pulse" />
          <Sparkles className="w-8 h-8 text-yellow-500 animate-pulse" />
        </div>
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-b-transparent mx-auto mb-4"></div>
        <p className="text-gray-700 font-medium text-lg">Redirigiendo a Google...</p>
        <p className="text-gray-500 text-sm mt-2">Un momento por favor</p>
      </div>
    </div>
  );
}