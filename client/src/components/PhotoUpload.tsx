import { Button } from "@/components/ui/button";

interface PhotoUploadProps {
  images: File[];
  onRemove: (index: number) => void;
}

export default function PhotoUpload({ images, onRemove }: PhotoUploadProps) {
  if (images.length === 0) return null;

  return (
    <div className="mt-3 p-3 bg-muted/50 rounded-lg border border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-foreground">
          Imágenes seleccionadas ({images.length}/3)
        </span>
      </div>
      
      <div className="flex flex-wrap gap-2">
        {images.map((image, index) => (
          <div key={index} className="relative">
            <div className="w-16 h-16 bg-background rounded-lg overflow-hidden border border-border">
              <img
                src={URL.createObjectURL(image)}
                alt={`Imagen ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
            <button
              onClick={() => onRemove(index)}
              className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs"
              data-testid={`button-remove-image-${index}`}
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        ))}
      </div>
      
      {images.length >= 3 && (
        <p className="text-xs text-muted-foreground mt-2">
          Máximo 3 imágenes permitidas
        </p>
      )}
    </div>
  );
}
