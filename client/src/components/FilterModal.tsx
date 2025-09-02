import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Filters {
  timeRange?: string;
  difficulty?: string;
  dietaryRestrictions?: string[];
  tags?: string[];
}

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
}

export default function FilterModal({ isOpen, onClose, filters, onFiltersChange }: FilterModalProps) {
  const timeRanges = [
    { id: "lte_10", label: "≤10 min" },
    { id: "lte_15", label: "≤15 min" },
    { id: "min_16_30", label: "16-30 min" },
    { id: "min_31_45", label: "31-45 min" },
    { id: "gt_45", label: ">45 min" },
  ];

  const difficulties = [
    { id: "muy_facil", label: "Muy fácil" },
    { id: "facil", label: "Fácil" },
    { id: "media", label: "Media" },
    { id: "avanzada", label: "Avanzada" },
  ];

  const dietaryRestrictions = [
    { id: "vegano", label: "Vegano" },
    { id: "vegetariano", label: "Vegetariano" },
    { id: "sin_gluten", label: "Sin gluten" },
    { id: "sin_lactosa", label: "Sin lactosa" },
    { id: "keto", label: "Keto" },
    { id: "low_carb", label: "Low Carb" },
  ];

  const updateFilter = (key: keyof Filters, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const toggleArrayFilter = (key: 'dietaryRestrictions' | 'tags', value: string) => {
    const currentArray = filters[key] || [];
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value];
    updateFilter(key, newArray);
  };

  const clearFilters = () => {
    onFiltersChange({});
  };

  const applyFilters = () => {
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Filtros</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Time Filter */}
          <div className="space-y-3">
            <h4 className="font-medium text-foreground">Tiempo de cocción</h4>
            <div className="flex flex-wrap gap-2">
              {timeRanges.map((range) => (
                <button
                  key={range.id}
                  onClick={() => updateFilter('timeRange', 
                    filters.timeRange === range.id ? undefined : range.id
                  )}
                  className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                    filters.timeRange === range.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-border"
                  }`}
                  data-testid={`filter-time-${range.id}`}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty Filter */}
          <div className="space-y-3">
            <h4 className="font-medium text-foreground">Dificultad</h4>
            <div className="flex flex-wrap gap-2">
              {difficulties.map((diff) => (
                <button
                  key={diff.id}
                  onClick={() => updateFilter('difficulty', 
                    filters.difficulty === diff.id ? undefined : diff.id
                  )}
                  className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                    filters.difficulty === diff.id
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted text-muted-foreground hover:bg-border"
                  }`}
                  data-testid={`filter-difficulty-${diff.id}`}
                >
                  {diff.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dietary Restrictions */}
          <div className="space-y-3">
            <h4 className="font-medium text-foreground">Restricciones dietéticas</h4>
            <div className="flex flex-wrap gap-2">
              {dietaryRestrictions.map((diet) => (
                <button
                  key={diet.id}
                  onClick={() => toggleArrayFilter('dietaryRestrictions', diet.id)}
                  className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                    filters.dietaryRestrictions?.includes(diet.id)
                      ? "bg-secondary text-secondary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-border"
                  }`}
                  data-testid={`filter-dietary-${diet.id}`}
                >
                  {diet.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={clearFilters}
              className="flex-1"
              data-testid="button-clear-filters"
            >
              Limpiar
            </Button>
            <Button
              onClick={applyFilters}
              className="flex-1 bg-primary text-primary-foreground"
              data-testid="button-apply-filters"
            >
              Aplicar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
