import { GoogleGenAI } from "@google/genai";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface RecipeSearchRequest {
  query?: string;
  ingredients?: string[];
  userPreferences?: {
    dietaryRestrictions?: string[];
    cookingStyle?: string;
    maxCookingTime?: number;
    prefersFewUtensils?: boolean;
  };
}

export interface RecipeMatchingResult {
  briefResponse: string;
  recipeIds: string[];
  reasoning: string;
}

const friendlyResponses = [
  "¡Perfecto! Encontré estas recetas deliciosas para ti 🍽️✨",
  "¡Genial! Tengo algunas opciones increíbles que te van a encantar 👨‍🍳💫",
  "¡Excelente elección! Aquí tienes las mejores recetas para esos ingredientes 🌟🥘",
  "¡Fantástico! Preparé una selección especial de recetas para ti 🎯🍳",
  "¡Perfecto timing! Estas recetas van a quedarte de lujo 🔥👌",
  "¡Qué buena idea! Tengo justo lo que necesitas para cocinar algo épico 🚀🍽️",
  "¡Me encanta! Seleccioné estas recetas que van perfectas con lo que tienes 💯✨",
  "¡Buenísima elección! Te traje las mejores opciones para cocinar hoy 🌟👨‍🍳",
  "¡Increíble! Encontré estas joyas culinarias para ti 💎🍳",
  "¡Súper! Tengo la combinación perfecta de sabores para ti 🎨🥘"
];

