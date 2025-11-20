import { storage } from "./storage";

// Script para crear desafíos de ejemplo
async function seedChallenges() {
  console.log("🌱 Creando desafíos de ejemplo...");

  const now = new Date();
  const oneWeekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  const challenges = [
    {
      title: "Chef Principiante",
      description: "Cocina 3 recetas diferentes esta semana y descubre nuevos sabores",
      type: "cook_recipes",
      targetValue: 3,
      rewardPoints: 100,
      rewardBadge: "🏆 Chef Principiante",
      startDate: now,
      endDate: oneWeekFromNow,
      isActive: true,
    },
    {
      title: "Explorador Culinario",
      description: "Prueba 5 recetas nuevas que nunca has cocinado antes",
      type: "try_new",
      targetValue: 5,
      rewardPoints: 150,
      rewardBadge: "✨ Explorador Culinario",
      startDate: now,
      endDate: oneWeekFromNow,
      isActive: true,
    },
    {
      title: "Racha de Fuego",
      description: "Cocina al menos una receta durante 7 días consecutivos",
      type: "consecutive_days",
      targetValue: 7,
      rewardPoints: 200,
      rewardBadge: "🔥 Racha de Fuego",
      startDate: now,
      endDate: oneWeekFromNow,
      isActive: true,
    },
    {
      title: "Coleccionista",
      description: "Guarda 10 recetas en tus colecciones para cocinar después",
      type: "save_recipes",
      targetValue: 10,
      rewardPoints: 75,
      rewardBadge: "❤️ Coleccionista",
      startDate: now,
      endDate: oneWeekFromNow,
      isActive: true,
    },
    {
      title: "Maestro de Ingredientes",
      description: "Usa al menos 15 ingredientes diferentes en tus recetas esta semana",
      type: "use_ingredients",
      targetValue: 15,
      rewardPoints: 125,
      rewardBadge: "🥬 Maestro de Ingredientes",
      startDate: now,
      endDate: oneWeekFromNow,
      isActive: true,
    },
  ];

  try {
    for (const challenge of challenges) {
      await storage.createChallenge(challenge);
      console.log(`✅ Desafío creado: ${challenge.title}`);
    }
    
    console.log("\n🎉 ¡Desafíos de ejemplo creados exitosamente!");
    console.log(`📅 Válidos hasta: ${oneWeekFromNow.toLocaleDateString('es-ES')}`);
  } catch (error) {
    console.error("❌ Error creando desafíos:", error);
  }
}

// Ejecutar si se corre directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  seedChallenges()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { seedChallenges };

