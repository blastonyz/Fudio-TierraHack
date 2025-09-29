import { GoogleGenAI } from "@google/genai";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Helper functions for robust Gemini response handling
function extractTextFromResponse(response: any): string {
  try {
    // Try different ways to extract text from Gemini response
    if (typeof response?.text === 'function') {
      return response.text();
    }
    if (typeof response?.text === 'string') {
      return response.text;
    }
    if (response?.candidates?.[0]?.content?.parts?.[0]?.text) {
      return response.candidates[0].content.parts[0].text;
    }
    if (response?.candidates?.[0]?.content?.parts) {
      return response.candidates[0].content.parts.map((p: any) => p.text).join('');
    }
    return String(response || '').trim();
  } catch (error) {
    console.warn('Error extracting text from Gemini response:', error);
    return '';
  }
}

function parseJsonSafely(jsonString: string): any {
  try {
    // Remove code fences if present
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, '').trim();
    
    // Find first JSON object using balanced brace scanning
    let openBraces = 0;
    let startIndex = -1;
    for (let i = 0; i < cleanJson.length; i++) {
      if (cleanJson[i] === '{') {
        if (startIndex === -1) startIndex = i;
        openBraces++;
      } else if (cleanJson[i] === '}') {
        openBraces--;
        if (openBraces === 0 && startIndex !== -1) {
          const jsonObj = cleanJson.substring(startIndex, i + 1);
          return JSON.parse(jsonObj);
        }
      }
    }
    
    // Fallback to direct parsing
    return JSON.parse(cleanJson);
  } catch (error) {
    console.warn('JSON parsing failed:', {
      error: error instanceof Error ? error.message : String(error),
      preview: jsonString.substring(0, 200)
    });
    return null;
  }
}

function validateInterpretQueryResult(result: any): boolean {
  return (
    result &&
    Array.isArray(result.searchTerms) &&
    Array.isArray(result.ingredients) &&
    typeof result.category === 'string' &&
    typeof result.intent === 'string' &&
    ['buscar_recetas', 'necesita_aclaracion', 'fuera_de_tema'].includes(result.intent)
  );
}

