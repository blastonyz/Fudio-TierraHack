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

// Nueva función para interpretar consultas del usuario usando Gemini
export async function interpretUserQuery(userQuery: string): Promise<{
  searchTerms: string[];
  ingredients: string[];
  category: string;
  intent: string;
}> {
  try {
    const prompt = `Interpreta la consulta "${userQuery}" y extrae información para búsqueda de recetas.

CONVIERTE conceptos vagos en términos específicos:
- "liviano/saludable" → ["ensalada", "pollo", "pescado", "vegetales", "ligero"]
- "rápido" → ["pasta", "tacos", "sandwich", "rapido", "facil"]
- "reconfortante" → ["sopa", "pasta", "casero", "tradicional"]
- "mexicano" → ["tacos", "enchiladas", "mexicano", "picante"]
- "italiano" → ["pasta", "pizza", "italiano", "risotto"]

Responde SOLO con JSON válido:
{
  "searchTerms": ["términos clave para buscar"],
  "ingredients": ["ingredientes mencionados"],
  "category": "tipo de comida",
  "intent": "intención del usuario"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const result = JSON.parse(response.text || '{}');
    return {
      searchTerms: result.searchTerms || [],
      ingredients: result.ingredients || [],
      category: result.category || '',
      intent: result.intent || ''
    };
  } catch (error) {
    console.error('Error interpreting user query:', error);
    // Fallback simple
    return {
      searchTerms: userQuery.toLowerCase().split(' '),
      ingredients: [],
      category: '',
      intent: ''
    };
  }
}

// OPTIMIZADO: AI para ranking final de recetas
export async function generateRecipeMatching(
  searchRequest: RecipeSearchRequest,
  availableRecipes: any[]
): Promise<RecipeMatchingResult> {
  try {
    const { query: userQuery, ingredients, userPreferences } = searchRequest;

    const systemPrompt = `Eres un chef experto que selecciona recetas. CONVÉRSATE de forma natural y única cada vez.

CONTEXTO:
Query: "${userQuery}"
Ingredientes: ${ingredients || 'ninguno'}

Recetas disponibles (USA EXACTAMENTE ESTOS IDs):
${availableRecipes.map(r => `ID: ${r.id} | ${r.title} | ${r.description || ''} | ${r.difficulty} | ${r.time}min`).join('\n')}

INSTRUCCIONES:
1. CONVERSA de forma natural (no siempre "Perfecto")
2. USA EXACTAMENTE los IDs de arriba (formato UUID)
3. Selecciona 4 recetas relevantes
4. Respuesta conversacional LARGA con preguntas (150-200 chars)

Ejemplos de respuestas buenas:
- "¡Perfecto! Te tengo opciones deliciosas con pollo que no te van a caer pesado 😋 ¿Prefieres algo más fresco como una ensalada, o algo calentito? ¿Qué tal los sabores asiáticos?"
- "¡Qué buena elección! Estas recetas están increíbles 😍 ¿Te gusta cocinar rápido o prefieres tomarte tu tiempo? ¿Hay sabores que no te gusten?"
- "¡Excelente! Aquí tienes recetas que te van a fascinar 🍳 ¿Eres aventurero con los sabores o prefieres algo más tradicional? ¿Cuánto tiempo tienes para cocinar?"

JSON:
{
  "recipeIds": ["4 UUIDs exactos"],
  "personalizedResponse": "Respuesta conversacional larga con preguntas",
  "reasoning": "por qué estas recetas"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 200, // OPTIMIZADO: Menos tokens = más rápido
        temperature: 0.8, // Más creatividad en respuestas
      },
      contents: systemPrompt,
    });

    const result = JSON.parse(response.text || '{}');
    
    return {
      briefResponse: result.personalizedResponse || "¡Encontré algo genial! 🍽️",
      recipeIds: result.recipeIds || [],
      reasoning: result.reasoning || "Selección basada en preferencias"
    };
  } catch (error) {
    console.error("Error in AI recipe matching:", error);
    return {
      briefResponse: "¡Encontré recetas perfectas! 🍽️✨",
      recipeIds: availableRecipes.slice(0, 5).map(r => r.id),
      reasoning: "Selección automática de las mejores opciones"
    };
  }
}

export async function detectIngredientsFromImages(imageBuffers: Buffer[]): Promise<string[]> {
  try {
    if (!imageBuffers || imageBuffers.length === 0) {
      return [];
    }

    const imageBuffer = imageBuffers[0];
    
    const contents = [
      {
        inlineData: {
          data: imageBuffer.toString("base64"),
          mimeType: "image/jpeg",
        },
      },
      `Identifica SOLO los ingredientes visibles en esta imagen. 
Lista únicamente ingredientes de cocina reales, separados por comas.
NO describas la imagen, SOLO los ingredientes.
Ejemplo: "tomate, cebolla, ajo, pollo"`,
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: contents,
    });

    const rawText = response.text || "";
    const ingredients = rawText
      .split(/[,\n]/)
      .map(ing => ing.trim().toLowerCase())
      .filter(ing => ing.length > 2);

    return ingredients.slice(0, 10);
  } catch (error) {
    console.error("Error detecting ingredients from image:", error);
    return [];
  }
}

export async function normalizeIngredientSynonyms(ingredients: string[]): Promise<string[]> {
  if (!ingredients || ingredients.length === 0) return [];
  
  const synonymMap: Record<string, string> = {
    'jitomate': 'tomate',
    'elote': 'maíz',
    'aguacate': 'palta',
    'frijoles': 'porotos',
    'chiles': 'ajíes',
    'cilantro': 'culantro',
  };

  return ingredients.map(ing => synonymMap[ing.toLowerCase()] || ing);
}