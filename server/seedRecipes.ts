import { db } from "./db";
import { recipes } from "@shared/schema";

const sampleRecipes = [
  {
    title: "Empanadas Argentinas",
    description: "Deliciosas empanadas caseras con relleno de carne, perfectas para compartir en familia.",
    creatorName: "Chef María González",
    creatorInstagram: "@chefmaria",
    creatorTiktok: "@chefmaria_cocina",
    imageUrl: "https://images.unsplash.com/photo-1562967914-608f82629710?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example1",
    difficulty: "media",
    cookingTimeMinutes: 60,
    ingredients: [
      "harina", "manteca", "sal", "agua", "carne_molida", "cebolla", 
      "huevo_duro", "aceitunas", "comino", "pimentón", "ají_molido"
    ],
    tags: ["argentino", "empanadas", "carne", "casero", "tradicional"]
  },
  {
    title: "Tacos de Pollo al Pastor",
    description: "Auténticos tacos mexicanos con pollo marinado, piña y salsa verde casera.",
    creatorName: "Carlos Mendoza",
    creatorInstagram: "@tacosmendoza",
    creatorTiktok: "@carlostacoslover",
    imageUrl: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example2",
    difficulty: "facil",
    cookingTimeMinutes: 30,
    ingredients: [
      "pollo", "tortillas_maiz", "piña", "cebolla_morada", "cilantro",
      "limón", "salsa_verde", "chile_chipotle", "achiote", "ajo"
    ],
    tags: ["mexicano", "tacos", "pollo", "rapido", "picante"]
  },
  {
    title: "Pasta Carbonara Clásica",
    description: "La auténtica carbonara italiana con huevos, queso pecorino y panceta.",
    creatorName: "Giuseppe Romano",
    creatorInstagram: "@giuseppecucina",
    creatorTiktok: "@giuseppeitaliano",
    imageUrl: "https://images.unsplash.com/photo-1621996346565-e3dbc353d2e5?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example3",
    difficulty: "media",
    cookingTimeMinutes: 20,
    ingredients: [
      "spaghetti", "huevos", "queso_pecorino", "panceta", "pimienta_negra",
      "sal", "aceite_oliva"
    ],
    tags: ["italiano", "pasta", "cremoso", "tradicional", "rapido"]
  },
  {
    title: "Ceviche Peruano",
    description: "Fresco ceviche de pescado con leche de tigre y camote dulce.",
    creatorName: "Ana Vargas",
    creatorInstagram: "@anaceviche",
    creatorTiktok: "@anavargas_chef",
    imageUrl: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example4",
    difficulty: "media",
    cookingTimeMinutes: 25,
    ingredients: [
      "pescado_blanco", "limón", "cebolla_morada", "ají_amarillo", "camote",
      "choclo", "cilantro", "sal", "pimienta", "lechuga"
    ],
    tags: ["peruano", "ceviche", "pescado", "fresco", "saludable"]
  },
  {
    title: "Ramen Casero",
    description: "Delicioso ramen japonés con caldo rico, huevo marinado y cerdo chashu.",
    creatorName: "Hiroshi Tanaka",
    creatorInstagram: "@hiromencook",
    creatorTiktok: "@hiroshi_ramen",
    imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example5",
    difficulty: "avanzada",
    cookingTimeMinutes: 120,
    ingredients: [
      "fideos_ramen", "cerdo", "huevos", "caldo_pollo", "miso", "cebollín",
      "nori", "bambú", "ajo", "jengibre", "salsa_soja"
    ],
    tags: ["japonés", "ramen", "caldo", "cerdo", "comfort_food"]
  },
  {
    title: "Ensalada Mediterránea",
    description: "Fresca ensalada griega con tomates, queso feta, aceitunas y aceite de oliva.",
    creatorName: "Elena Papadopoulos",
    creatorInstagram: "@elenasalads",
    creatorTiktok: "@elena_mediterranean",
    imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example6",
    difficulty: "muy_facil",
    cookingTimeMinutes: 10,
    ingredients: [
      "tomate", "pepino", "cebolla_morada", "queso_feta", "aceitunas_negras",
      "aceite_oliva", "orégano", "sal", "vinagre", "lechuga"
    ],
    tags: ["mediterraneo", "ensalada", "vegetariano", "fresco", "saludable"]
  },
  {
    title: "Pollo al Curry Tailandés",
    description: "Aromático curry verde tailandés con pollo, leche de coco y verduras frescas.",
    creatorName: "Siriporn Wiset",
    creatorInstagram: "@siricurry",
    creatorTiktok: "@siri_thaifood",
    imageUrl: "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example7",
    difficulty: "media",
    cookingTimeMinutes: 35,
    ingredients: [
      "pollo", "leche_coco", "curry_verde", "berenjena_thai", "albahaca_thai",
      "chile_thai", "galanga", "lemongrass", "salsa_pescado", "azúcar_palma"
    ],
    tags: ["tailandés", "curry", "picante", "leche_coco", "especiado"]
  },
  {
    title: "Milanesas con Puré",
    description: "Clásicas milanesas argentinas doradas con cremoso puré de papas casero.",
    creatorName: "Roberto Fernández",
    creatorInstagram: "@robertococina",
    creatorTiktok: "@rober_milanesas",
    imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example8",
    difficulty: "facil",
    cookingTimeMinutes: 40,
    ingredients: [
      "carne_vacuna", "pan_rallado", "huevos", "papas", "leche", "manteca",
      "ajo", "perejil", "sal", "pimienta", "aceite"
    ],
    tags: ["argentino", "milanesas", "carne", "pure", "familiar"]
  },
  {
    title: "Sushi Rolls Californianos",
    description: "Deliciosos rolls de sushi con cangrejo, palta y pepino, perfectos para principiantes.",
    creatorName: "Kenji Nakamura",
    creatorInstagram: "@kenjisushi",
    creatorTiktok: "@kenji_sushimaster",
    imageUrl: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example9",
    difficulty: "media",
    cookingTimeMinutes: 45,
    ingredients: [
      "arroz_sushi", "nori", "cangrejo", "palta", "pepino", "mayonesa",
      "vinagre_arroz", "azúcar", "sal", "wasabi", "jengibre_encurtido"
    ],
    tags: ["japonés", "sushi", "cangrejo", "palta", "fresco"]
  },
  {
    title: "Brownie de Chocolate",
    description: "Irresistible brownie húmedo con chocolate negro y nueces, perfecto para compartir.",
    creatorName: "Valentina Torres",
    creatorInstagram: "@valereposteria",
    creatorTiktok: "@vale_brownies",
    imageUrl: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example10",
    difficulty: "facil",
    cookingTimeMinutes: 50,
    ingredients: [
      "chocolate_negro", "manteca", "azúcar", "huevos", "harina", "cocoa",
      "nueces", "vainilla", "sal"
    ],
    tags: ["postre", "chocolate", "brownie", "dulce", "horneado"]
  },
  {
    title: "Gazpacho Andaluz",
    description: "Refrescante sopa fría española con tomates maduros, perfecta para el verano.",
    creatorName: "Carmen Jiménez",
    creatorInstagram: "@carmencocina",
    creatorTiktok: "@carmen_andaluza",
    imageUrl: "https://images.unsplash.com/photo-1553909489-ec2175ef3043?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example11",
    difficulty: "muy_facil",
    cookingTimeMinutes: 15,
    ingredients: [
      "tomate", "pepino", "pimiento_rojo", "cebolla", "ajo", "pan",
      "aceite_oliva", "vinagre_jerez", "sal", "agua"
    ],
    tags: ["español", "gazpacho", "frío", "tomate", "refrescante"]
  },
  {
    title: "Pad Thai Clásico",
    description: "Auténtico pad thai tailandés con fideos de arroz, camarones y salsa de tamarindo.",
    creatorName: "Apinya Suksawad",
    creatorInstagram: "@apinyapadthai",
    creatorTiktok: "@apinya_thaifood",
    imageUrl: "https://images.unsplash.com/photo-1559314809-0f31657daf05?w=800&h=600&fit=crop",
    videoUrl: "https://www.youtube.com/watch?v=example12",
    difficulty: "media",
    cookingTimeMinutes: 25,
    ingredients: [
      "fideos_arroz", "camarones", "huevos", "poroto_soja", "cebollín",
      "maní", "tamarindo", "salsa_pescado", "azúcar", "chile_seco"
    ],
    tags: ["tailandés", "pad_thai", "fideos", "camarones", "agridulce"]
  }
];

export async function seedRecipes() {
  try {
    console.log('Seeding recipes...');
    
    for (const recipe of sampleRecipes) {
      await db.insert(recipes).values(recipe).onConflictDoNothing();
    }
    
    console.log(`Successfully seeded ${sampleRecipes.length} recipes`);
  } catch (error) {
    console.error('Error seeding recipes:', error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedRecipes()
    .then(() => {
      console.log('Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}