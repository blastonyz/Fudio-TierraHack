import { useState, useEffect } from 'react';

export default function ChefThinkingAnimation() {
  const [currentStep, setCurrentStep] = useState(0);
  
  const steps = [
    "Analizando ingredientes...",
    "Explorando recetas...",
    "Seleccionando lo mejor...",
    "¡Casi listo!"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % steps.length);
    }, 1000);

    return () => clearInterval(interval);
  }, [steps.length]);

  return (
    <div className="flex flex-col items-center justify-center py-8 space-y-4">
      {/* Chef Hat Animation */}
      <div className="relative">
        {/* Hat */}
        <div className="w-16 h-16 relative animate-bounce">
          <div className="absolute bottom-0 w-16 h-4 bg-white rounded-full shadow-lg border-2 border-gray-200"></div>
          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-12 h-12 bg-white rounded-full shadow-lg border-2 border-gray-200 chef-hat-animation"></div>
          {/* Chef Hat Dots */}
          <div className="absolute top-3 left-6 w-1 h-1 bg-gray-300 rounded-full animate-pulse delay-100"></div>
          <div className="absolute top-1 left-8 w-1 h-1 bg-gray-300 rounded-full animate-pulse delay-300"></div>
          <div className="absolute top-2 left-10 w-1 h-1 bg-gray-300 rounded-full animate-pulse delay-500"></div>
        </div>
        
        {/* Cooking Steam */}
        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
          <div className="w-1 h-6 bg-gradient-to-t from-gray-300 to-transparent rounded-full steam-animation-1"></div>
          <div className="w-1 h-4 bg-gradient-to-t from-gray-300 to-transparent rounded-full steam-animation-2"></div>
          <div className="w-1 h-5 bg-gradient-to-t from-gray-300 to-transparent rounded-full steam-animation-3"></div>
        </div>
      </div>

      {/* Utensils Animation */}
      <div className="flex space-x-4">
        <div className="w-8 h-8 text-orange-500 transform utensil-rotate-1">
          🥄
        </div>
        <div className="w-8 h-8 text-orange-600 transform utensil-rotate-2">
          🍴
        </div>
        <div className="w-8 h-8 text-orange-500 transform utensil-rotate-3">
          🔪
        </div>
      </div>

      {/* Thinking Text */}
      <div className="text-center">
        <p className="text-gray-600 font-medium text-sm animate-pulse">
          {steps[currentStep]}
        </p>
        <div className="flex justify-center space-x-1 mt-2">
          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce delay-100"></div>
          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce delay-200"></div>
        </div>
      </div>

      {/* CSS animations integradas en las clases de Tailwind */}
    </div>
  );
}