function deriveSearchTermsFromQuery(userQuery: string): { searchTerms: string[], ingredients: string[], category: string, intent: string } {
  const query = userQuery.toLowerCase().trim();
  
  // Keywords mapping
  const ingredientKeywords = {
    'carne': ['carne', 'res', 'asado', 'milanesa', 'bistec'],
    'pollo': ['pollo', 'pechuga', 'muslo', 'alitas'],
    'pescado': ['pescado', 'merluza', 'salmon', 'atun', 'trucha', 'mariscos'],
    'pasta': ['pasta', 'fideos', 'spaghetti', 'tallarines'],
    'dulce': ['postre', 'dulce', 'chocolate', 'torta', 'galletas']
  };
  
  const categoryKeywords = {
    'facil': ['facil', 'simple', 'rapido', 'sencillo'],
    'cena': ['cena', 'noche', 'cenar'],
    'almuerzo': ['almuerzo', 'almorzar', 'mediodia'],
    'desayuno': ['desayuno', 'mañana']
  };
  
  // Detect greetings and off-topic
  const greetings = ['hola', 'hey', 'buenas', 'como estas'];
  const offTopic = ['horoscopo', 'clima', 'tiempo', 'futbol', 'politica', 'pelicula'];
  
  if (greetings.some(g => query.includes(g)) && !query.includes('comer') && !query.includes('cocinar')) {
    return { searchTerms: [], ingredients: [], category: '', intent: 'necesita_aclaracion' };
  }
  
  if (offTopic.some(t => query.includes(t))) {
    return { searchTerms: [], ingredients: [], category: '', intent: 'fuera_de_tema' };
  }
  
  // Extract ingredients
  const detectedIngredients: string[] = [];
  for (const [base, variations] of Object.entries(ingredientKeywords)) {
    if (variations.some(v => query.includes(v))) {
      detectedIngredients.push(...variations);
    }
  }
  
  // Extract category
  let category = 'general';
  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(k => query.includes(k))) {
      category = cat;
      break;
    }
  }
  
  // Generate search terms
  let searchTerms: string[] = [];
  
  // Specific patterns
  if (['que tenes', 'que hay', 'que tienes', 'que opciones'].some(p => query.includes(p))) {
    searchTerms = ['popular', 'favorito', 'recomendado', 'tradicional', 'casero'];
  } else if (['otras opciones', 'algo mas', 'otra cosa'].some(p => query.includes(p))) {
    searchTerms = ['variado', 'diferente', 'alternativo', 'especial'];
  } else if (['algo rico', 'algo delicioso', 'tengo hambre'].some(p => query.includes(p))) {
    searchTerms = ['rico', 'delicioso', 'sabroso', 'popular', 'favorito'];
  } else if (['no me gusta', 'mmm no'].some(p => query.includes(p))) {
    searchTerms = ['alternativo', 'diferente', 'otro', 'nuevo'];
  } else if (categoryKeywords.facil.some(k => query.includes(k))) {
    searchTerms = ['facil', 'rapido', 'simple', 'sencillo'];
  } else if (detectedIngredients.length > 0) {
    searchTerms = detectedIngredients.slice(0, 3); // Use main ingredients as search terms
  } else {
    // Default broad search
    searchTerms = ['popular', 'favorito', 'tradicional'];
  }
  
  return {
    searchTerms,
    ingredients: detectedIngredients,
    category,
    intent: 'buscar_recetas'
  };
}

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
  // Check if API key is available
  if (!process.env.GEMINI_API_KEY) {
    console.warn('GEMINI_API_KEY not available, using deterministic fallback');
    return deriveSearchTermsFromQuery(userQuery);
  }

  try {
    const prompt = `Eres un chef asistente interpretando mensajes conversacionales. 
El usuario dice: "${userQuery}"

ANALIZA EL CONTEXTO Y CLASIFICA:

MENSAJES FUERA DE TEMA (fuera_de_tema - temas no relacionados con cocina):
- Horóscopo/astrología: "horóscopo", "signo zodiacal", "predicciones"
- Clima/tiempo: "qué tiempo hace", "va a llover", "temperatura"
- Deportes: "partido", "fútbol", "quién ganó"
- Política: "presidente", "elecciones", "gobierno" 
- Tecnología: "wifi", "computadora", "celular"
- Salud: "dolor", "medicina", "síntomas"
- Trabajo/estudios: "trabajo", "universidad", "examen"
- Entretenimiento: "película", "música", "serie"
- Cualquier tema completamente ajeno a cocina y alimentación

CONSULTAS NO CULINARIAS (necesita_aclaracion - SOLO para saludos sin contexto):
- "hola", "hey", "buenas", "cómo estás" → saludos generales SIN mención de comida
- "ayuda", "help" → SOLO si preguntan sobre la app, NO si buscan ayuda para cocinar
- "gracias", "ok", "vale", "perfecto" → respuestas de confirmación SIN nueva pregunta culinaria
- "no sé", "no tengo idea", "me da igual" → indecisión SOLO si no hay contexto previo de comida

CONSULTAS CULINARIAS DIRECTAS (buscar_recetas - SIEMPRE dar recetas):
- "que tenes?", "qué hay?", "qué tienes?", "qué opciones hay?" → búsqueda general amplia de todo el catálogo
- "otras opciones?", "más opciones", "algo más?", "otra cosa" → búsqueda de alternativas variadas
- "algo rico", "qué puedo comer", "tengo hambre", "quiero comer algo delicioso" → búsqueda general amplia
- "algo con carne", "quiero carne", "tengo ganas de carne" → buscar TODAS las recetas con carne
- "algo del mar", "pescado", "mariscos" → buscar TODAS las recetas de mar
- "algo rápido", "no tengo tiempo", "algo fácil" → recetas fáciles y rápidas
- "para compartir", "para varios", "para la familia" → recetas abundantes
- "algo dulce", "un postre", "algo para el desayuno" → según momento específico
- "mmm", "mm", "hmm" CON contexto de comida → continuar búsqueda
- "no" o "no me gusta" → buscar alternativas diferentes
- Ingredientes específicos: "pollo", "pasta", "huevos" → expandir y buscar

EXPANDE INGREDIENTES A TODAS SUS VARIACIONES:
- CARNE: ["carne", "res", "asado", "tapa_de_asado", "tapa_asado", "milanesa", "milanesas", "molida", "vacuno", "bistec", "alambre", "osobuco", "carbonada"]
- PESCADO/MAR: ["pescado", "merluza", "salmon", "atun", "trucha", "lenguado", "mariscos", "camarones", "langostinos", "mar"]  
- POLLO: ["pollo", "pechuga", "muslo", "alitas", "wings"]
- DULCE: ["postre", "dulce", "chocolate", "galletas", "torta", "helado"]

CATEGORÍAS DISPONIBLES (usa cuando aplique):
- base: carne, verduras, frutas, harina, maiz, etc.
- momento: desayuno, almuerzo, cena, merienda, snack
- dificultad: muy_facil, facil  
- tiempo: rapido, menos_de_10_minutos, instantaneo
- ocasion: fiesta, reunion_familiar, celebracion, diaria
- cocina: argentina, italiana, francesa, casera, tradicional

REGLAS PARA CONSULTAS VAGAS/GENERALES:
- "que tenes?", "qué hay?", "qué tienes?" → searchTerms: ["popular", "favorito", "recomendado", "tradicional", "casero"], category: "general"
- "otras opciones?", "algo más?" → searchTerms: ["variado", "diferente", "alternativo", "especial"], category: "general"
- "algo rico", "algo delicioso" → searchTerms: ["rico", "delicioso", "sabroso", "popular", "favorito"], category: "general"
- "mmm no", "no me gusta" → searchTerms: ["alternativo", "diferente", "otro", "nuevo"], category: "general"
- "algo fácil", "algo rápido" → searchTerms: ["facil", "rapido", "simple", "sencillo"], category: "facil"
- "algo para cenar", "para almorzar" → searchTerms según momento del día, category: "cena/almuerzo"

IMPORTANTE: Para consultas vagas, SIEMPRE:
1. Intent: "buscar_recetas"
2. SearchTerms: incluir múltiples términos amplios
3. Category: usar "general" si no hay contexto específico
4. Expandir ingredientes cuando se mencionen

Responde SOLO con JSON válido:
{"searchTerms":["términos amplios"],"ingredients":["todas las variaciones"],"category":"momento/dificultad/general","intent":"buscar_recetas O necesita_aclaracion O fuera_de_tema"}`;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash", // Switch to stable model
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    // Use robust text extraction
    const responseText = extractTextFromResponse(response);
    
    if (!responseText) {
      console.warn('Empty response from Gemini, using deterministic fallback');
      return deriveSearchTermsFromQuery(userQuery);
    }

    // Use safe JSON parsing
    const result = parseJsonSafely(responseText);
    
    if (!result || !validateInterpretQueryResult(result)) {
      console.warn('Invalid Gemini response structure, using deterministic fallback:', {
        hasResult: !!result,
        isValid: result ? validateInterpretQueryResult(result) : false,
        preview: responseText.substring(0, 150)
      });
      return deriveSearchTermsFromQuery(userQuery);
    }

    // Validate and return result
    return {
      searchTerms: Array.isArray(result.searchTerms) ? result.searchTerms.filter((t: any) => typeof t === 'string') : [],
      ingredients: Array.isArray(result.ingredients) ? result.ingredients.filter((i: any) => typeof i === 'string') : [],
      category: typeof result.category === 'string' ? result.category : '',
      intent: typeof result.intent === 'string' ? result.intent : 'buscar_recetas'
    };
  } catch (error) {
    console.warn('Error interpreting user query with Gemini, using deterministic fallback:', {
      error: error instanceof Error ? error.message : String(error),
      userQuery: userQuery.substring(0, 100)
    });
    // Use deterministic fallback instead of asking for clarification
    return deriveSearchTermsFromQuery(userQuery);
  }
}

