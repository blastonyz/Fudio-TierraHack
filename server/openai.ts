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

// Función para detectar el tipo de consulta y generar respuesta apropiada
function generateContextualResponse(query: string): string {
  const lowerQuery = query.toLowerCase();
  
  // Detectar preguntas específicas que requieren respuestas muy cortas
  const isSpecificQuestion = 
    lowerQuery.includes('¿') || 
    lowerQuery.includes('cómo') || 
    lowerQuery.includes('cuánto') ||
    lowerQuery.includes('cuándo') ||
    lowerQuery.includes('dónde') ||
    lowerQuery.includes('qué') ||
    lowerQuery.includes('por qué') ||
    lowerQuery.includes('para qué') ||
    lowerQuery.includes('como hacer') ||
    lowerQuery.includes('que puedo');
  
  // Si es pregunta específica, respuesta súper corta
  if (isSpecificQuestion) {
    if (lowerQuery.includes('pasta') || lowerQuery.includes('espagueti')) {
      return "¡Aquí tienes! 🍝";
    } else if (lowerQuery.includes('empanada')) {
      return "¡Perfectas! 🥟";
    } else if (lowerQuery.includes('pizza')) {
      return "¡Claro! 🍕";
    } else if (lowerQuery.includes('taco')) {
      return "¡Por supuesto! 🌮";
    } else {
      return "¡Aquí tienes! 🍽️";
    }
  }
  
  // Para búsquedas normales, respuestas MUY creativas y personalizadas
  
  if (lowerQuery.includes('pasta') || lowerQuery.includes('espagueti') || lowerQuery.includes('macarrones')) {
    return "¡Mamma mía! 🍝🇮🇹 Pastas increíbles";
  } else if (lowerQuery.includes('pizza')) {
    return "¡Che, qué ganas! 🍕🔥 Pizzas de 10";
  } else if (lowerQuery.includes('pollo')) {
    return "¡Pollería gourmet! 🐔✨ Lo mejor";
  } else if (lowerQuery.includes('carne')) {
    return "¡Delicioso! 🥩🌟 Carne";
  } else if (lowerQuery.includes('pescado') || lowerQuery.includes('salmón')) {
    return "¡Qué fresco! 🐟💙 Pescado";
  } else if (lowerQuery.includes('postre') || lowerQuery.includes('dulce')) {
    return "¡Qué dulzura! 🍰💕 Postres";
  } else if (lowerQuery.includes('ensalada')) {
    return "¡Qué saludable! 🥗💚 Ensaladas";
  } else if (lowerQuery.includes('taco')) {
    return "¡Vamos México! 🌮🇲🇽 Tacos";
  } else if (lowerQuery.includes('sushi')) {
    return "¡Qué elegante! 🍣⭐ Sushi";
  } else if (lowerQuery.includes('hamburguesa')) {
    return "¡Tremendo! 🍔💥 Hamburguesas";
  } else if (lowerQuery.includes('arroz')) {
    return "¡Básico y rico! 🍚✨ Arroz";
  } else if (lowerQuery.includes('sopas') || lowerQuery.includes('sopa')) {
    return "¡Calientito! 🍲🔥 Sopas";
  } else if (lowerQuery.includes('empanada')) {
    return "¡Qué tradición! 🥟❤️ Empanadas";
  } else if (lowerQuery.includes('desayuno')) {
    return "¡Buenos días! 🍳☀️ Desayunos";
  } else if (lowerQuery.includes('sandwich') || lowerQuery.includes('sándwich')) {
    return "¡Práctico! 🥪⚡ Sandwiches";
  } else if (lowerQuery.includes('quesadilla')) {
    return "¡Puro queso! 🧀😋 Quesadillas";
  } else if (lowerQuery.includes('salsa')) {
    return "¡Puro sabor! 🍅🌶️ Salsas";
  } else if (lowerQuery.includes('bebida') || lowerQuery.includes('jugo')) {
    return "¡Refrescante! 🥤💧 Bebidas";
  } else if (lowerQuery.includes('vegetariano') || lowerQuery.includes('vegano')) {
    return "¡Qué verde! 🌱💚 Veggie";
  } else if (lowerQuery.includes('rapido') || lowerQuery.includes('rápido') || lowerQuery.includes('fácil')) {
    return "¡Sin complicar! ⚡👌 Rápido";
  } else if (lowerQuery.includes('dulce') || lowerQuery.includes('galleta')) {
    return "¡Qué rico! 🍪💖 Dulces";
  } else {
    return "¡Excelente elección! 🍽️🌟";
  }
}