export async function generateRecipeMatching(
  request: RecipeSearchRequest,
  availableRecipes: any[]
): Promise<RecipeMatchingResult> {
  try {
    const userQuery = request.query || '';
    const ingredients = request.ingredients?.join(', ') || '';
    
    const systemPrompt = `Eres Fudio, un asistente especializado SOLO en recetas y comida. 

REGLAS IMPORTANTES:
1. SOLO puedes hablar sobre comida, recetas, ingredientes y cocina
2. Si te preguntan algo que NO es sobre comida, responde EXACTAMENTE: "Solo ayudo con recetas 🍽️ ¿Qué cocinarás hoy?"
3. Genera una respuesta de MÁXIMO 40 CARACTERES INCLUYENDO EMOJIS. MUY IMPORTANTE: NO MÁS DE 40 CARACTERES TOTAL
4. USA EMOJIS relacionados con la comida
5. Prioriza que el usuario vea las tarjetas de recetas, no texto largo
6. Selecciona y rankea las mejores recetas disponibles

Consulta del usuario: "${userQuery}"
Ingredientes detectados: ${ingredients || 'Ninguno'}
Preferencias: ${JSON.stringify(request.userPreferences || {})}

Recetas disponibles: ${JSON.stringify(availableRecipes.map(r => ({
  id: r.id,
  title: r.title,
  description: r.description,
  ingredients: r.ingredients,
  cookingTimeMinutes: r.cookingTimeMinutes,
  difficulty: r.difficulty,
  tags: r.tags
})))}

Responde con JSON:
{
  "recipeIds": ["id1", "id2", "id3", "id4", "id5"],
  "personalizedResponse": "MÁXIMO 40 CARACTERES TOTAL. Ejemplos: '¡Genial! 🍝 Pastas' o '¡Perfecto! 🍕 Pizzas' o '¡Sí! 🌮 Tacos'",
  "reasoning": "Por qué estas recetas fueron seleccionadas"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: [{ role: "user", parts: [{ text: "Genera la respuesta según las instrucciones del sistema." }] }],
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      
      // Generar respuesta corta basada en la consulta del usuario en lugar de usar la respuesta de IA
      let shortResponse = "¡Genial! 🍽️ Recetas";
      
      if (request.query) {
        const query = request.query.toLowerCase();
        if (query.includes('pasta') || query.includes('espagueti') || query.includes('macarrones')) {
          shortResponse = "¡Genial! 🍝 Pastas";
        } else if (query.includes('pizza')) {
          shortResponse = "¡Perfecto! 🍕 Pizzas";
        } else if (query.includes('pollo')) {
          shortResponse = "¡Genial! 🐔 Pollo";
        } else if (query.includes('carne')) {
          shortResponse = "¡Genial! 🥩 Carne";
        } else if (query.includes('pescado') || query.includes('salmón')) {
          shortResponse = "¡Perfecto! 🐟 Pescado";
        } else if (query.includes('postre') || query.includes('dulce')) {
          shortResponse = "¡Increíble! 🍰 Postres";
        } else if (query.includes('ensalada')) {
          shortResponse = "¡Genial! 🥗 Ensaladas";
        } else if (query.includes('taco')) {
          shortResponse = "¡Perfecto! 🌮 Tacos";
        } else if (query.includes('sushi')) {
          shortResponse = "¡Genial! 🍣 Sushi";
        } else if (query.includes('hamburguesa')) {
          shortResponse = "¡Genial! 🍔 Hamburguesas";
        } else if (query.includes('arroz')) {
          shortResponse = "¡Perfecto! 🍚 Arroz";
        } else if (query.includes('sopas') || query.includes('sopa')) {
          shortResponse = "¡Genial! 🍲 Sopas";
        } else {
          shortResponse = "¡Genial! 🍽️ Recetas";
        }
      }
      
      return {
        briefResponse: shortResponse,
        recipeIds: result.recipeIds || [],
        reasoning: result.reasoning || "Recetas seleccionadas basadas en criterios disponibles",
      };
    }

    throw new Error("No response from Gemini");
  } catch (error) {
    console.error("Failed to generate recipe matching:", error);
    
    // Generar respuesta de fallback ultra corta (máximo 40 caracteres)
    let fallbackResponse = "¡Genial! 🍽️ Recetas";
    
    if (request.query) {
      const query = request.query.toLowerCase();
      if (query.includes('pasta') || query.includes('espagueti') || query.includes('macarrones')) {
        fallbackResponse = "¡Genial! 🍝 Pastas";
      } else if (query.includes('pizza')) {
        fallbackResponse = "¡Perfecto! 🍕 Pizzas";
      } else if (query.includes('pollo')) {
        fallbackResponse = "¡Genial! 🐔 Pollo";
      } else if (query.includes('carne')) {
        fallbackResponse = "¡Genial! 🥩 Carne";
      } else if (query.includes('pescado') || query.includes('salmón')) {
        fallbackResponse = "¡Perfecto! 🐟 Pescado";
      } else if (query.includes('postre') || query.includes('dulce')) {
        fallbackResponse = "¡Increíble! 🍰 Postres";
      } else if (query.includes('ensalada')) {
        fallbackResponse = "¡Genial! 🥗 Ensaladas";
      } else if (query.includes('taco')) {
        fallbackResponse = "¡Perfecto! 🌮 Tacos";
      } else if (query.includes('sushi')) {
        fallbackResponse = "¡Genial! 🍣 Sushi";
      } else {
        fallbackResponse = "¡Genial! 🍽️ Recetas";
      }
    }
    
    // Limitar respuesta fallback a 40 caracteres
    if (fallbackResponse.length > 40) {
      fallbackResponse = fallbackResponse.substring(0, 37) + "...";
    }
    
    return {
      briefResponse: fallbackResponse,
      recipeIds: availableRecipes.slice(0, 5).map(r => r.id),
      reasoning: "Selección por defecto de recetas disponibles",
    };
  }
}

export async function generateShoppingList(recipes: any[], servings: number = 4): Promise<{
  ingredients: { name: string; quantity: string; category: string; checked: boolean }[];
  totalItems: number;
  estimatedCost: string;
}> {
  try {
    const recipeData = recipes.map(recipe => ({
      title: recipe.title,
      ingredients: recipe.ingredients,
    }));

    const prompt = `Eres un experto en cocina y organización de listas de compras. Genera una lista de compras optimizada basada en las siguientes recetas para ${servings} personas.

Recetas:
${recipeData.map(recipe => `- ${recipe.title}: ${recipe.ingredients.join(', ')}`).join('\n')}

Reglas importantes:
1. Combina ingredientes similares (ej: si 2 recetas usan cebolla, calcula la cantidad total)
2. Especifica cantidades realistas en gramos, unidades, litros, etc.
3. Organiza por categorías de supermercado para facilitar las compras
4. Incluye estimación de costo total en USD (aproximado)
5. Usa cantidades prácticas (no 0.3 huevos, sino 1 docena)

Responde en JSON con este formato exacto:
{
  "ingredients": [
    {"name": "nombre del ingrediente", "quantity": "cantidad con unidad", "category": "categoría", "checked": false}
  ],
  "totalItems": número_total_de_items,
  "estimatedCost": "precio estimado en USD"
}

Categorías válidas: "Carnes y Pescados", "Verduras y Frutas", "Lácteos", "Panadería", "Despensa", "Condimentos"`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
      contents: prompt,
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      return {
        ingredients: result.ingredients || [],
        totalItems: result.totalItems || 0,
        estimatedCost: result.estimatedCost || "No disponible",
      };
    }

    throw new Error("No response from Gemini");
  } catch (error) {
    console.error("Error generating shopping list:", error);
    throw new Error(`Failed to generate shopping list: ${error}`);
  }
}

export async function generateWeeklyMenu(
  userRequest: string,
  userPreferences: any,
  availableRecipes: any[]
): Promise<{
  menuName: string;
  description: string;
  recipes: { day: string; recipeId: string; mealType: string }[];
}> {
  try {
    const systemPrompt = `Eres Fudio, un AI especializado en crear menús semanales balanceados y deliciosos.
Crea un menú de 7 días basado en la solicitud del usuario y las recetas disponibles.

Solicitud del usuario: ${userRequest}
Preferencias del usuario: ${JSON.stringify(userPreferences)}
Recetas disponibles: ${JSON.stringify(availableRecipes.map(r => ({
  id: r.id,
  title: r.title,
  cookingTimeMinutes: r.cookingTimeMinutes,
  difficulty: r.difficulty,
  tags: r.tags
})))}

Crea un menú semanal balanceado que tenga variedad de sabores, dificultades y tiempos de cocción.
Considera las preferencias dietéticas del usuario.

Responde con JSON en este formato exacto:
{
  "menuName": "Mi semana del ${new Date().toISOString().split('T')[0]}",
  "description": "Descripción breve del tema del menú",
  "recipes": [
    {"day": "Lunes", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Martes", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Miércoles", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Jueves", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Viernes", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Sábado", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Domingo", "recipeId": "recipe-id", "mealType": "cena"}
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: [{ role: "user", parts: [{ text: "Genera la respuesta según las instrucciones del sistema." }] }],
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      return {
        menuName: result.menuName || `Mi semana ${new Date().toISOString().split('T')[0]}`,
        description: result.description || "Menú semanal personalizado",
        recipes: result.recipes || [],
      };
    }

    throw new Error("No response from Gemini");
  } catch (error) {
    console.error("Failed to generate weekly menu:", error);
    throw new Error("Failed to generate weekly menu");
  }
}