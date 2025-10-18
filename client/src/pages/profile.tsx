import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import BottomNavigation from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface UserStats {
  dailySearchCount: number;
  maxDailySearches: number;
  isPremium: boolean;
}

export default function Profile() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [dietaryRestrictions, setDietaryRestrictions] = useState<string[]>((user as any)?.dietaryRestrictions || []);
  const [allergies, setAllergies] = useState<string[]>((user as any)?.allergies || []);
  const [cookingStyle, setCookingStyle] = useState((user as any)?.cookingStyle || "");
  const [maxCookingTime, setMaxCookingTime] = useState((user as any)?.maxCookingTime || 30);
  const [prefersFewUtensils, setPrefersFewUtensils] = useState((user as any)?.prefersFewUtensils || false);
  
  // PWA Installation states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [canInstall, setCanInstall] = useState(false);

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/user/stats"],
  });

  // PWA Installation logic
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      setCanInstall(true);
    };

    const handleAppInstalled = () => {
      setCanInstall(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setCanInstall(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) {
      // Fallback for iOS or browsers that don't support the API
      toast({
        title: "Agregar a pantalla de inicio",
        description: "Para agregar Fudio a tu pantalla de inicio, usa el menú 'Compartir' de tu navegador y selecciona 'Agregar a pantalla de inicio'.",
        duration: 8000,
      });
      return;
    }

    // Show the install prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      toast({
        title: "¡Perfecto!",
        description: "Fudio se está instalando en tu celular. ¡Ya tendrás acceso directo!",
      });
    }
    
    // Clear the deferred prompt
    setDeferredPrompt(null);
    setCanInstall(false);
  };

  const updatePreferencesMutation = useMutation({
    mutationFn: async (preferences: any) => {
      const response = await apiRequest('PUT', '/api/user/preferences', preferences);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Éxito",
        description: "Preferencias actualizadas correctamente.",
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

      toast({
        title: "Error",
        description: "No se pudieron actualizar las preferencias.",
        variant: "destructive",
      });
    },
  });

  const handleSavePreferences = () => {
    updatePreferencesMutation.mutate({
      dietaryRestrictions,
      allergies,
      cookingStyle: cookingStyle || null,
      maxCookingTime,
      prefersFewUtensils,
    });
  };

  const handleLogout = async () => {
    try {
      await signOut();
      // Redirigir a la página de bienvenida después del logout
      setLocation("/landing");
    } catch (error) {
      console.error('Error during logout:', error);
      toast({
        title: "Error",
        description: "Hubo un problema al cerrar sesión.",
        variant: "destructive",
      });
    }
  };

  const toggleDietaryRestriction = (restriction: string) => {
    setDietaryRestrictions(prev => 
      prev.includes(restriction) 
        ? prev.filter(r => r !== restriction)
        : [...prev, restriction]
    );
  };

  const toggleAllergy = (allergy: string) => {
    setAllergies(prev => 
      prev.includes(allergy) 
        ? prev.filter(a => a !== allergy)
        : [...prev, allergy]
    );
  };

  const dietaryOptions = [
    { id: "vegano", label: "Vegano" },
    { id: "vegetariano", label: "Vegetariano" },
    { id: "pescetariano", label: "Pescetariano" },
    { id: "keto", label: "Keto" },
    { id: "low_carb", label: "Low Carb" },
    { id: "mediterranea", label: "Mediterránea" },
  ];

  const allergyOptions = [
    { id: "sin_gluten", label: "Sin gluten" },
    { id: "sin_lactosa", label: "Sin lactosa" },
    { id: "sin_huevo", label: "Sin huevo" },
    { id: "sin_frutos_secos", label: "Sin frutos secos" },
    { id: "sin_mariscos", label: "Sin mariscos" },
    { id: "sin_soja", label: "Sin soja" },
  ];

  return (
    <div className="min-h-screen max-w-md mx-auto modern-gradient pb-20">
      {/* Modern Header */}
      <header className="sticky top-0 z-50 glass-card border-b-0 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Mi Perfil</h1>
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
            <i className="fas fa-cog text-primary"></i>
          </div>
        </div>
      </header>

      <main className="px-6 py-8 space-y-8">
        {/* Enhanced User Info Card */}
        <div className="glass-card rounded-3xl p-6 shadow-lg animate-fade-in">
          <div className="flex items-center space-x-4 mb-6">
            <div className="relative">
              <div className="w-20 h-20 rounded-3xl overflow-hidden shadow-lg">
                {(user as any)?.profileImageUrl ? (
                  <img 
                    src={(user as any).profileImageUrl} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full food-gradient flex items-center justify-center">
                    <i className="fas fa-user text-white text-2xl"></i>
                  </div>
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-foreground">
                {(user as any)?.firstName || (user as any)?.email?.split('@')[0] || "Usuario"}
              </h2>
              <p className="text-sm text-muted-foreground mb-2">{(user as any)?.email}</p>
              {userStats && (
                <div className="flex items-center space-x-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    userStats.isPremium 
                      ? "bg-gradient-to-r from-amber-400 to-orange-500 text-white" 
                      : "bg-primary/10 text-primary"
                  }`}>
                    {userStats.isPremium ? "✨ Premium" : "🍽️ Gratuito"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Usage Stats */}
          {userStats && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-2xl">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <i className="fas fa-search text-primary"></i>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Búsquedas hoy</p>
                    <p className="text-xs text-muted-foreground">Límite diario</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-foreground">
                    {userStats.dailySearchCount}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    de {userStats.maxDailySearches}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Preferences */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-foreground">Preferencias de cocina</h3>
          
          {/* Cooking Style */}
          <div className="space-y-2">
            <Label htmlFor="cooking-style">Estilo de cocina preferido</Label>
            <Select value={cookingStyle} onValueChange={setCookingStyle}>
              <SelectTrigger data-testid="select-cooking-style">
                <SelectValue placeholder="Selecciona un estilo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="saludable">Saludable</SelectItem>
                <SelectItem value="economico">Económico</SelectItem>
                <SelectItem value="rapido">Rápido</SelectItem>
                <SelectItem value="gourmet">Gourmet</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Max Cooking Time */}
          <div className="space-y-2">
            <Label htmlFor="max-time">Tiempo máximo de cocción (minutos)</Label>
            <Input
              id="max-time"
              type="number"
              value={maxCookingTime}
              onChange={(e) => setMaxCookingTime(parseInt(e.target.value) || 30)}
              min="5"
              max="120"
              data-testid="input-max-cooking-time"
            />
          </div>

          {/* Few Utensils */}
          <div className="flex items-center space-x-2">
            <Switch
              id="few-utensils"
              checked={prefersFewUtensils}
              onCheckedChange={setPrefersFewUtensils}
              data-testid="switch-few-utensils"
            />
            <Label htmlFor="few-utensils">Prefiero recetas con pocos utensilios</Label>
          </div>

          <Separator />

          {/* Dietary Restrictions */}
          <div className="space-y-3">
            <Label>Restricciones dietéticas</Label>
            <div className="grid grid-cols-2 gap-2">
              {dietaryOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => toggleDietaryRestriction(option.id)}
                  className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                    dietaryRestrictions.includes(option.id)
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted text-muted-foreground hover:bg-border"
                  }`}
                  data-testid={`button-dietary-${option.id}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Allergies */}
          <div className="space-y-3">
            <Label>Alergias</Label>
            <div className="grid grid-cols-2 gap-2">
              {allergyOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => toggleAllergy(option.id)}
                  className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                    allergies.includes(option.id)
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-muted text-muted-foreground hover:bg-border"
                  }`}
                  data-testid={`button-allergy-${option.id}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Save Button */}
          <Button
            onClick={handleSavePreferences}
            disabled={updatePreferencesMutation.isPending}
            className="w-full bg-primary text-primary-foreground"
            data-testid="button-save-preferences"
          >
            {updatePreferencesMutation.isPending ? "Guardando..." : "Guardar preferencias"}
          </Button>
        </div>

        {/* Premium Section */}
        {!userStats?.isPremium && (
          <div className="bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/20 rounded-2xl p-6">
            <div className="text-center space-y-3">
              <i className="fas fa-crown text-secondary text-2xl"></i>
              <h3 className="font-semibold text-foreground">Hazte Premium</h3>
              <p className="text-sm text-muted-foreground">
                Obtén búsquedas ilimitadas, listas de compras automáticas y menús semanales avanzados.
              </p>
              <Button
                className="bg-secondary text-secondary-foreground"
                data-testid="button-upgrade-premium"
              >
                Ver planes (Próximamente)
              </Button>
            </div>
          </div>
        )}

        {/* Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Configuración</h3>
          
          {/* Install App Button */}
          <Button
            variant="ghost"
            className="w-full justify-start text-left bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950 border border-green-200/50 dark:border-green-700/50 hover:from-green-100 hover:to-blue-100 dark:hover:from-green-900 dark:hover:to-blue-900"
            onClick={handleInstallApp}
            data-testid="button-install-app"
          >
            <i className="fas fa-mobile-alt mr-3 text-green-600 dark:text-green-400"></i>
            <div className="flex flex-col items-start">
              <span className="font-medium text-green-800 dark:text-green-200">
                📱 Agregar a tu celular
              </span>
              <span className="text-xs text-green-600 dark:text-green-300 mt-1">
                Instala la app para acceso rápido
              </span>
            </div>
          </Button>
          
          <Button
            variant="ghost"
            className="w-full justify-start text-left"
            disabled
            data-testid="button-restore-purchases"
          >
            <i className="fas fa-refresh mr-3"></i>
            Restaurar compras (Próximamente)
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-left"
            disabled
            data-testid="button-manage-subscription"
          >
            <i className="fas fa-cog mr-3"></i>
            Administrar suscripción (Próximamente)
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-left"
            data-testid="button-privacy-policy"
          >
            <i className="fas fa-shield-alt mr-3"></i>
            Política de Privacidad
          </Button>

          <Separator />

          <Button
            variant="destructive"
            onClick={handleLogout}
            className="w-full"
            data-testid="button-logout"
          >
            <i className="fas fa-sign-out-alt mr-2"></i>
            Cerrar sesión
          </Button>
        </div>
      </main>

      <BottomNavigation currentPage="profile" />
    </div>
  );
}
