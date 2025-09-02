import { Button } from "@/components/ui/button";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-background flex flex-col items-center justify-center px-6">
      <div className="text-center space-y-8">
        {/* Logo and Brand */}
        <div className="space-y-4">
          <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto">
            <i className="fas fa-utensils text-primary-foreground text-2xl"></i>
          </div>
          <h1 className="text-4xl font-bold text-foreground">Fudio</h1>
          <p className="text-lg text-muted-foreground max-w-sm">
            Descubre recetas perfectas con IA usando texto o fotos de tus ingredientes
          </p>
        </div>

        {/* Features */}
        <div className="space-y-6">
          <div className="flex items-center space-x-4 p-4 bg-card rounded-2xl border border-border">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
              <i className="fas fa-camera text-primary"></i>
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-card-foreground">Sube fotos</h3>
              <p className="text-sm text-muted-foreground">De tu heladera o ingredientes</p>
            </div>
          </div>

          <div className="flex items-center space-x-4 p-4 bg-card rounded-2xl border border-border">
            <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center">
              <i className="fas fa-comments text-secondary"></i>
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-card-foreground">Conversa con IA</h3>
              <p className="text-sm text-muted-foreground">Dile qué quieres cocinar</p>
            </div>
          </div>

          <div className="flex items-center space-x-4 p-4 bg-card rounded-2xl border border-border">
            <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
              <i className="fas fa-bookmark text-accent"></i>
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-card-foreground">Guarda recetas</h3>
              <p className="text-sm text-muted-foreground">Organiza en colecciones</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="space-y-4 pt-8">
          <Button 
            onClick={handleLogin}
            className="w-full bg-primary text-primary-foreground py-4 text-lg font-semibold rounded-2xl"
            data-testid="button-login"
          >
            Comenzar a cocinar
          </Button>
          <p className="text-xs text-muted-foreground">
            Al continuar aceptas nuestros términos y política de privacidad
          </p>
        </div>
      </div>
    </div>
  );
}
