import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { isAuthenticated, optionalAuth, syncSupabaseUser } from "./supabaseAuth";
import { optionalSupabaseAuth, requireSupabaseAuth } from "./internalAuth";
import { detectIngredientsFromImages, normalizeIngredientSynonyms } from "./gemini";
import { generateRecipeMatching, interpretUserQuery, generateWeeklyMenu, generateShoppingList } from "./gemini";
import multer from "multer";
import { z } from "zod";
import { Client } from "@replit/object-storage";

// Configure multer for image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 3, // Max 3 files
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

const searchRequestSchema = z.object({
  query: z.string().optional(),
  filters: z.object({
    timeRange: z.string().optional(),
    difficulty: z.string().optional(),
    dietaryRestrictions: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
  }).optional(),
});

const collectionSchema = z.object({
  name: z.string().min(1, "Collection name is required"),
  description: z.string().optional(),
  isCollaborative: z.boolean().optional(),
});

const weeklyMenuSchema = z.object({
  request: z.string().min(1, "Menu request is required"),
});

const shoppingListSchema = z.object({
  recipeIds: z.array(z.string()).min(1, "At least one recipe is required"),
  servings: z.number().min(1).max(20).optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {

  // Legacy endpoints removed - only Google OAuth via Supabase is supported now

  // Auth endpoint - only for Supabase authenticated users
  app.get('/api/auth/user', requireSupabaseAuth, async (req: any, res) => {
    try {
      const supabaseUser = req.user;
      
      // Sync Supabase user with our database
      const user = await syncSupabaseUser(supabaseUser);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User preferences
  app.put('/api/user/preferences', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const preferences = req.body;
      
      await storage.updateUserPreferences(userId, preferences);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  // Get user statistics
  app.get('/api/user/stats', optionalSupabaseAuth, async (req: any, res) => {
    try {
      const isAuthenticated = !!req.user;
      
      if (!isAuthenticated) {
        // For guests, return default limits
        return res.json({
          dailySearchCount: 0,
          maxDailySearches: 5, // Guests get 5 searches
          isPremium: false,
        });
      }

      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if we need to reset daily count
      const today = new Date().toDateString();
      const lastSearchDate = user.lastSearchDate ? new Date(user.lastSearchDate).toDateString() : null;
      
      if (lastSearchDate !== today) {
        // Reset daily count for new day
        await storage.resetDailySearchCount(userId);
        res.json({
          dailySearchCount: 0,
          maxDailySearches: user.isPremium ? Infinity : 10,
          isPremium: user.isPremium || false,
        });
      } else {
        res.json({
          dailySearchCount: user.dailySearchCount || 0,
          maxDailySearches: user.isPremium ? Infinity : 10,
          isPremium: user.isPremium || false,
        });
      }
    } catch (error) {
      console.error("Error getting user stats:", error);
      res.status(500).json({ message: "Failed to get user stats" });
    }
  });

  // Chat messages endpoint
  app.get('/api/chat/messages', optionalSupabaseAuth, async (req: any, res) => {
    try {
      const isAuthenticated = !!req.user;
      const limit = parseInt(req.query.limit as string) || 10;
      
      if (isAuthenticated) {
        const userId = req.user.id;
        const messages = await storage.getUserChatMessages(userId, null, limit);
        res.json(messages);
      } else {
        // For guests, use sessionId from query params
        const sessionId = req.query.sessionId as string;
        if (!sessionId) {
          return res.json([]); // No session ID, return empty array
        }
        
        const messages = await storage.getUserChatMessages(null, sessionId, limit);
        res.json(messages);
      }
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  // Search recipes with support for guest and authenticated users
  app.post('/api/search', optionalSupabaseAuth, upload.array('images', 3), async (req: any, res) => {
    try {
      // Verificar si es usuario autenticado o invitado
      const isAuthenticated = !!req.user;
      const userId = isAuthenticated ? req.user.id : null;
      
      let user = null;

      if (isAuthenticated) {
        user = await storage.getUser(userId);
        
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        // Check daily limit solo para usuarios autenticados
        const today = new Date().toDateString();
        const lastSearchDate = user.lastSearchDate ? new Date(user.lastSearchDate).toDateString() : null;
        
        if (lastSearchDate !== today) {
          // Reset daily count if it's a new day
          await storage.resetDailySearchCount(userId);
        }

        if (!user.isPremium && (user.dailySearchCount || 0) >= 10) {
          return res.status(429).json({ 
            message: "Daily search limit reached",
            isLimitExceeded: true 
          });
        }
      }

      // Parse filters if they come as string (from FormData)
      let parsedFilters = req.body.filters;
      if (typeof parsedFilters === 'string') {
        try {
          parsedFilters = JSON.parse(parsedFilters);
        } catch (e) {
          parsedFilters = {};
        }
      }
      
      const { query: originalQuery, filters: rawFilters } = searchRequestSchema.parse({
        query: req.body.query,
        filters: parsedFilters
      });
      
      // Asegurar que filters siempre sea un objeto
      const filters = rawFilters || {};
      
      // AUTO-APLICAR preferencias del usuario autenticado
      if (user && user.dietaryRestrictions && user.dietaryRestrictions.length > 0) {
        // Combinar filtros manuales con preferencias automáticas
        filters.dietaryRestrictions = [...(filters.dietaryRestrictions || []), ...user.dietaryRestrictions];
      }
      
      if (user && user.maxCookingTime && !filters.timeRange) {
        // Solo aplicar tiempo máximo si el usuario no especificó filtro manual
        if (user.maxCookingTime <= 10) filters.timeRange = "lte_10";
        else if (user.maxCookingTime <= 15) filters.timeRange = "lte_15";  
        else if (user.maxCookingTime <= 30) filters.timeRange = "min_16_30";
        else if (user.maxCookingTime <= 45) filters.timeRange = "min_31_45";
      }
      
      const imageFiles = req.files as Express.Multer.File[];

      let detectedIngredients: string[] = [];
      let normalizedQuery = originalQuery ? originalQuery.toLowerCase() : '';
      
      // NUEVO: Detectar si el usuario quiere ver más recetas
      const wantsMoreRecipes = originalQuery && (
        originalQuery.toLowerCase().includes('más') ||
        originalQuery.toLowerCase().includes('mas') ||
        originalQuery.toLowerCase().includes('sí') ||
        originalQuery.toLowerCase().includes('si') ||
        originalQuery.toLowerCase().includes('claro') ||
        originalQuery.toLowerCase().includes('por favor') ||
        originalQuery.toLowerCase().includes('show me more') ||
        originalQuery.toLowerCase().includes('more recipes') ||
        originalQuery.toLowerCase().includes('otras opciones') ||
        originalQuery.toLowerCase().includes('otras recetas')
      );
      
      // NUEVO: Interpretación inteligente del mensaje para mejor búsqueda
      let searchTerms: string[] = [];
      if (originalQuery) {
        normalizedQuery = originalQuery.toLowerCase();
        
        // Extraer conceptos clave para búsqueda más inteligente
        const interpretedTerms = await interpretUserQuery(originalQuery);
        searchTerms = interpretedTerms.searchTerms;
        if (interpretedTerms.ingredients.length > 0) {
          detectedIngredients = [...detectedIngredients, ...interpretedTerms.ingredients];
        }
        
        
        // NUEVO: Si la consulta necesita aclaración, generar repregunta
        if (interpretedTerms.intent === 'necesita_aclaracion') {
          const { generateClarificationQuestion } = await import('./gemini');
          const clarificationResponse = await generateClarificationQuestion(originalQuery);
          
          const clarificationMessage = {
            userId: isAuthenticated && userId ? userId : null,
            sessionId: isAuthenticated ? null : (req.sessionID || req.headers['x-session-id'] || 'guest-session'),
            userMessage: originalQuery || '',
            aiResponse: clarificationResponse,
            messageType: 'clarification',
            imageUrl: null,
            detectedIngredients: [],
            recipeResults: [],
            remainingRecipeIds: [],
          };
          
          await storage.saveChatMessage(clarificationMessage);
          
          return res.json({
            briefResponse: clarificationResponse,
            recipes: [],
            detectedIngredients: [],
            totalResults: 0,
            canLoadMore: false,
          });
        }
        
        // NUEVO: Si la consulta está fuera de tema, responder educadamente
        if (interpretedTerms.intent === 'fuera_de_tema') {
          const offTopicResponse = "Lo siento, soy un asistente especializado en cocina y recetas. No puedo ayudarte con ese tema, pero estaré encantado de ayudarte con cualquier pregunta sobre qué cocinar, recetas, ingredientes o sugerencias culinarias. ¿Hay algo delicioso que te gustaría preparar? 🍽️";
          
          const offTopicMessage = {
            userId: isAuthenticated && userId ? userId : null,
            sessionId: isAuthenticated ? null : (req.sessionID || req.headers['x-session-id'] || 'guest-session'),
            userMessage: originalQuery || '',
            aiResponse: offTopicResponse,
            messageType: 'off_topic',
            imageUrl: null,
            detectedIngredients: [],
            recipeResults: [],
            remainingRecipeIds: [],
          };
          
          await storage.saveChatMessage(offTopicMessage);
          
          return res.json({
            briefResponse: offTopicResponse,
            recipes: [],
            detectedIngredients: [],
            totalResults: 0,
            canLoadMore: false,
          });
        }
      }
      
      // NUEVO: Manejar solicitudes de "ver más" recetas anteriores
      if (wantsMoreRecipes) {
        // Obtener el último mensaje del usuario que tenga remainingRecipeIds
        const userId = isAuthenticated ? req.user.id : null;
        const sessionId = isAuthenticated ? null : (req.sessionID || req.headers['x-session-id'] || 'guest-session');
        
        const previousMessage = await storage.getLastMessageWithRemainingRecipes(userId, sessionId);
        
        if (previousMessage && previousMessage.remainingRecipeIds && previousMessage.remainingRecipeIds.length > 0) {
          // Tomar las próximas 2-4 recetas de los IDs restantes
          const nextRecipeIds = previousMessage.remainingRecipeIds.slice(0, 4);
          const updatedRemainingIds = previousMessage.remainingRecipeIds.slice(4);
          
          // Obtener las recetas completas
          const validMoreRecipes = await storage.getRecipesByIds(nextRecipeIds);
          
          if (validMoreRecipes.length > 0) {
            // Generar respuesta contextual usando el AI
            const moreRecipesResponse = await generateRecipeMatching(
              previousMessage.userMessage || 'más recetas',
              validMoreRecipes,
              [],
              user?.dietaryRestrictions || [],
              user?.cookingStyle,
              user?.maxCookingTime,
              user?.prefersFewUtensils || false
            );
            
            // Actualizar los remainingRecipeIds en la base de datos
            await storage.updateMessageRemainingRecipes(previousMessage.id, updatedRemainingIds);
            
            // Guardar mensaje de "más recetas"
            const moreRecipesMessage = {
              userId: isAuthenticated && userId ? userId : null,
              sessionId: isAuthenticated ? null : (req.sessionID || req.headers['x-session-id'] || 'guest-session'),
              userMessage: originalQuery || '',
              aiResponse: moreRecipesResponse.aiResponse,
              messageType: 'search',
              imageUrl: null,
              detectedIngredients: [],
              recipeResults: validMoreRecipes,
              remainingRecipeIds: updatedRemainingIds,
            };
            
            await storage.saveChatMessage(moreRecipesMessage);
            
            return res.json({
              briefResponse: moreRecipesMessage.aiResponse,
              recipes: validMoreRecipes,
              detectedIngredients: [],
              totalResults: validMoreRecipes.length,
              canLoadMore: updatedRemainingIds.length > 0,
            });
          } else {
            // No hay más recetas disponibles
            const noMoreMessage = "Lo siento, no tengo más recetas similares para mostrarte 😔";
            
            const noMoreChatMessage = {
              userId: isAuthenticated && userId ? userId : null,
              sessionId: isAuthenticated ? null : (req.sessionID || req.headers['x-session-id'] || 'guest-session'),
              userMessage: originalQuery || '',
              aiResponse: noMoreMessage,
              messageType: 'search',
              imageUrl: null,
              detectedIngredients: [],
              recipeResults: [],
              remainingRecipeIds: [],
            };
            
            await storage.saveChatMessage(noMoreChatMessage);
            
            return res.json({
              briefResponse: noMoreMessage,
              recipes: [],
              detectedIngredients: [],
              totalResults: 0,
              canLoadMore: false,
            });
          }
        }
      }
      
      // Process uploaded images if any
      if (imageFiles && imageFiles.length > 0) {
        const imageBuffers = imageFiles.map(file => file.buffer);
        const rawIngredients = await detectIngredientsFromImages(imageBuffers);
        const imageIngredients = await normalizeIngredientSynonyms(rawIngredients);
        // Combinar ingredientes de imagen con los detectados del texto
        detectedIngredients = Array.from(new Set([...detectedIngredients, ...imageIngredients]));
      }

      // OPTIMIZADO: Búsqueda en toda la base de datos para máxima cobertura
      let totalActiveRecipes = 201; // Fallback conocido
      
      try {
        totalActiveRecipes = await storage.getTotalActiveRecipes();
      } catch (error) {
        console.error('Error getting total recipes, using fallback:', error);
      }

      // Usar la función de búsqueda original que funcionaba
      const allMatchingRecipes = await storage.searchRecipes(originalQuery || "", detectedIngredients, filters);
      
      // Usar solo los términos interpretados por Gemini (sin la consulta original)
      const allSearchTerms = searchTerms.filter(Boolean);

      // NUEVO: Detectar si es búsqueda específica de ingredientes
      const specificIngredients = ['carne', 'res', 'asado', 'pescado', 'merluza', 'salmon', 'atun', 'pollo', 'pechuga'];
      const isSpecificIngredientSearch = detectedIngredients.some(ing => 
        specificIngredients.some(specific => 
          ing.toLowerCase().includes(specific) || specific.includes(ing.toLowerCase())
        )
      );
      
      
      // Aplicar SCORING para ranking personalizado
      const scoredRecipes = allMatchingRecipes.map((recipe: any) => {
        let score = 0;
        
        // Scoring base para dar diversidad
        score += Math.random() * 2; // Factor aleatorio para evitar mismas recetas
        
        // Scoring por términos de búsqueda en título y descripción
        searchTerms.forEach(term => {
          if (recipe.title?.toLowerCase().includes(term.toLowerCase())) score += 4;
          if (recipe.description?.toLowerCase().includes(term.toLowerCase())) score += 2;
        });
        
        if (detectedIngredients.length > 0) {
          const ingredientMatches = detectedIngredients.filter(ing => 
            recipe.ingredients?.some((recIng: string) => {
              // Usar la misma normalización simple para scoring
              const normalizedRecipeIng = recIng
                .toLowerCase()
                .replace(/[\d.,]+\s*(kg|gr|g|ml|l|taza|cdas?|cdta|cda|unidades?|diente|dientes|pizca)/gi, '')
                .replace(/\s+/g, ' ')
                .trim();
              
              const normalizedDetectedIng = ing.toLowerCase();
              
              return normalizedRecipeIng.includes(normalizedDetectedIng) || 
                     normalizedDetectedIng.includes(normalizedRecipeIng) ||
                     recIng.toLowerCase().includes(ing.toLowerCase());
            })
          ).length;
          
          // NUEVO: Scoring adaptativo según tipo de búsqueda
          if (isSpecificIngredientSearch) {
            // Búsqueda específica: MUCHO peso a ingredientes exactos
            score += ingredientMatches * 15;
          } else {
            // Búsqueda general: peso normal
            score += ingredientMatches * 3;
          }
        }
        
        if (filters?.difficulty === recipe.difficulty) score += 2;
        
        return { ...recipe, relevanceScore: score };
      });
      
      // Ordenar por score y tomar las 8 mejores (deduplicación simple por ID)
      const seenIds = new Set();
      const top8Candidates = scoredRecipes
        .sort((a: any, b: any) => b.relevanceScore - a.relevanceScore)
        .filter((recipe: any) => {
          if (seenIds.has(recipe.id)) return false;
          seenIds.add(recipe.id);
          return true;
        })
        .slice(0, 8);


      // Use AI to generate response and rank recipes - OPTIMIZED
      const userPreferences = user ? {
        dietaryRestrictions: user.dietaryRestrictions || [],
        cookingStyle: user.cookingStyle || undefined,
        maxCookingTime: user.maxCookingTime || undefined,
        prefersFewUtensils: user.prefersFewUtensils || false,
      } : {
        dietaryRestrictions: [],
        cookingStyle: undefined,
        maxCookingTime: undefined,
        prefersFewUtensils: false,
      };

      // Si no hay recetas, responder inmediatamente
      if (top8Candidates.length === 0) {
        const noRecipesResponse = {
          briefResponse: "Lo siento, no encontré recetas que coincidan 😔",
          recipes: [],
          recipeIds: [],
          reasoning: "No hay recetas en la base de datos que coincidan con tu búsqueda."
        };
        
        // Save to history and increment counter for authenticated users
        if (isAuthenticated && userId) {
          await storage.saveChatMessage({
            userId,
            userMessage: originalQuery || '',
            aiResponse: noRecipesResponse.briefResponse,
            recipeResults: [],
          });

          // Increment search counter even for "no results" searches
          await storage.incrementDailySearchCount(userId);
        }
        
        return res.json({
          briefResponse: noRecipesResponse.briefResponse,
          recipes: [],
          detectedIngredients,
          totalResults: 0,
          canLoadMore: false,
        });
      }

      // PASO 2: Usar AI solo para generar respuesta conversacional y ranking final
      const aiResult = await generateRecipeMatching(
        originalQuery || '',
        top8Candidates, // Solo los 8 candidatos pre-filtrados
        detectedIngredients,
        userPreferences.dietaryRestrictions,
        userPreferences.cookingStyle,
        userPreferences.maxCookingTime,
        userPreferences.prefersFewUtensils
      );

      // Usar el ranking del AI (limitado a los candidatos que le enviamos)
      const rankedRecipeIds = aiResult.recipeIds || [];
      
      // Crear mapping de recetas por ID para preservar datos completos
      const recipeMap = new Map();
      top8Candidates.forEach(recipe => {
        recipeMap.set(recipe.id, recipe);
      });

      // Ordenar recetas según el ranking del AI, fallback al orden original
      const orderedRecipes = rankedRecipeIds
        .map(id => recipeMap.get(id))
        .filter(recipe => recipe) // Remover nulls si algún ID no se encuentra
        .concat(
          // Agregar recetas que el AI no rankeó al final
          top8Candidates.filter(recipe => !rankedRecipeIds.includes(recipe.id))
        );

      // Dividir en grupos: 6 principales + 2 adicionales para "Ver más"
      const recipesWithSavedStatus = await Promise.all(
        orderedRecipes.slice(0, 6).map(async (recipe: any) => ({
          ...recipe,
          isSaved: isAuthenticated ? await storage.isRecipeSaved(userId, recipe.id) : false,
        }))
      );

      // Siguientes 2 recetas para "Ver más" (si existen)
      const additionalRecipes = orderedRecipes.length > 6 ? orderedRecipes.slice(6, 8) : [];
      const remainingRecipeIds = additionalRecipes.map(r => r.id);

      // Save to history for both authenticated users and guests
      const chatMessage = {
        userId: isAuthenticated && userId ? userId : null,
        sessionId: isAuthenticated ? null : (req.sessionID || req.headers['x-session-id'] || 'guest-session'),
        userMessage: originalQuery || '',
        aiResponse: aiResult.briefResponse,
        messageType: (imageFiles && imageFiles.length > 0) ? 'image' : 'text',
        imageUrl: null, // We don't store image files for privacy
        detectedIngredients,
        recipeResults: recipesWithSavedStatus, // Save the first 6 recipes
        remainingRecipeIds: remainingRecipeIds, // Save IDs for "Ver más"
      };

      await storage.saveChatMessage(chatMessage);

      // Increment search counter for authenticated users
      if (isAuthenticated && userId) {
        await storage.incrementDailySearchCount(userId);
      }

      // Enviar respuesta principal con 8 recetas organizadas
      const mainResponse = {
        briefResponse: aiResult.briefResponse,
        recipes: recipesWithSavedStatus,
        additionalRecipes: additionalRecipes, // Siguientes 4 para "ver más"
        detectedIngredients,
        totalResults: allMatchingRecipes.length,
        canLoadMore: additionalRecipes.length > 0,
      };
      
      res.json(mainResponse);
    } catch (error) {
      console.error("Search error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });
  
  // Load more recipes for search (now acts as /api/search/more)
  app.post('/api/search/more', optionalSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      const { query, filters, detectedIngredients, offset } = req.body;

      const searchFilters = {
        ...filters,
        ingredients: detectedIngredients,
        limit: 5,
        offset,
      };

      const recipes = await storage.searchRecipes(query || "", detectedIngredients, searchFilters);

      // Check which recipes are saved by the user
      const recipesWithSavedStatus = await Promise.all(
        recipes.map(async (recipe) => ({
          ...recipe,
          isSaved: await storage.isRecipeSaved(userId, recipe.id),
        }))
      );

      res.json({
        recipes: recipesWithSavedStatus,
        hasMore: recipes.length === 5,
      });
    } catch (error) {
      console.error("Load more error:", error);
      res.status(500).json({ message: "Failed to load more recipes" });
    }
  });

  // Save/unsave recipe
  app.post('/api/recipes/:id/save', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const recipeId = req.params.id;

      await storage.saveRecipe(userId, recipeId);
      res.json({ success: true });
    } catch (error) {
      console.error("Save recipe error:", error);
      res.status(500).json({ message: "Failed to save recipe" });
    }
  });

  app.delete('/api/recipes/:id/save', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const recipeId = req.params.id;

      await storage.unsaveRecipe(userId, recipeId);
      res.json({ success: true });
    } catch (error) {
      console.error("Unsave recipe error:", error);
      res.status(500).json({ message: "Failed to unsave recipe" });
    }
  });

  // Get saved recipes
  app.get('/api/recipes/saved', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const savedRecipes = await storage.getSavedRecipes(userId);
      res.json(savedRecipes);
    } catch (error) {
      console.error("Get saved recipes error:", error);
      res.status(500).json({ message: "Failed to get saved recipes" });
    }
  });

  // Get single recipe by ID
  app.get('/api/recipes/:id', async (req, res) => {
    try {
      const recipeId = req.params.id;
      const recipe = await storage.getRecipeById(recipeId);
      
      if (!recipe) {
        return res.status(404).json({ message: "Recipe not found" });
      }
      
      res.json(recipe);
    } catch (error) {
      console.error("Get recipe error:", error);
      res.status(500).json({ message: "Failed to get recipe" });
    }
  });

  // Collection routes
  app.get('/api/collections', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const collections = await storage.getUserCollections(userId);
      res.json(collections);
    } catch (error) {
      console.error("Get collections error:", error);
      res.status(500).json({ message: "Failed to get collections" });
    }
  });

  app.post('/api/collections', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const data = collectionSchema.parse(req.body);
      
      const collection = await storage.createCollection(userId, data);
      res.json(collection);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid collection data", errors: error.errors });
      }
      console.error("Create collection error:", error);
      res.status(500).json({ message: "Failed to create collection" });
    }
  });

  app.get('/api/collections/:id/recipes', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const collectionId = req.params.id;
      
      const recipes = await storage.getCollectionRecipes(userId, collectionId);
      res.json(recipes);
    } catch (error) {
      console.error("Get collection recipes error:", error);
      res.status(500).json({ message: "Failed to get collection recipes" });
    }
  });

  app.post('/api/collections/:id/recipes/:recipeId', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id: collectionId, recipeId } = req.params;
      
      await storage.addRecipeToCollection(userId, collectionId, recipeId);
      res.json({ success: true });
    } catch (error) {
      console.error("Add recipe to collection error:", error);
      res.status(500).json({ message: "Failed to add recipe to collection" });
    }
  });

  app.delete('/api/collections/:id/recipes/:recipeId', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id: collectionId, recipeId } = req.params;
      
      await storage.removeRecipeFromCollection(userId, collectionId, recipeId);
      res.json({ success: true });
    } catch (error) {
      console.error("Remove recipe from collection error:", error);
      res.status(500).json({ message: "Failed to remove recipe from collection" });
    }
  });

  // Weekly menu generation
  app.post('/api/menu/weekly', requireSupabaseAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { request } = weeklyMenuSchema.parse(req.body);
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const menu = await generateWeeklyMenu(request, {
        dietaryRestrictions: user.dietaryRestrictions || [],
        cookingStyle: user.cookingStyle,
        maxCookingTime: user.maxCookingTime,
        prefersFewUtensils: user.prefersFewUtensils || false,
      });
      
      res.json(menu);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Weekly menu error:", error);
      res.status(500).json({ message: "Failed to generate weekly menu" });
    }
  });

  // Shopping list generation
  app.post('/api/menu/shopping-list', requireSupabaseAuth, async (req: any, res) => {
    try {
      const { recipeIds, servings } = shoppingListSchema.parse(req.body);
      
      const recipes = await storage.getRecipesByIds(recipeIds);
      const shoppingList = await generateShoppingList(recipes, servings);
      
      res.json(shoppingList);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Shopping list error:", error);
      res.status(500).json({ message: "Failed to generate shopping list" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}