// Nueva función para generar repreguntas cuando no es una consulta culinaria clara
export async function generateClarificationQuestion(userQuery: string): Promise<string> {
  const fallbacks = [
    "¿Qué te apetece cocinar hoy? 🍽️",
    "¿Tienes algún ingrediente que quieras usar? 🥕",
    "¿Buscas algo rápido o algo más elaborado? ⏰",
    "¿Hay algún tipo de comida que te llame la atención? 🌟"
  ];

  if (!process.env.GEMINI_API_KEY) {
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }

  try {
    const prompt = `El usuario escribió: "${userQuery}"

Eres Fudio, un asistente culinario amigable. El usuario no ha hecho una consulta clara sobre cocina.

GENERA UNA REPREGUNTA NATURAL que lo ayude a encontrar recetas. Considera estas opciones:

Para saludos → "¡Hola! 👋 ¿Qué te apetece cocinar hoy?"
Para consultas vagas → "¿Tienes algún ingrediente en mente o buscas algo específico?"
Para indecisión → "¿Prefieres algo rápido y fácil, o tienes tiempo para algo más elaborado?"
Para agradecimientos → "¡De nada! ¿Hay algo más que te gustaría cocinar?"

INSTRUCCIONES:
- Sé conversacional y amigable
- Incluye un emoji apropiado
- Hazle preguntas específicas que lo guíen hacia recetas
- Máximo 80 caracteres para que se vea bien en móvil

Responde SOLO con la pregunta, sin JSON ni formato especial.`;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      config: {
        maxOutputTokens: 50,
        temperature: 0.7,
      },
      contents: prompt,
    });

    const responseText = extractTextFromResponse(response);
    if (!responseText) {
      return fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    const clarificationQuestion = responseText.trim();
    return clarificationQuestion || fallbacks[Math.floor(Math.random() * fallbacks.length)];
  } catch (error) {
    console.warn('Error generating clarification question:', error);
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
}

