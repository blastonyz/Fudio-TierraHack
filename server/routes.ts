import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  isAuthenticated,
  optionalAuth,
} from "./walletAuth";
import {
  detectIngredientsFromImages,
  normalizeIngredientSynonyms,
} from "./gemini";
import {
  generateRecipeMatching,
  interpretUserQuery,
  generateWeeklyMenu,
  generateShoppingList,
} from "./gemini";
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
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

const searchRequestSchema = z.object({
  query: z.string().optional(),
  filters: z
    .object({
      timeRange: z.string().optional(),
      difficulty: z.string().optional(),
      dietaryRestrictions: z.array(z.string()).optional(),
      tags: z.array(z.string()).optional(),
    })
    .optional(),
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

  // Auth endpoint - only for wallet authenticated users
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User preferences
  app.put(
    "/api/user/preferences",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const preferences = req.body;

        const updatedUser = await storage.updateUserPreferences(
          userId,
          preferences,
        );
        res.json(updatedUser);
      } catch (error) {
        console.error("Error updating preferences:", error);
        res.status(500).json({ message: "Failed to update preferences" });
      }
    },
  );

  // Recipe search (text + optional images) - Permite tanto usuarios autenticados como invitados
  app.post(
    "/api/search",
    optionalAuth,
    upload.array("images", 3),
    async (req: any, res) => {
      try {
        // Verificar si es usuario autenticado o invitado

        console.log(req.body);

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
          const lastSearchDate = user.lastSearchDate
            ? new Date(user.lastSearchDate).toDateString()
            : null;

          if (lastSearchDate !== today) {
            // Reset daily count if it's a new day
            await storage.resetDailySearchCount(userId);
          }

          if (!user.isPremium && (user.dailySearchCount || 0) >= 10) {
            return res.status(429).json({
              message: "Daily search limit reached",
              isLimitExceeded: true,
            });
          }
        }

        // Parse filters if they come as string (from FormData)
        let parsedFilters = req.body.filters;
        if (typeof parsedFilters === "string") {
          try {
            parsedFilters = JSON.parse(parsedFilters);
          } catch (e) {
            parsedFilters = {};
          }
        }

        const { query: originalQuery, filters: rawFilters } =
          searchRequestSchema.parse({
            query: req.body.query,
            filters: parsedFilters,
          });

        // Asegurar que filters siempre sea un objeto
        const filters = rawFilters || {};

        const imageFiles = req.files as Express.Multer.File[];

        let detectedIngredients: string[] = [];
        let normalizedQuery = originalQuery;

        // NUEVO: Detectar si el usuario quiere ver más recetas
        const wantsMoreRecipes =
          originalQuery &&
          (originalQuery.toLowerCase().includes("más") ||
            originalQuery.toLowerCase().includes("mas") ||
            originalQuery.toLowerCase().includes("sí") ||
            originalQuery.toLowerCase().includes("si") ||
            originalQuery.toLowerCase().includes("claro") ||
            originalQuery.toLowerCase().includes("por favor") ||
            originalQuery.toLowerCase().includes("show me more") ||
            originalQuery.toLowerCase().includes("more recipes") ||
            originalQuery.toLowerCase().includes("otras opciones") ||
            originalQuery.toLowerCase().includes("otras recetas"));

        // NUEVO: Interpretación inteligente del mensaje para mejor búsqueda
        let searchTerms: string[] = [];
        if (originalQuery) {
          normalizedQuery = originalQuery.toLowerCase();

          // Extraer conceptos clave para búsqueda más inteligente
          const interpretedTerms = await interpretUserQuery(originalQuery);
          searchTerms = interpretedTerms.searchTerms;
          if (interpretedTerms.ingredients.length > 0) {
            detectedIngredients = [
              ...detectedIngredients,
              ...interpretedTerms.ingredients,
            ];
          }

          // NUEVO: Si la consulta necesita aclaración, generar repregunta
          if (
            interpretedTerms &&
            interpretedTerms.intent === "necesita_aclaracion"
          ) {
            const { generateClarificationQuestion } = await import("./gemini");
            const clarificationResponse =
              await generateClarificationQuestion(originalQuery);

            const clarificationMessage = {
              userId: isAuthenticated && userId ? userId : null,
              sessionId: isAuthenticated
                ? null
                : req.sessionID ||
                  req.headers["x-session-id"] ||
                  "guest-session",
              userMessage: originalQuery || "",
              aiResponse: clarificationResponse,
              messageType: "clarification",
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
          if (interpretedTerms && interpretedTerms.intent === "fuera_de_tema") {
            const offTopicResponse =
              "Lo siento, soy un asistente especializado en cocina y recetas. No puedo ayudarte con ese tema, pero estaré encantado de ayudarte con cualquier pregunta sobre qué cocinar, recetas, ingredientes o sugerencias culinarias. ¿Hay algo delicioso que te gustaría preparar? 🍽️";

            const offTopicMessage = {
              userId: isAuthenticated && userId ? userId : null,
              sessionId: isAuthenticated
                ? null
                : req.sessionID ||
                  req.headers["x-session-id"] ||
                  "guest-session",
              userMessage: originalQuery || "",
              aiResponse: offTopicResponse,
              messageType: "off_topic",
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

        // NUEVO: Si el usuario quiere ver más, buscar recetas restantes del último chat
        if (wantsMoreRecipes) {
          const sessionId =
            req.sessionID ||
            req.headers["x-session-id"] ||
            "guest-" + Date.now();
          const lastMessage = await storage.getLastChatMessage(
            isAuthenticated && userId ? userId : null,
            isAuthenticated ? null : sessionId,
          );

          if (
            lastMessage &&
            lastMessage.remainingRecipeIds &&
            lastMessage.remainingRecipeIds.length > 0
          ) {
            // Obtener entre 2-8 recetas restantes
            const numToShow = Math.min(
              Math.max(2, Math.floor(Math.random() * 7) + 2),
              lastMessage.remainingRecipeIds.length,
            );
            const selectedRemainingIds = lastMessage.remainingRecipeIds.slice(
              0,
              numToShow,
            );

            // Obtener las recetas completas
            const moreRecipes = await Promise.all(
              selectedRemainingIds.map(async (id: string) => {
                const recipe = await storage.getRecipeById(id);
                if (!recipe) return null;
                return {
                  ...recipe,
                  isSaved:
                    isAuthenticated && userId
                      ? await storage.isRecipeSaved(userId, recipe.id)
                      : false,
                };
              }),
            );

            const validMoreRecipes = moreRecipes.filter(Boolean);

            if (validMoreRecipes.length > 0) {
              // Actualizar las recetas restantes (quitar las que ya mostramos)
              const updatedRemainingIds =
                lastMessage.remainingRecipeIds.slice(numToShow);

              const moreRecipesMessage = {
                userId: isAuthenticated && userId ? userId : null,
                sessionId: isAuthenticated ? null : sessionId,
                userMessage: originalQuery || "",
                aiResponse:
                  updatedRemainingIds.length > 0
                    ? `¡Aquí tienes ${validMoreRecipes.length} opciones más! 🍽️`
                    : `¡Aquí tienes las últimas ${validMoreRecipes.length} opciones! 🎆`,
                messageType: "more_recipes",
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
              const noMoreMessage =
                "Lo siento, no tengo más recetas similares para mostrarte 😔";

              const noMoreChatMessage = {
                userId: isAuthenticated && userId ? userId : null,
                sessionId: isAuthenticated ? null : sessionId,
                userMessage: originalQuery || "",
                aiResponse: noMoreMessage,
                messageType: "no_more_recipes",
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
          const imageBuffers = imageFiles.map((file) => file.buffer);
          const rawIngredients =
            await detectIngredientsFromImages(imageBuffers);
          const imageIngredients =
            await normalizeIngredientSynonyms(rawIngredients);
          // Combinar ingredientes de imagen con los detectados del texto
          detectedIngredients = Array.from(
            new Set([...detectedIngredients, ...imageIngredients]),
          );
        }

        // OPTIMIZADO: Búsqueda en toda la base de datos para máxima cobertura
        let totalActiveRecipes = 201; // Fallback conocido

        try {
          totalActiveRecipes = await storage.getTotalActiveRecipes();
        } catch (error) {
          console.error("Error getting total recipes, using fallback:", error);
        }

        // NO pasar ingredientes al storage - filtrado restrictivo
        // En su lugar, buscar TODAS las recetas y filtrar aquí (más flexible)
        const searchFilters = {
          ...filters,
          // NO incluir ingredients - demasiado restrictivo
        };

        // Búsqueda optimizada en toda la base de datos
        const allRecipes = await storage.getRecipes(searchFilters);
        // Usar solo los términos interpretados por Gemini (sin la consulta original)
        const allSearchTerms = searchTerms.filter(Boolean);

        // NUEVO: Detectar si es búsqueda específica de ingredientes
        const specificIngredients = [
          "carne",
          "res",
          "asado",
          "pescado",
          "merluza",
          "salmon",
          "atun",
          "pollo",
          "pechuga",
        ];
        const isSpecificIngredientSearch = detectedIngredients.some((ing) =>
          specificIngredients.some(
            (specific) =>
              ing.toLowerCase().includes(specific) ||
              specific.includes(ing.toLowerCase()),
          ),
        );

        // NUEVO: Detectar términos generales que no requieren filtro estricto
        const generalTerms = [
          "popular",
          "favorito",
          "recomendado",
          "tradicional",
          "casero",
          "variado",
          "diferente",
          "alternativo",
          "especial",
          "general",
          "rico",
          "delicioso",
          "sabroso",
          "otro",
          "nuevo",
        ];

        const hasOnlyGeneralTerms =
          allSearchTerms.length > 0 &&
          allSearchTerms.every(
            (term) => term && generalTerms.includes(term.toLowerCase()),
          );

        // Si solo hay términos generales y no hay ingredientes, usar todas las recetas
        const allMatchingRecipes =
          (allSearchTerms.length === 0 && detectedIngredients.length === 0) ||
          hasOnlyGeneralTerms
            ? allRecipes
            : allRecipes.filter((recipe: any) => {
                if (!recipe) return false;

                // BÚSQUEDA ROBUSTA DE INGREDIENTES + TAGS (más flexible)
                const matchesIngredients =
                  detectedIngredients.length === 0 ||
                  detectedIngredients.some((ing) => {
                    // Buscar en ingredientes
                    const hasIngredientMatch = recipe.ingredients?.some(
                      (recIng: string) => {
                        // Normalizar ingrediente de la receta
                        const normalizedRecipeIng = recIng
                          .toLowerCase()
                          .replace(
                            /[\d.,]+\s*(kg|gr|g|ml|l|taza|cdas?|cdta|cda|unidades?|diente|dientes|pizca)/gi,
                            "",
                          )
                          .replace(/\s+/g, " ")
                          .trim();

                        // Normalizar ingrediente detectado
                        const normalizedDetectedIng = ing.toLowerCase();

                        // Búsqueda bidireccional robusta
                        const match =
                          normalizedRecipeIng.includes(normalizedDetectedIng) ||
                          normalizedDetectedIng.includes(normalizedRecipeIng) ||
                          recIng.toLowerCase().includes(ing.toLowerCase());

                        return match;
                      },
                    );

                    // Buscar también en tags y categorizedTags
                    const hasTagMatch = recipe.tags?.some(
                      (tag: string) =>
                        tag.toLowerCase().includes(ing.toLowerCase()) ||
                        ing.toLowerCase().includes(tag.toLowerCase()),
                    );

                    const hasCategorizedTagMatch =
                      recipe.categorizedTags &&
                      JSON.stringify(recipe.categorizedTags)
                        .toLowerCase()
                        .includes(ing.toLowerCase());

                    return (
                      hasIngredientMatch ||
                      hasTagMatch ||
                      hasCategorizedTagMatch
                    );
                  });

                // NUEVO: Si hay ingredientes detectados, ser MÁS FLEXIBLE con términos
                if (detectedIngredients.length > 0) {
                  // Si coincide con ingredientes, ya es suficiente
                  return matchesIngredients;
                }

                // Si no hay ingredientes, buscar coincidencias con términos
                const matchesTerms =
                  allSearchTerms.length === 0 ||
                  allSearchTerms.some((term) => {
                    const termLower = (term || "").toLowerCase();

                    // Si es un término general, siempre considerarlo como match
                    if (generalTerms.includes(termLower)) return true;

                    const matches =
                      recipe.title?.toLowerCase().includes(termLower) ||
                      recipe.description?.toLowerCase().includes(termLower) ||
                      recipe.tags?.some((tag: string) =>
                        tag.toLowerCase().includes(termLower),
                      ) ||
                      JSON.stringify(recipe.categorizedTags || {})
                        .toLowerCase()
                        .includes(termLower);

                    return matches;
                  });

                return matchesTerms;
              });

        // ARREGLADO: Scoring menos restrictivo para más variedad
        const searchLower = (normalizedQuery || "").toLowerCase();
        const scoredRecipes = allMatchingRecipes.map((recipe: any) => {
          let score = 0;

          // NUEVO: Para búsquedas generales, dar puntaje base a todas las recetas
          if (
            hasOnlyGeneralTerms ||
            (allSearchTerms.length === 0 && detectedIngredients.length === 0)
          ) {
            score += 5; // Puntaje base para garantizar variedad

            // Agregar algo de aleatoriedad para evitar siempre las mismas recetas
            score += Math.random() * 3;
          }

          // NUEVO: Priorizar recetas recientes (probablemente del usuario)
          const recipeDate = new Date(recipe.createdAt);
          const daysSinceCreation =
            (Date.now() - recipeDate.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSinceCreation < 7) score += 15; // Boost para recetas de última semana

          // Boosts por coincidencias específicas (más conservadores)
          if (recipe.title?.toLowerCase().includes(searchLower)) score += 8;
          if (recipe.description?.toLowerCase().includes(searchLower))
            score += 3;
          if (
            JSON.stringify(recipe.categorizedTags || {})
              .toLowerCase()
              .includes(searchLower)
          )
            score += 5;

          // Boost para términos interpretados (más conservador)
          searchTerms.forEach((term) => {
            if (recipe.title?.toLowerCase().includes(term.toLowerCase()))
              score += 4;
            if (recipe.description?.toLowerCase().includes(term.toLowerCase()))
              score += 2;
          });

          if (detectedIngredients.length > 0) {
            const ingredientMatches = detectedIngredients.filter((ing) =>
              recipe.ingredients?.some((recIng: string) => {
                // Usar la misma normalización simple para scoring
                const normalizedRecipeIng = recIng
                  .toLowerCase()
                  .replace(
                    /[\d.,]+\s*(kg|gr|g|ml|l|taza|cdas?|cdta|cda|unidades?|diente|dientes|pizca)/gi,
                    "",
                  )
                  .replace(/\s+/g, " ")
                  .trim();

                const normalizedDetectedIng = ing.toLowerCase();

                return (
                  normalizedRecipeIng.includes(normalizedDetectedIng) ||
                  normalizedDetectedIng.includes(normalizedRecipeIng) ||
                  recIng.toLowerCase().includes(ing.toLowerCase())
                );
              }),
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

        // Ordenar por score y tomar las 8 mejores (sin duplicados)
        const seenIds = new Set();
        const top8Candidates = scoredRecipes
          .sort((a: any, b: any) => b.relevanceScore - a.relevanceScore)
          .filter((recipe: any) => {
            if (seenIds.has(recipe.id)) return false;
            seenIds.add(recipe.id);
            return true;
          })
          .slice(0, 8); // PASO 1: Filtramos a 8 candidatos

        // Use AI to generate response and rank recipes - OPTIMIZED
        const userPreferences = user
          ? {
              dietaryRestrictions: user.dietaryRestrictions || [],
              cookingStyle: user.cookingStyle || undefined,
              maxCookingTime: user.maxCookingTime || undefined,
              prefersFewUtensils: user.prefersFewUtensils || false,
            }
          : {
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
            reasoning:
              "No hay recetas en la base de datos que coincidan con tu búsqueda.",
          };

          // Save to history
          if (userId) {
            await storage.saveChatMessage({
              userId,
              userMessage: originalQuery || "",
              aiResponse: noRecipesResponse.briefResponse,
              recipeResults: [],
            });
          } else if (!userId) {
            // Guest session - just save in memory or skip
            // updateGuestSession logic would go here if implemented
          }

          return res.json(noRecipesResponse);
        }

        // PASO 2: Preparar 8 candidatos para la IA (datos simplificados)
        const aiCandidates = top8Candidates.map((r: any) => ({
          id: r.id,
          title: r.title,
          description: r.description?.substring(0, 80) || "",
          time: r.cookingTimeMinutes,
          difficulty: r.difficulty,
        }));

        // NUEVO: Mostrar 6 recetas directamente de los 8 candidatos (ahorro de tokens)
        const firstBatchRecipes = top8Candidates.slice(0, 6); // Primeras 6 directamente
        const additionalRecipes = top8Candidates.slice(6, 8); // Últimas 2 para "ver más"

        // Generar solo respuesta conversacional con IA (sin selección de recetas)
        const aiResult = await generateRecipeMatching(
          {
            query: originalQuery, // Usar query original para mantener contexto
            ingredients: detectedIngredients,
            userPreferences,
          },
          aiCandidates,
        );

        // Store search history y increment counter solo para usuarios autenticados
        if (isAuthenticated && userId) {
          await storage.addSearchHistory({
            userId,
            query: originalQuery || null,
            detectedIngredients,
            filters: filters || null,
            resultCount: firstBatchRecipes.length,
          });

          await storage.incrementDailySearchCount(userId);
        }

        // Check which recipes are saved by the user (solo para usuarios autenticados)
        const recipesWithSavedStatus = await Promise.all(
          firstBatchRecipes.map(async (recipe) => {
            if (!recipe) return null;
            return {
              ...recipe,
              isSaved:
                isAuthenticated && userId
                  ? await storage.isRecipeSaved(userId, recipe.id)
                  : false,
            };
          }),
        );

        // Save chat message for both authenticated and guest users
        const sessionId =
          req.query.sessionId ||
          req.sessionID ||
          req.headers["x-session-id"] ||
          "guest-" + Date.now();

        const chatMessage = {
          userId: isAuthenticated && userId ? userId : null,
          sessionId: isAuthenticated ? null : sessionId,
          userMessage:
            originalQuery ||
            `Imagen enviada con ingredientes: ${detectedIngredients.join(", ")}`,
          aiResponse: aiResult.briefResponse,
          messageType: imageFiles && imageFiles.length > 0 ? "image" : "text",
          imageUrl: null, // We don't store images for now
          detectedIngredients: detectedIngredients,
          recipeResults: recipesWithSavedStatus, // Store the recipes that were shown
          remainingRecipeIds: additionalRecipes.map((r) => r.id), // Para "ver más"
        };

        await storage.saveChatMessage(chatMessage);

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
          return res
            .status(400)
            .json({ message: "Invalid request data", errors: error.errors });
        }
        res.status(500).json({ message: "Search failed" });
      }
    },
  );

  // Get recipes by IDs (for "Ver más" functionality)
  app.post(
    "/api/recipes/by-ids",
    optionalAuth,
    async (req: any, res) => {
      try {
        const isAuthenticated = !!req.user;
        const userId = isAuthenticated ? req.user.id : null;
        const { recipeIds } = req.body;

        if (!recipeIds || !Array.isArray(recipeIds)) {
          return res.status(400).json({ message: "Recipe IDs are required" });
        }

        const recipes = await storage.getRecipesByIds(recipeIds);

        // Check which recipes are saved by the user (only for authenticated users)
        const recipesWithSavedStatus = await Promise.all(
          recipes.map(async (recipe) => ({
            ...recipe,
            isSaved:
              isAuthenticated && userId
                ? await storage.isRecipeSaved(userId, recipe.id)
                : false,
          })),
        );

        res.json({ recipes: recipesWithSavedStatus });
      } catch (error) {
        console.error("Get recipes by IDs error:", error);
        res.status(500).json({ message: "Failed to get recipes" });
      }
    },
  );

  // Load more recipes (pagination)
  app.post("/api/search/more", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { query, filters, detectedIngredients, offset = 5 } = req.body;

      const searchFilters = {
        ...filters,
        ingredients: detectedIngredients,
        limit: 5,
        offset,
      };

      const recipes = await storage.searchRecipes(
        query || "",
        detectedIngredients,
        searchFilters,
      );

      // Check which recipes are saved by the user
      const recipesWithSavedStatus = await Promise.all(
        recipes.map(async (recipe) => ({
          ...recipe,
          isSaved: await storage.isRecipeSaved(userId, recipe.id),
        })),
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
  app.post(
    "/api/recipes/:id/save",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const recipeId = req.params.id;

        await storage.saveRecipe(userId, recipeId);
        res.json({ success: true });
      } catch (error) {
        console.error("Save recipe error:", error);
        res.status(500).json({ message: "Failed to save recipe" });
      }
    },
  );

  app.delete(
    "/api/recipes/:id/save",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const recipeId = req.params.id;

        await storage.unsaveRecipe(userId, recipeId);
        res.json({ success: true });
      } catch (error) {
        console.error("Unsave recipe error:", error);
        res.status(500).json({ message: "Failed to unsave recipe" });
      }
    },
  );

  // Get saved recipes
  app.get("/api/recipes/saved", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const savedRecipes = await storage.getUserSavedRecipes(userId);

      const recipesWithSavedStatus = savedRecipes.map((recipe) => ({
        ...recipe,
        isSaved: true,
      }));

      res.json(recipesWithSavedStatus);
    } catch (error) {
      console.error("Get saved recipes error:", error);
      res.status(500).json({ message: "Failed to get saved recipes" });
    }
  });

  // Simple in-memory cache for Pexels images
  const imageCache = new Map();
  const CACHE_DURATION = 1000 * 60 * 60 * 24; // 24 hours
  let lastRequestTime = 0;
  const MIN_REQUEST_INTERVAL = 200; // 200ms between requests

  // Pexels image search endpoint with caching and rate limiting
  app.get("/api/images/search", async (req: any, res) => {
    try {
      const { query, per_page = 1 } = req.query;

      if (!query) {
        return res.status(400).json({ message: "Query parameter is required" });
      }

      // Check cache first
      const cacheKey = query.toLowerCase();
      const cached = imageCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return res.json(cached.data);
      }

      const pexelsApiKey = process.env.PEXELS_API_KEY;
      if (!pexelsApiKey) {
        return res
          .status(500)
          .json({ message: "Pexels API key not configured" });
      }

      // Rate limiting: wait if needed
      const now = Date.now();
      const timeSinceLastRequest = now - lastRequestTime;
      if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest),
        );
      }
      lastRequestTime = Date.now();

      // Search for food-related images using Pexels API
      const searchQuery = `${query} food recipe cooking dish`;
      const pexelsResponse = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(searchQuery)}&per_page=${per_page}`,
        {
          headers: {
            Authorization: pexelsApiKey,
          },
        },
      );

      if (!pexelsResponse.ok) {
        throw new Error(`Pexels API error: ${pexelsResponse.status}`);
      }

      const data = await pexelsResponse.json();

      // Return the first image if available
      let responseData;
      if (data.photos && data.photos.length > 0) {
        const photo = data.photos[0];
        responseData = {
          imageUrl: photo.src.medium, // Medium size for web display
          alt: photo.alt || `${query} recipe`,
          photographer: photo.photographer,
          photographerUrl: photo.photographer_url,
          pexelsUrl: photo.url,
        };
      } else {
        responseData = {
          imageUrl: null,
          alt: `${query} recipe`,
          message: "No images found",
        };
      }

      // Cache the result
      imageCache.set(cacheKey, {
        data: responseData,
        timestamp: Date.now(),
      });

      res.json(responseData);
    } catch (error: any) {
      console.error("Pexels image search error:", error);

      // If rate limited, return a default response
      if (error.message?.includes("429")) {
        // Return a generic food image URL or null
        return res.json({
          imageUrl: null,
          alt: `${req.query.query} recipe`,
          message: "Using default image due to rate limit",
        });
      }

      res.status(500).json({
        imageUrl: null,
        message: "Failed to fetch image",
      });
    }
  });

  // IMAGES ENDPOINT - Serve images from Replit App Storage bucket
  app.get("/images/:filename", async (req, res) => {
    console.log("🖼️ [API] Image serving endpoint called");
    console.log("📋 [API] Request params:", req.params);

    try {
      const { filename } = req.params;

      console.log("🔍 [API] Processing filename:", filename);

      if (!filename) {
        console.error("❌ [API] No filename provided in request");
        return res.status(400).json({ error: "Filename is required" });
      }

      // Validate filename format
      if (typeof filename !== "string" || filename.trim().length === 0) {
        console.error("❌ [API] Invalid filename format:", filename);
        return res.status(400).json({ error: "Invalid filename format" });
      }

      console.log(
        "✅ [API] Filename validation passed, connecting to App Storage...",
      );

      // Connect to Replit App Storage
      const client = new Client();
      const filePath = `public/images/${filename}`;

      console.log("⚡ [API] Downloading file from bucket:", filePath);
      const startTime = Date.now();

      const stream = await client.downloadAsStream(filePath);

      const endTime = Date.now();
      console.log(`🎉 [API] Image stream created in ${endTime - startTime}ms`);

      // Set appropriate content type based on file extension
      const ext = filename.toLowerCase().split(".").pop();
      let contentType = "image/jpeg"; // default

      switch (ext) {
        case "png":
          contentType = "image/png";
          break;
        case "gif":
          contentType = "image/gif";
          break;
        case "webp":
          contentType = "image/webp";
          break;
        case "svg":
          contentType = "image/svg+xml";
          break;
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=31536000"); // Cache for 1 year

      // Handle stream errors
      stream.on("error", (streamError: any) => {
        console.error("❌ [API] Stream error:", streamError);
        if (!res.headersSent) {
          res.status(404).json({ error: "Image not found" });
        }
      });

      // Pipe the stream to response
      stream.pipe(res);
    } catch (error: any) {
      console.error("💥 [API] Error in image serving endpoint:");
      console.error("   - Error type:", error.constructor.name);
      console.error("   - Error message:", error.message);
      console.error("   - Filename:", req.params.filename);
      console.error("   - Full error:", error);

      res.status(500).json({
        error: "Failed to serve image",
        filename: req.params.filename,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Collections
  app.get("/api/collections", isAuthenticated, async (req: any, res) => {
    try {
      const isAuthenticated = !!req.user;
      if (!isAuthenticated) {
        return res.json([]);
      }

      const userId = req.user.id;
      const collections = await storage.getUserCollections(userId);
      res.json(collections);
    } catch (error) {
      console.error("Get collections error:", error);
      res.status(500).json({ message: "Failed to get collections" });
    }
  });

  app.post("/api/collections", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const collectionData = collectionSchema.parse(req.body);

      // Check if user is trying to create a collaborative collection
      if (collectionData.isCollaborative) {
        const user = await storage.getUser(userId);
        if (!user?.isPremium) {
          return res.status(403).json({
            message: "Collaborative collections require a premium subscription",
            requiresPremium: true,
          });
        }
      }

      const collection = await storage.createCollection({
        ...collectionData,
        userId,
      });

      res.json(collection);
    } catch (error) {
      console.error("Create collection error:", error);
      if (error instanceof z.ZodError) {
        return res
          .status(400)
          .json({ message: "Invalid collection data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create collection" });
    }
  });

  app.delete(
    "/api/collections/:id",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const collectionId = req.params.id;

        // Verify user owns collection
        const collection = await storage.getCollectionById(collectionId);
        if (!collection) {
          return res.status(404).json({ message: "Collection not found" });
        }

        if (collection.userId !== userId) {
          return res
            .status(403)
            .json({ message: "Not authorized to delete this collection" });
        }

        await storage.deleteCollection(collectionId);
        res.json({ success: true });
      } catch (error) {
        console.error("Delete collection error:", error);
        res.status(500).json({ message: "Failed to delete collection" });
      }
    },
  );

  app.get(
    "/api/collections/:id/recipes",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const collectionId = req.params.id;

        // Verify user owns collection
        const collection = await storage.getCollectionById(collectionId);
        if (!collection || collection.userId !== userId) {
          return res.status(404).json({ message: "Collection not found" });
        }

        const recipes = await storage.getCollectionRecipes(collectionId);

        const recipesWithSavedStatus = await Promise.all(
          recipes.map(async (recipe) => ({
            ...recipe,
            isSaved: await storage.isRecipeSaved(userId, recipe.id),
          })),
        );

        res.json(recipesWithSavedStatus);
      } catch (error) {
        console.error("Get collection recipes error:", error);
        res.status(500).json({ message: "Failed to get collection recipes" });
      }
    },
  );

  app.post(
    "/api/collections/:id/recipes/:recipeId",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const collectionId = req.params.id;
        const recipeId = req.params.recipeId;

        // Verify user owns collection
        const collection = await storage.getCollectionById(collectionId);
        if (!collection || collection.userId !== userId) {
          return res.status(404).json({ message: "Collection not found" });
        }

        await storage.addRecipeToCollection(collectionId, recipeId);
        res.json({ success: true });
      } catch (error) {
        console.error("Add recipe to collection error:", error);
        res.status(500).json({ message: "Failed to add recipe to collection" });
      }
    },
  );

  // Weekly menu generation
  app.post("/api/weekly-menu", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { request } = weeklyMenuSchema.parse(req.body);

      // Get available recipes for menu generation
      const availableRecipes = await storage.getRecipes({ limit: 100 });

      const menuResult = await generateWeeklyMenu(
        request,
        {
          dietaryRestrictions: user.dietaryRestrictions || [],
          cookingStyle: user.cookingStyle || undefined,
          maxCookingTime: user.maxCookingTime || undefined,
        },
        availableRecipes,
      );

      // Create collection for the weekly menu
      const collection = await storage.createCollection({
        name: menuResult.menuName,
        description: menuResult.description,
        userId,
        isWeeklyMenu: true,
      });

      // Add recipes to the collection
      for (const menuItem of menuResult.recipes) {
        await storage.addRecipeToCollection(collection.id, menuItem.recipeId);
      }

      res.json({
        collection,
        menu: menuResult,
      });
    } catch (error) {
      console.error("Weekly menu generation error:", error);
      if (error instanceof z.ZodError) {
        return res
          .status(400)
          .json({ message: "Invalid menu request", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to generate weekly menu" });
    }
  });

  // Get user stats
  app.get("/api/user/stats", optionalAuth, async (req: any, res) => {
    try {
      const isAuthenticated = !!req.user;
      if (!isAuthenticated) {
        return res.json({
          dailySearchCount: 0,
          maxDailySearches: 10,
          isPremium: false,
        });
      }

      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const today = new Date().toDateString();
      const lastSearchDate = user.lastSearchDate
        ? new Date(user.lastSearchDate).toDateString()
        : null;

      let dailySearchCount = user.dailySearchCount;
      if (lastSearchDate !== today) {
        dailySearchCount = 0;
      }

      res.json({
        dailySearchCount,
        maxDailySearches: user.isPremium ? 100 : 10,
        isPremium: user.isPremium,
      });
    } catch (error) {
      console.error("Get user stats error:", error);
      res.status(500).json({ message: "Failed to get user stats" });
    }
  });

  // Generate shopping list from recipes
  app.post(
    "/api/shopping-list/generate",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.id;
        const user = await storage.getUser(userId);

        if (!user?.isPremium) {
          return res.status(403).json({
            message: "Shopping list generation requires a premium subscription",
            requiresPremium: true,
          });
        }

        const { recipeIds, servings = 4 } = shoppingListSchema.parse(req.body);

        // Get recipe details
        const recipes = await Promise.all(
          recipeIds.map((id) => storage.getRecipeById(id)),
        );

        const validRecipes = recipes.filter((recipe) => recipe !== undefined);

        if (validRecipes.length === 0) {
          return res.status(400).json({ message: "No valid recipes found" });
        }

        const shoppingList = await generateShoppingList(validRecipes, servings);

        res.json(shoppingList);
      } catch (error) {
        console.error("Shopping list generation error:", error);
        if (error instanceof z.ZodError) {
          return res.status(400).json({
            message: "Invalid shopping list request",
            errors: error.errors,
          });
        }
        res.status(500).json({ message: "Failed to generate shopping list" });
      }
    },
  );

  // Get chat message history - For both authenticated and guest users
  app.get("/api/chat/messages", optionalAuth, async (req: any, res) => {
    try {
      const isAuthenticated = !!req.user;
      const userId = isAuthenticated ? req.user.id : null;
      const sessionId =
        req.query.sessionId || req.sessionID || req.headers["x-session-id"];

      const limit = parseInt(req.query.limit as string) || 20;
      const messages = await storage.getUserChatMessages(
        userId,
        sessionId,
        limit,
      );

      // Return messages in reverse chronological order (most recent first)
      res.json(messages.reverse());
    } catch (error) {
      console.error("Chat messages error:", error);
      res.status(500).json({ message: "Failed to get chat messages" });
    }
  });

  // ======================
  // CHALLENGES ROUTES
  // ======================

  // Get active challenges
  app.get("/api/challenges", async (req, res) => {
    try {
      const activeChallenges = await storage.getActiveChallenges();
      return res.json(activeChallenges);
    } catch (error: any) {
      console.error("Error fetching challenges:", error);
      return res.status(500).json({ message: "Error fetching challenges" });
    }
  });

  // Get user's challenges with progress
  app.get("/api/challenges/user", optionalAuth, async (req: any, res) => {
    try {
      const isAuthenticated = !!req.user;
      
      if (!isAuthenticated) {
        return res.json([]);
      }

      const userId = req.user.id;
      const userChallenges = await storage.getUserChallenges(userId);

      // Also get active challenges not started yet
      const activeChallenges = await storage.getActiveChallenges();
      const startedChallengeIds = new Set(userChallenges.map((uc) => uc.challengeId));
      
      const notStartedChallenges = activeChallenges
        .filter((c) => !startedChallengeIds.has(c.id))
        .map((challenge) => ({
          challenge,
          currentProgress: 0,
          isCompleted: false,
          startedAt: null,
          completedAt: null,
        }));

      return res.json([...userChallenges, ...notStartedChallenges]);
    } catch (error: any) {
      console.error("Error fetching user challenges:", error);
      return res.status(500).json({ message: "Error fetching user challenges" });
    }
  });

  // Start a challenge
  app.post("/api/challenges/:challengeId/start", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { challengeId } = req.params;

      const userChallenge = await storage.startChallenge(userId, challengeId);
      return res.json(userChallenge);
    } catch (error: any) {
      console.error("Error starting challenge:", error);
      return res.status(500).json({ message: "Error starting challenge" });
    }
  });

  // Update challenge progress
  app.post("/api/challenges/:challengeId/progress", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { challengeId } = req.params;
      const { progress, metadata } = req.body;

      const userChallenge = await storage.updateChallengeProgress(
        userId,
        challengeId,
        progress,
        metadata
      );

      return res.json(userChallenge);
    } catch (error: any) {
      console.error("Error updating challenge progress:", error);
      return res.status(500).json({ message: "Error updating progress" });
    }
  });

  // Create a new challenge (admin only)
  app.post("/api/challenges", isAuthenticated, async (req: any, res) => {
    try {
      const {
        title,
        description,
        type,
        targetValue,
        rewardPoints,
        rewardBadge,
        startDate,
        endDate,
      } = req.body;

      const challenge = await storage.createChallenge({
        title,
        description,
        type,
        targetValue,
        rewardPoints,
        rewardBadge,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isActive: true,
      });

      return res.json(challenge);
    } catch (error: any) {
      console.error("Error creating challenge:", error);
      return res.status(500).json({ message: "Error creating challenge" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
