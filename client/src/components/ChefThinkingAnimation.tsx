import { useState, useEffect } from 'react';

export default function ChefThinkingAnimation() {
  const [currentStep, setCurrentStep] = useState(0);
  
  const steps = [
    "Cocinando...",
    "Mezclando...",
    "¡Casi listo!"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % steps.length);
    }, 1200);

    return () => clearInterval(interval);
  }, [steps.length]);

  return (
    <div className="flex flex-col items-center justify-center py-2 space-y-2">
      {/* Sartén con ingredientes saltando */}
      <div className="relative w-12 h-12">
        {/* Sartén base */}
        <div className="absolute bottom-0 w-10 h-3 bg-gray-800 rounded-full shadow-md pan-shake"></div>
        <div className="absolute bottom-1 left-1 w-8 h-1 bg-gray-600 rounded-full"></div>
        
        {/* Mango de la sartén */}
        <div className="absolute bottom-1 -right-1 w-3 h-1 bg-gray-700 rounded-full"></div>
        
        {/* Ingredientes saltando */}
        <div className="absolute bottom-2 left-2 w-1.5 h-1.5 bg-red-500 rounded-full ingredient-jump-1"></div> {/* Tomate */}
        <div className="absolute bottom-2 left-4 w-1.5 h-1.5 bg-green-500 rounded-full ingredient-jump-2"></div> {/* Pimiento verde */}
        <div className="absolute bottom-2 left-6 w-1.5 h-1.5 bg-orange-400 rounded-full ingredient-jump-3"></div> {/* Zanahoria */}
        <div className="absolute bottom-2 left-3 w-1.5 h-1.5 bg-yellow-400 rounded-full ingredient-jump-4"></div> {/* Maíz */}
        <div className="absolute bottom-2 left-5 w-1.5 h-1.5 bg-purple-400 rounded-full ingredient-jump-5"></div> {/* Cebolla morada */}
        <div className="absolute bottom-2 left-7 w-1.5 h-1.5 bg-amber-600 rounded-full ingredient-jump-6"></div> {/* Carne */}
        
        {/* Vapor sutil */}
        <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 flex space-x-0.5">
          <div className="w-0.5 h-3 bg-gradient-to-t from-gray-200 to-transparent rounded-full steam-animation-1 opacity-60"></div>
          <div className="w-0.5 h-2 bg-gradient-to-t from-gray-200 to-transparent rounded-full steam-animation-2 opacity-60"></div>
        </div>
      </div>

      {/* Texto sutil */}
      <div className="text-center">
        <p className="text-gray-500 font-medium text-xs animate-pulse">
          {steps[currentStep]}
        </p>
        <div className="flex justify-center space-x-1 mt-1">
          <div className="w-1 h-1 bg-orange-300 rounded-full chef-loading-dots"></div>
          <div className="w-1 h-1 bg-orange-300 rounded-full chef-loading-dots"></div>
          <div className="w-1 h-1 bg-orange-300 rounded-full chef-loading-dots"></div>
        </div>
      </div>
    </div>
  );
}