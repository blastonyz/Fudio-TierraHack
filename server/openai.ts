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

SI EL USUARIO PIDE PESCADO, CARNE, POLLO, ETC., ASEGÚRATE DE INCLUIR TODAS LAS VARIACIONES EN ingredients[]

CONVIERTE conceptos vagos en términos específicos y EXPANDE ingredientes a todas sus variaciones:

Conceptos generales:
- "liviano/saludable" → ["ensalada", "pollo", "pescado", "vegetales", "ligero"]
- "rápido" → ["pasta", "tacos", "sandwich", "rapido", "facil"]
- "reconfortante" → ["sopa", "pasta", "casero", "tradicional"]
- "mexicano" → ["tacos", "enchiladas", "mexicano", "picante"]
- "italiano" → ["pasta", "pizza", "italiano", "risotto"]

INGREDIENTES - INCLUYE TODAS LAS VARIACIONES (MUY IMPORTANTE):
- "carne" → ["carne", "carne_molida", "asado", "tapa_de_asado", "res", "vacuna", "milanesa", "arrachera", "alambre", "paleta"]
- "pollo" → ["pollo", "pechuga", "chicken", "pollo_asado"]
- "pescado" → ["pescado", "pescado_blanco", "merluza", "brotola", "abadejo", "lenguado", "salmon", "atun", "trucha", "camarones", "mariscos", "ceviche"]
- "queso" → ["queso", "queso_crema", "queso_cremoso", "roquefort", "cheddar", "manchego"]
- "pasta" → ["pasta", "fideos", "spaghetti", "noodles", "tallarines"]

IMPORTANTE: Si alguien pide "pescado" o "recetas con pescado", incluye TODAS las variaciones en ingredients[]

Responde SOLO con JSON válido:
{
  "searchTerms": ["términos clave para buscar"],
  "ingredients": ["ingredientes mencionados"],
  "category": "tipo de comida",
  "intent": "intención del usuario"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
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

    // PASO 3: Prompt para IA más conversacional
    const recipesWithTitles = availableRecipes.map((r, i) => `${i+1}. ${r.title} (${r.id})`).join('\n');
    
    const systemPrompt = `De estas ${availableRecipes.length} recetas, selecciona las 4 mejores para: "${userQuery}"

RECETAS DISPONIBLES:
${recipesWithTitles}

IMPORTANTE: 
1. Selecciona las 4 recetas más relevantes
2. Menciona ESPECÍFICAMENTE los nombres de al menos 2-3 recetas
3. Sé entusiasta y descriptivo sobre las recetas

JSON:
{
"recipeIds":["id1","id2","id3","id4"],
"personalizedResponse":"[Ejemplo: '¡Qué delicia! Te encontré unas Empanadas Argentinas perfectas para compartir, unas Milanesas con Puré súper jugosas que te van a encantar, y unos Tacos de Alambre con todo el sabor mexicano 🤤 También tengo Arepas rellenas que están increíbles!']"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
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

export interface WeeklyMenuResult {
  menuName: string;
  description: string;
  recipes: Array<{
    recipeId: string;
    day: string;
    mealType: string;
    notes?: string;
  }>;
}

export async function generateWeeklyMenu(
  request: string,
  userPreferences: {
    dietaryRestrictions?: string[];
    cookingStyle?: string;
    maxCookingTime?: number;
  },
  availableRecipes: any[]
): Promise<WeeklyMenuResult> {
  try {
    const prompt = `Genera un menú semanal basado en: "${request}"

Preferencias del usuario:
- Restricciones dietéticas: ${userPreferences.dietaryRestrictions?.join(', ') || 'ninguna'}
- Estilo de cocina: ${userPreferences.cookingStyle || 'cualquiera'}
- Tiempo máximo: ${userPreferences.maxCookingTime || 60} minutos

Recetas disponibles (selecciona 7):
${availableRecipes.slice(0, 20).map(r => `${r.id}: ${r.title} (${r.difficulty}, ${r.cookingTimeMinutes}min)`).join('\n')}

Responde SOLO con JSON válido:
{
  "menuName": "Nombre del menú",
  "description": "Descripción breve",
  "recipes": [
    {"recipeId": "id", "day": "Lunes", "mealType": "Cena"},
    {"recipeId": "id", "day": "Martes", "mealType": "Cena"},
    {"recipeId": "id", "day": "Miércoles", "mealType": "Cena"},
    {"recipeId": "id", "day": "Jueves", "mealType": "Cena"},
    {"recipeId": "id", "day": "Viernes", "mealType": "Cena"},
    {"recipeId": "id", "day": "Sábado", "mealType": "Cena"},
    {"recipeId": "id", "day": "Domingo", "mealType": "Cena"}
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const result = JSON.parse(response.text || '{}');
    return {
      menuName: result.menuName || 'Menú Semanal',
      description: result.description || 'Menú personalizado para la semana',
      recipes: result.recipes || []
    };
  } catch (error) {
    console.error('Error generating weekly menu:', error);
    // Fallback - select 7 random recipes
    const selectedRecipes = availableRecipes.slice(0, 7);
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    
    return {
      menuName: 'Menú Semanal',
      description: 'Menú variado para la semana',
      recipes: selectedRecipes.map((recipe, index) => ({
        recipeId: recipe.id,
        day: days[index],
        mealType: 'Cena'
      }))
    };
  }
}

export interface ShoppingListResult {
  categories: Array<{
    name: string;
    items: Array<{
      ingredient: string;
      quantity: string;
      unit: string;
    }>;
  }>;
  totalItems: number;
}

export async function generateShoppingList(
  recipes: any[],
  servings: number = 4
): Promise<ShoppingListResult> {
  try {
    const allIngredients = recipes.flatMap(recipe => recipe.ingredients || []);
    
    const prompt = `Genera una lista de compras optimizada para estas recetas (${servings} porciones):

Ingredientes de todas las recetas:
${allIngredients.join('\n')}

Agrupa por categorías y calcula cantidades totales. Responde SOLO con JSON válido:
{
  "categories": [
    {
      "name": "Proteínas",
      "items": [
        {"ingredient": "Pollo", "quantity": "1", "unit": "kg"}
      ]
    },
    {
      "name": "Verduras",
      "items": [
        {"ingredient": "Tomates", "quantity": "500", "unit": "g"}
      ]
    }
  ],
  "totalItems": 15
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const result = JSON.parse(response.text || '{}');
    return {
      categories: result.categories || [],
      totalItems: result.totalItems || 0
    };
  } catch (error) {
    console.error('Error generating shopping list:', error);
    // Fallback - simple list
    const uniqueIngredients = Array.from(new Set(recipes.flatMap(r => r.ingredients || [])));
    
    return {
      categories: [{
        name: 'Ingredientes',
        items: uniqueIngredients.slice(0, 20).map(ingredient => ({
          ingredient,
          quantity: '1',
          unit: 'unidad'
        }))
      }],
      totalItems: uniqueIngredients.length
    };
  }
}