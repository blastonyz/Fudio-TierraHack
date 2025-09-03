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

    // PASO 3: Prompt ultra-simple para IA
    const systemPrompt = `De estas ${availableRecipes.length} recetas, selecciona exactamente 4 para: "${userQuery}"

${availableRecipes.map((r, i) => `${i+1}. ${r.id}`).join('\n')}

JSON:
{
"recipeIds":["${availableRecipes[0]?.id || ''}","${availableRecipes[1]?.id || ''}","${availableRecipes[2]?.id || ''}","${availableRecipes[3]?.id || ''}"],
"personalizedResponse":"¡Perfecto! Te tengo opciones deliciosas 😋 ¿Prefieres algo fresco o calentito?"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 100,
        temperature: 0.1, // Máxima confiabilidad
      },
      contents: systemPrompt,
    });

    const result = JSON.parse(response.text || '{}');
    console.log('AI selected recipes:', result.recipeIds?.length || 0); // DEBUG
    
    // PASO 4: Validar y devolver resultado
    const selectedIds = result.recipeIds || [];
    const validIds = selectedIds.filter((id: string) => availableRecipes.some(r => r.id === id));
    
    if (validIds.length === 0) {
      // Si IA falla, tomar los primeros 4 candidatos
      console.log('AI failed, using fallback');
      return {
        briefResponse: "¡Perfecto! Te tengo opciones deliciosas 😋 ¿Prefieres algo fresco o calentito?",
        recipeIds: availableRecipes.slice(0, 4).map(r => r.id),
        reasoning: "Selección automática"
      };
    }
    
    return {
      briefResponse: result.personalizedResponse || "¡Perfecto! Te tengo opciones deliciosas 😋 ¿Prefieres algo fresco o calentito?",
      recipeIds: validIds.slice(0, 4), // Asegurar exactamente 4
      reasoning: result.reasoning || "Seleccionadas por relevancia"
    };
  } catch (error) {
    console.error("Error in AI recipe matching:", error);
    // FALLBACK ROBUSTO: Tomar los primeros 4 candidatos disponibles
    return {
      briefResponse: "¡Perfecto! Te tengo opciones deliciosas 😋 ¿Prefieres algo fresco o calentito?",
      recipeIds: availableRecipes.slice(0, 4).map(r => r.id),
      reasoning: "Selección automática"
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