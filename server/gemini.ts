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
    // Fallback conservador - siempre pedir aclaración cuando hay errores
    return {
      searchTerms: [],
      ingredients: [],
      category: '',
      intent: 'necesita_aclaracion'
    };
  }
}

// Nueva función para generar repreguntas cuando no es una consulta culinaria clara
export async function generateClarificationQuestion(userQuery: string): Promise<string> {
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
      model: "gemini-2.0-flash-exp",
      config: {
        maxOutputTokens: 50,
        temperature: 0.7,
      },
      contents: prompt,
    });

    const clarificationQuestion = response.text?.trim() || "¿Qué te gustaría cocinar hoy? 🍽️";
    return clarificationQuestion;
  } catch (error) {
    console.error('Error generating clarification question:', error);
    // Fallback conversacional
    const fallbacks = [
      "¿Qué te apetece cocinar hoy? 🍽️",
      "¿Tienes algún ingrediente que quieras usar? 🥕",
      "¿Buscas algo rápido o algo más elaborado? ⏰",
      "¿Hay algún tipo de comida que te llame la atención? 🌟"
    ];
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

    // PASO 3: Prompt mejorado con IDs reales para que la IA pueda seleccionar
    const recipesWithTitles = availableRecipes.map((r, i) => `${r.id}: ${r.title} (tiempo: ${r.time || 'N/A'}min, dificultad: ${r.difficulty || 'N/A'})`).join('\n');
    
    const systemPrompt = `Eres Fudio, un chef asistente amigable y conversacional. El usuario busca: "${userQuery}"

Recetas disponibles (${availableRecipes.length} opciones):
${recipesWithTitles}

INSTRUCCIONES CRÍTICAS:
1. SIEMPRE selecciona 2-4 recetas, incluso en búsquedas generales
2. Responde de forma entusiasta y SIEMPRE incluye una pregunta de seguimiento para refinar
3. La pregunta debe guiar hacia algo específico y útil

TIPOS DE RESPUESTA SEGÚN CONSULTA:

Para "que tenes?", "qué hay?", "opciones":
→ "¡Tengo estas opciones deliciosas para ti! 🍽️ ¿Buscas algo rápido para hoy o tienes tiempo para algo más elaborado?"

Para "algo rico", "algo delicioso":  
→ "¡Te muestro estas recetas increíbles! 😋 ¿Prefieres algo dulce o salado? ¿Algo liviano o más sustancioso?"

Para "otras opciones", "algo más":
→ "¡Aquí van más alternativas! 🌟 ¿Te gustaría algo con carne, vegetariano, o tal vez un postre?"

Para "algo fácil", "algo rápido":
→ "¡Estas son súper fáciles de hacer! ⏰ ¿Es para almorzar, cenar o un snack rápido?"

Para búsquedas con ingredientes:
→ "¡Encontré estas recetas perfectas con [ingrediente]! 🥘 ¿Prefieres algo tradicional o te animas a probar algo nuevo?"

IMPORTANTE: 
- SIEMPRE termina con una pregunta para ayudar a refinar
- Ofrece 2-3 opciones específicas en tu pregunta (dulce/salado, rápido/elaborado, etc.)
- Mantén las respuestas cortas para móvil (máximo 100 caracteres)

Devuelve SOLO un JSON válido con este formato exacto:
{"recipeIds":["id_exacto_1","id_exacto_2","id_exacto_3","id_exacto_4"],"personalizedResponse":"Tu respuesta + pregunta de seguimiento"}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 100,
        temperature: 0.1, // Máxima confiabilidad
      },
      contents: systemPrompt,
    });

    // Hacer JSON parsing más robusto
    let result;
    try {
      const jsonText = (response.text || '{}').trim();
      
      // Detectar si el JSON está incompleto y intentar arreglarlo
      if (jsonText && !jsonText.endsWith('}') && !jsonText.endsWith(']')) {
        console.warn('AI returned incomplete JSON, attempting to fix');
        console.log('Raw AI response:', jsonText); // DEBUG
        
        // Intentar extraer recipeIds del JSON incompleto usando regex
        let extractedRecipeIds: string[] = [];
        const recipeIdsMatch = jsonText.match(/"recipeIds"\s*:\s*\[([^\]]*)/);
        console.log('Recipe IDs match:', recipeIdsMatch); // DEBUG
        
        if (recipeIdsMatch) {
          const idsText = recipeIdsMatch[1];
          const idMatches = idsText.match(/"([^"]+)"/g);
          if (idMatches) {
            extractedRecipeIds = idMatches.map(match => match.replace(/"/g, ''));
          }
        }
        
        // Si no se encontraron IDs, usar las primeras 4 recetas disponibles como fallback
        if (extractedRecipeIds.length === 0) {
          console.warn('Could not extract recipe IDs from incomplete JSON, using fallback');
          extractedRecipeIds = availableRecipes.slice(0, 4).map(r => r.id);
        }
        
        // Intentar extraer personalizedResponse del JSON incompleto
        let extractedResponse = "¡Perfecto! Te tengo opciones deliciosas 😋";
        const responseMatch = jsonText.match(/"personalizedResponse"\s*:\s*"([^"]*)/);
        if (responseMatch) {
          extractedResponse = responseMatch[1];
        }
        
        result = { 
          recipeIds: extractedRecipeIds, 
          personalizedResponse: extractedResponse 
        };
        console.log('Extracted from incomplete JSON:', extractedRecipeIds.length, 'recipes');
      } else {
        result = JSON.parse(jsonText);
      }
    } catch (parseError) {
      console.warn('JSON parsing failed completely, using first 4 available recipes:', parseError);
      // Como fallback final, usar las primeras 4 recetas disponibles
      const fallbackIds = availableRecipes.slice(0, 4).map(r => r.id);
      result = { 
        recipeIds: fallbackIds, 
        personalizedResponse: "¡Perfecto! Te tengo opciones deliciosas 😋" 
      };
    }
    
    console.log('AI selected recipes:', result.recipeIds?.length || 0); // DEBUG
    
    // PASO 4: Validar y garantizar exactamente 4 recetas
    const selectedIds = result.recipeIds || [];
    const validIds = selectedIds.filter((id: string) => availableRecipes.some(r => r.id === id));
    
    // Garantizar exactamente 4 recetas completando con las mejores disponibles
    let finalRecipeIds = validIds.slice(0, 4);
    if (finalRecipeIds.length < 4) {
      const remainingRecipes = availableRecipes.filter(r => !finalRecipeIds.includes(r.id));
      const additionalIds = remainingRecipes.slice(0, 4 - finalRecipeIds.length).map(r => r.id);
      finalRecipeIds = [...finalRecipeIds, ...additionalIds];
    }
    
    // Si aún no hay recetas suficientes, pedir aclaración
    if (finalRecipeIds.length === 0) {
      console.log('No recipes found, asking for clarification');
      return {
        briefResponse: "¿Podrías ser más específico sobre lo que buscas? Por ejemplo, ¿qué tipo de comida prefieres? 🤔",
        recipeIds: [],
        reasoning: "No hay recetas disponibles - requiere aclaración"
      };
    }
    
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