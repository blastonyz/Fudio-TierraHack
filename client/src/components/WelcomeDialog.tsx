import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, ChefHat } from "lucide-react";

interface WelcomeDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WelcomeDialog({ isOpen, onClose }: WelcomeDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90%] sm:max-w-md rounded-2xl">
        <DialogHeader>
          <div className="flex items-center justify-center gap-3 mb-4">
            <ChefHat className="w-12 h-12 text-orange-500" />
            <Sparkles className="w-10 h-10 text-yellow-500" />
          </div>
          <DialogTitle className="text-center text-2xl font-bold">
            ¡Bienvenido a Fudio! 🎉
          </DialogTitle>
          <DialogDescription className="text-center text-base mt-4 space-y-4">
            <p className="text-foreground font-medium">
              Estás en la <span className="text-orange-500 font-bold">versión beta (versión de prueba)</span> de Fudio
            </p>
            <p className="text-muted-foreground">
              Esperamos con ansias tus recomendaciones y dudas para mejorar tu experiencia
            </p>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-6">
          <Button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold py-6 rounded-xl shadow-lg"
            data-testid="button-welcome-continue"
          >
            Continuar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
