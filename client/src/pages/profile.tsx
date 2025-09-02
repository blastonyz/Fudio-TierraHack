import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [dietaryRestrictions, setDietaryRestrictions] = useState<string[]>(user?.dietaryRestrictions || []);
  const [allergies, setAllergies] = useState<string[]>(user?.allergies || []);
  const [cookingStyle, setCookingStyle] = useState(user?.cookingStyle || "");
  const [maxCookingTime, setMaxCookingTime] = useState(user?.maxCookingTime || 30);
  const [prefersFewUtensils, setPrefersFewUtensils] = useState(user?.prefersFewUtensils || false);

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/user/stats"],
  });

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

  const handleLogout = () => {
    window.location.href = "/api/logout";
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
    <div className="min-h-screen max-w-md mx-auto bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Perfil</h1>
        </div>
      </header>

      <main className="px-4 py-6 space-y-8">
        {/* User Info */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-muted rounded-full overflow-hidden">
              {user?.profileImageUrl ? (
                <img 
                  src={user.profileImageUrl} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-secondary flex items-center justify-center">
                  <i className="fas fa-user text-secondary-foreground text-xl"></i>
                </div>
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-card-foreground">
                {user?.firstName || user?.email || "Usuario"}
              </h2>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          {/* Usage Stats */}
          {userStats && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Plan actual</span>
                <span className="text-sm font-medium text-card-foreground">
                  {userStats.isPremium ? "Premium" : "Gratuito"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Búsquedas hoy</span>
                <span className="text-sm font-medium text-card-foreground">
                  {userStats.dailySearchCount}/{userStats.maxDailySearches}
                </span>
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