// NUEVO: Función para interpretar y normalizar búsquedas del usuario
export async function interpretUserQuery(
  userMessage: string
): Promise<{
  normalizedQuery: string;
  detectedIntent: string;
  suggestedIngredients: string[];
}> {
  try {
    const systemPrompt = `Eres un experto en interpretar búsquedas de recetas. Tu trabajo es:
1. Entender qué busca el usuario, incluso con errores ortográficos o typos
2. Normalizar la búsqueda para facilitar la búsqueda en base de datos
3. Detectar ingredientes mencionados
4. Identificar la intención (saludable, rápido, económico, etc)

Ejemplos:
- "slaludable" → normalizado: "saludable", intención: "comida saludable"
- "pasta rapdia" → normalizado: "pasta rápida", intención: "recetas rápidas"
- "poio con aroz" → normalizado: "pollo con arroz", ingredientes: ["pollo", "arroz"]
- "algo fresco para el calor" → normalizado: "fresco verano", intención: "comida refrescante"

Mensaje del usuario: "${userMessage}"

Responde con JSON:
{
  "normalizedQuery": "búsqueda normalizada y corregida",
  "detectedIntent": "intención detectada",
  "suggestedIngredients": ["ingrediente1", "ingrediente2"]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: [{ role: "user", parts: [{ text: "Interpreta el mensaje del usuario." }] }],
    });

    const rawJson = response.text;
    if (rawJson) {
      return JSON.parse(rawJson);
    }

    // Fallback si falla la IA
    return {
      normalizedQuery: userMessage,
      detectedIntent: "general",
      suggestedIngredients: [],
    };
  } catch (error) {
    console.error("Error interpretando query:", error);
    // Fallback
    return {
      normalizedQuery: userMessage,
      detectedIntent: "general",
      suggestedIngredients: [],
    };
  }
}

export async function generateRecipeMatching(
  request: RecipeSearchRequest,
  availableRecipes: any[]
): Promise<RecipeMatchingResult> {
  try {
    const userQuery = request.query || '';
    const ingredients = request.ingredients?.join(', ') || '';
    
    const systemPrompt = `Eres Fudio, un asistente empático especializado en recetas y comida. 

Tu misión es entender la INTENCIÓN del usuario y responder de manera conversacional y empática.

Ejemplos de respuestas contextuales:
- "quiero dejar de comer cosas pesadas" → "Entiendo que buscas algo más liviano 🌱"
- "algo rápido para el trabajo" → "¡Perfecto para el trabajo! ⚡"
- "tengo hambre" → "¡Te ayudo a saciar esa hambre! 😋"
- "comida casera" → "Nada como el sabor de casa 🏠"
- "estoy a dieta" → "¡Opciones saludables! 💪"
- "quiero algo dulce" → "¡Tiempo de endulzar el día! 🍰"
- "no sé qué cocinar" → "¡Te doy ideas geniales! 💡"

REGLAS IMPORTANTES:
1. ANALIZA la intención emocional/contextual del usuario
2. Respuesta MÁXIMO 45 caracteres incluyendo emojis
3. Sé empático y conversacional, no genérico
4. USA EMOJIS que reflejen la intención
5. SELECCIONA EXACTAMENTE las 5 MEJORES recetas de las 15 candidatas
6. Prioriza coincidencias en categorizedTags.intencion_estilo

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
  tags: r.tags,
  categorizedTags: r.categorizedTags
})))}

Responde con JSON:
{
  "recipeIds": [lista de EXACTAMENTE 5 IDs de las mejores recetas ordenadas por relevancia],
  "personalizedResponse": "Respuesta EMPÁTICA y CONTEXTUAL de máximo 45 caracteres",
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
      
      // Usar la respuesta personalizada generada por la IA
      return {
        briefResponse: result.personalizedResponse || "¡Genial! 🍽️",
        recipeIds: result.recipeIds || [],
        reasoning: result.reasoning || "Recetas seleccionadas basadas en criterios disponibles",
      };
    }

    throw new Error("No response from Gemini");
  } catch (error) {
    console.error("Failed to generate recipe matching:", error);
    
    // Respuesta por defecto empática
    return {
      briefResponse: "¡Te ayudo a encontrar algo rico! 🍽️",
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