// OPTIMIZADO: AI para ranking final de recetas
export async function generateRecipeMatching(
  searchRequest: RecipeSearchRequest,
  availableRecipes: any[]
): Promise<RecipeMatchingResult> {
  try {
    const { query: userQuery, ingredients, userPreferences } = searchRequest;

    // Información disponible para contexto de la respuesta conversacional
    
    const systemPrompt = `Usuario busca: "${userQuery}"

Tienes ${availableRecipes.length} recetas disponibles que ya están seleccionadas para mostrar.

NUEVA FUNCIÓN: Solo genera respuesta conversacional, NO selecciones recetas.

INSTRUCCIONES:
1. Genera una respuesta entusiasta y conversacional
2. Incluye una pregunta para ayudar al usuario a ser más específico
3. Máximo 80 caracteres total
4. Orienta al usuario hacia mejores búsquedas

Ejemplos de respuesta:
- "que tenes?" → "¡Opciones deliciosas! 🍽️ ¿Rápido o elaborado?"
- "algo rico" → "¡Qué rico! 🤤 ¿Horno o sin cocinar?"
- "otras opciones" → "¡Más alternativas! 🌟 ¿Carne o vegetariano?"
- "algo fácil" → "¡Súper fácil! ⚡ ¿Dulce o salado?"

JSON format:
{"personalizedResponse":"Respuesta corta + pregunta orientativa"}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 80, // Reducido para respuestas conversacionales cortas
        temperature: 0.1, // Máxima confiabilidad
      },
      contents: systemPrompt,
    });

    // Use robust text extraction and JSON parsing
    const responseText = extractTextFromResponse(response);
    let result;
    
    if (!responseText) {
      result = { personalizedResponse: "¡Perfecto! Te tengo opciones deliciosas 😋" };
    } else {
      result = parseJsonSafely(responseText);
      if (!result || !result.personalizedResponse) {
        console.warn('Invalid response structure from Gemini recipe matching');
        result = { personalizedResponse: "¡Perfecto! Te tengo opciones deliciosas 😋" };
      }
    }
    
    // NUEVO: No seleccionamos recetas, solo devolvemos la respuesta conversacional
    const finalRecipeIds: string[] = []; // Ya no necesitamos IDs de recetas aquí
    
    return {
      briefResponse: result.personalizedResponse || "¡Perfecto! Te tengo opciones deliciosas 😋 ¿Prefieres algo fresco o calentito?",
      recipeIds: finalRecipeIds,
      reasoning: result.reasoning || "Seleccionadas por relevancia"
    };
  } catch (error) {
    console.error("Error in AI recipe matching:", error);
    // FALLBACK CONSERVADOR: No devolver recetas automáticas si hay errores críticos
    return {
      briefResponse: "Hubo un problema al procesar tu búsqueda. ¿Podrías intentar con términos más específicos? 🔍",
      recipeIds: [],
      reasoning: "Error en IA - requiere nueva consulta"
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

    const rawText = extractTextFromResponse(response) || "";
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
      model: "gemini-1.5-flash",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const responseText = extractTextFromResponse(response);
    const result = responseText ? parseJsonSafely(responseText) : null;
    
    if (!result || !result.menuName) {
      console.warn('Invalid weekly menu response from Gemini');
    }
    
    return {
      menuName: result?.menuName || 'Menú Semanal',
      description: result?.description || 'Menú personalizado para la semana',
      recipes: result?.recipes || []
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
      model: "gemini-1.5-flash",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const responseText = extractTextFromResponse(response);
    const result = responseText ? parseJsonSafely(responseText) : null;
    
    if (!result || !result.categories) {
      console.warn('Invalid shopping list response from Gemini');
    }
    
    return {
      categories: result?.categories || [],
      totalItems: result?.totalItems || 0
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