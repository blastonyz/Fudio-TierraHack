import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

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

export async function generateRecipeMatching(
  request: RecipeSearchRequest,
  availableRecipes: any[]
): Promise<RecipeMatchingResult> {
  try {
    const systemPrompt = `You are Fudio, an AI recipe assistant. Your job is to:
1. Generate a brief, friendly response (max 2 lines) with emojis
2. Select and rank the best recipes from the available options
3. Consider user preferences, ingredients, and query context

User request: ${request.query || 'Search based on ingredients'}
Available ingredients: ${request.ingredients?.join(', ') || 'None specified'}
User preferences: ${JSON.stringify(request.userPreferences || {})}

Available recipes: ${JSON.stringify(availableRecipes.map(r => ({
  id: r.id,
  title: r.title,
  description: r.description,
  ingredients: r.ingredients,
  cookingTimeMinutes: r.cookingTimeMinutes,
  difficulty: r.difficulty,
  tags: r.tags
})))}

Respond with JSON:
{
  "briefResponse": "Friendly 2-line response with emojis",
  "recipeIds": ["id1", "id2", "id3", "id4", "id5"],
  "reasoning": "Why these recipes were selected"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      briefResponse: result.briefResponse || "¡Encontré algunas recetas perfectas para ti! ✨",
      recipeIds: result.recipeIds || [],
      reasoning: result.reasoning || "Recipes selected based on available criteria",
    };
  } catch (error) {
    console.error("Failed to generate recipe matching:", error);
    return {
      briefResponse: "¡Aquí tienes algunas recetas deliciosas! 🍽️✨",
      recipeIds: availableRecipes.slice(0, 5).map(r => r.id),
      reasoning: "Default fallback selection",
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

    const prompt = `Eres un experto en cocina. Genera una lista de compras optimizada basada en las siguientes recetas para ${servings} personas.

Recetas:
${recipeData.map(recipe => `- ${recipe.title}: ${recipe.ingredients.join(', ')}`).join('\n')}

Reglas:
1. Combina ingredientes similares (ej: si 2 recetas usan cebolla, calcula la cantidad total)
2. Especifica cantidades realistas en gramos, unidades, etc.
3. Organiza por categorías de supermercado
4. Incluye estimación de costo total en USD

Responde en JSON con este formato:
{
  "ingredients": [
    {"name": "nombre", "quantity": "cantidad con unidad", "category": "categoría", "checked": false}
  ],
  "totalItems": número,
  "estimatedCost": "precio estimado"
}

Categorías válidas: "Carnes y Pescados", "Verduras y Frutas", "Lácteos", "Panadería", "Despensa", "Condimentos"`;

    const response = await openai.chat.completions.create({
      model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      ingredients: result.ingredients || [],
      totalItems: result.totalItems || 0,
      estimatedCost: result.estimatedCost || "No disponible",
    };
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
    const systemPrompt = `You are Fudio, an AI that creates weekly meal plans.
Create a 7-day menu based on the user's request and available recipes.

User request: ${userRequest}
User preferences: ${JSON.stringify(userPreferences)}
Available recipes: ${JSON.stringify(availableRecipes.map(r => ({
  id: r.id,
  title: r.title,
  cookingTimeMinutes: r.cookingTimeMinutes,
  difficulty: r.difficulty,
  tags: r.tags
})))}

Create a balanced weekly menu. Respond with JSON:
{
  "menuName": "Mi semana 2025-01-27",
  "description": "Brief description of the menu theme",
  "recipes": [
    {"day": "Lunes", "recipeId": "recipe-id", "mealType": "cena"},
    {"day": "Martes", "recipeId": "recipe-id", "mealType": "cena"},
    ...
  ]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      menuName: result.menuName || `Mi semana ${new Date().toISOString().split('T')[0]}`,
      description: result.description || "Menú semanal personalizado",
      recipes: result.recipes || [],
    };
  } catch (error) {
    console.error("Failed to generate weekly menu:", error);
    throw new Error("Failed to generate weekly menu");
  }
}
