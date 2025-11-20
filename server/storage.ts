import {
  users,
  recipes,
  collections,
  collectionRecipes,
  savedRecipes,
  searchHistory,
  chatMessages,
  challenges,
  userChallenges,
  type User,
  type UpsertUser,
  type Recipe,
  type InsertRecipe,
  type Collection,
  type InsertCollection,
  type SavedRecipe,
  type SearchHistory,
  type InsertSearchHistory,
  type ChatMessage,
  type InsertChatMessage,
  type Challenge,
  type InsertChallenge,
  type UserChallenge,
  type InsertUserChallenge,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, sql, inArray, like, or, ilike, gt, gte, lt, lte } from "drizzle-orm";

export interface IStorage {
  // User operations (supports both Replit Auth, internal auth, and wallet auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByWalletAddress(walletAddress: string): Promise<User | undefined>;
  createInternalUser(user: { email: string; password: string }): Promise<User>;
  createUserWithWallet(walletAddress: string): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserPreferences(id: string, preferences: Partial<User>): Promise<User>;
  incrementDailySearchCount(id: string): Promise<void>;
  resetDailySearchCount(id: string): Promise<void>;

  // Recipe operations
  getTotalActiveRecipes(): Promise<number>;
  getRecipes(filters?: RecipeFilters): Promise<Recipe[]>;
  getRecipeById(id: string): Promise<Recipe | undefined>;
  getRecipesByIds(recipeIds: string[]): Promise<Recipe[]>;
  searchRecipes(query: string, ingredients?: string[], filters?: RecipeFilters): Promise<Recipe[]>;
  createRecipe(recipe: InsertRecipe): Promise<Recipe>;

  // Collection operations
  getUserCollections(userId: string): Promise<Collection[]>;
  getCollectionById(id: string): Promise<Collection | undefined>;
  createCollection(collection: InsertCollection): Promise<Collection>;
  addRecipeToCollection(collectionId: string, recipeId: string): Promise<void>;
  removeRecipeFromCollection(collectionId: string, recipeId: string): Promise<void>;
  getCollectionRecipes(collectionId: string): Promise<Recipe[]>;

  // Saved recipes operations
  saveRecipe(userId: string, recipeId: string): Promise<void>;
  unsaveRecipe(userId: string, recipeId: string): Promise<void>;
  getUserSavedRecipes(userId: string): Promise<Recipe[]>;
  isRecipeSaved(userId: string, recipeId: string): Promise<boolean>;

  // Search history operations
  addSearchHistory(searchHistory: InsertSearchHistory): Promise<void>;
  getUserSearchHistory(userId: string, limit?: number): Promise<SearchHistory[]>;

  // Chat message operations
  saveChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getUserChatMessages(userId: string | null, sessionId?: string, limit?: number): Promise<ChatMessage[]>;
  getLastChatMessage(userId?: string | null, sessionId?: string | null): Promise<ChatMessage | null>;

  // Challenge operations
  getActiveChallenges(): Promise<Challenge[]>;
  getChallengeById(id: string): Promise<Challenge | undefined>;
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;
  
  // User challenge operations
  getUserChallenges(userId: string): Promise<(UserChallenge & { challenge: Challenge })[]>;
  getUserChallengeProgress(userId: string, challengeId: string): Promise<UserChallenge | undefined>;
  startChallenge(userId: string, challengeId: string): Promise<UserChallenge>;
  updateChallengeProgress(userId: string, challengeId: string, progress: number, metadata?: any): Promise<UserChallenge>;
  completeChallenge(userId: string, challengeId: string): Promise<UserChallenge>;
}

export interface RecipeFilters {
  timeRange?: string; // "lte_10", "lte_15", "min_16_30", "min_31_45", "gt_45"
  difficulty?: string;
  dietaryRestrictions?: string[];
  tags?: string[];
  ingredients?: string[];
  limit?: number;
  offset?: number;
}

// Helper function to safely handle OR conditions
function safeOr(...conds: any[]): any | undefined {
  if (conds.length === 0) return undefined;
  if (conds.length === 1) return conds[0];
  return or(...conds);
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByWalletAddress(walletAddress: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.walletAddress, walletAddress));
    return user;
  }

  async createUserWithWallet(walletAddress: string): Promise<User> {
    const [user] = await db.insert(users).values({
      walletAddress,
      email: null,
      firstName: null,
      lastName: null,
    }).returning();
    return user;
  }

  async createInternalUser(userData: { email: string; password: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        email: userData.email,
        password: userData.password,
      })
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // First check if user exists by email (most reliable)
    const existingByEmail = userData.email ? 
      await this.getUserByEmail(userData.email) : null;
    
    if (existingByEmail) {
      // User exists - update ONLY safe fields, NEVER the ID
      const updateData: Partial<User> = {
        updatedAt: new Date(),
      };
      
      // Only set defined fields to avoid nulling values
      if (userData.email !== undefined) updateData.email = userData.email;
      if (userData.firstName !== undefined) updateData.firstName = userData.firstName;
      if (userData.lastName !== undefined) updateData.lastName = userData.lastName;
      if (userData.profileImageUrl !== undefined) updateData.profileImageUrl = userData.profileImageUrl;
      if (userData.password !== undefined) updateData.password = userData.password;
      
      const [user] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, existingByEmail.id))
        .returning();
      return user;
    }
    
    // Check if user exists by ID
    const existingById = userData.id ? 
      await this.getUser(userData.id) : null;
    
    if (existingById) {
      // User exists by ID - update safe fields only
      const updateData: Partial<User> = {
        updatedAt: new Date(),
      };
      
      if (userData.email !== undefined) updateData.email = userData.email;
      if (userData.firstName !== undefined) updateData.firstName = userData.firstName;
      if (userData.lastName !== undefined) updateData.lastName = userData.lastName;
      if (userData.profileImageUrl !== undefined) updateData.profileImageUrl = userData.profileImageUrl;
      if (userData.password !== undefined) updateData.password = userData.password;
      
      const [user] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, existingById.id))
        .returning();
      return user;
    }
    
    // User doesn't exist - insert with atomic upsert on email conflict
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          firstName: sql`EXCLUDED.first_name`,
          lastName: sql`EXCLUDED.last_name`,
          profileImageUrl: sql`EXCLUDED.profile_image_url`,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserPreferences(id: string, preferences: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...preferences, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async incrementDailySearchCount(id: string): Promise<void> {
    await db
      .update(users)
      .set({
        dailySearchCount: sql`${users.dailySearchCount} + 1`,
        lastSearchDate: new Date(),
      })
      .where(eq(users.id, id));
  }

  async resetDailySearchCount(id: string): Promise<void> {
    await db
      .update(users)
      .set({
        dailySearchCount: 0,
        lastSearchDate: new Date(),
      })
      .where(eq(users.id, id));
  }

  // Recipe operations
  async getTotalActiveRecipes(): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(recipes)
      .where(eq(recipes.isActive, true));
    return result?.count || 0;
  }

  async getRecipes(filters?: RecipeFilters): Promise<Recipe[]> {
    let whereConditions = [eq(recipes.isActive, true)];

    if (filters?.timeRange) {
      switch (filters.timeRange) {
        case "lte_10":
          whereConditions.push(sql`${recipes.cookingTimeMinutes} <= 10`);
          break;
        case "lte_15":
          whereConditions.push(sql`${recipes.cookingTimeMinutes} > 10 AND ${recipes.cookingTimeMinutes} <= 15`);
          break;
        case "min_16_30":
          whereConditions.push(sql`${recipes.cookingTimeMinutes} >= 16 AND ${recipes.cookingTimeMinutes} <= 30`);
          break;
        case "min_31_45":
          whereConditions.push(sql`${recipes.cookingTimeMinutes} >= 31 AND ${recipes.cookingTimeMinutes} <= 45`);
          break;
        case "gt_45":
          whereConditions.push(sql`${recipes.cookingTimeMinutes} > 45`);
          break;
      }
    }

    if (filters?.difficulty) {
      whereConditions.push(eq(recipes.difficulty, filters.difficulty));
    }

    if (filters?.tags && filters.tags.length > 0) {
      // Convert JavaScript array to PostgreSQL array format
      const tagsArray = `{${filters.tags.map(tag => `"${tag.replace(/"/g, '\\"')}"`).join(',')}}`;
      whereConditions.push(sql`${recipes.tags} && ${tagsArray}::text[]`);
    }

    if (filters?.ingredients && filters.ingredients.length > 0) {
      // Buscar recetas que contengan CUALQUIERA de los ingredientes
      const ingredientConditions = filters.ingredients.map(ing => 
        sql`array_to_string(${recipes.ingredients}, ' ') ILIKE ${'%' + ing + '%'}`
      );
      const orCondition = safeOr(...ingredientConditions);
      if (orCondition) whereConditions.push(orCondition);
    }

    const baseQuery = db.select().from(recipes)
      .where(and(...whereConditions))
      .orderBy(desc(recipes.createdAt));

    const withLimit = filters?.limit ? baseQuery.limit(filters.limit) : baseQuery;
    const withOffset = filters?.offset ? withLimit.offset(filters.offset) : withLimit;

    return await withOffset;
  }

  async getRecipeById(id: string): Promise<Recipe | undefined> {
    const [recipe] = await db
      .select()
      .from(recipes)
      .where(and(eq(recipes.id, id), eq(recipes.isActive, true)));
    return recipe;
  }

  async getRecipesByIds(recipeIds: string[]): Promise<Recipe[]> {
    if (!recipeIds || recipeIds.length === 0) {
      return [];
    }
    
    return await db
      .select()
      .from(recipes)
      .where(and(inArray(recipes.id, recipeIds), eq(recipes.isActive, true)));
  }

  async searchRecipes(query: string, ingredients?: string[], filters?: RecipeFilters): Promise<Recipe[]> {
    // OPTIMIZADO: Usa idx_recipes_active desde el inicio
    let whereConditions = [eq(recipes.isActive, true)];

    // MEJORADO: Búsqueda más flexible e inteligente
    if (query && query.trim().length > 0) {
      const searchTerms = query.toLowerCase().split(' ').filter(t => t.length > 0);
      const searchConditions = [];
      
      // Búsqueda exacta en título y descripción
      searchConditions.push(ilike(recipes.title, `%${query}%`));
      searchConditions.push(ilike(recipes.description, `%${query}%`));
      
      // Búsqueda en JSONB categorizedTags - MÁS FLEXIBLE
      for (const term of searchTerms) {
        searchConditions.push(
          sql`${recipes.categorizedTags}::text ILIKE ${'%' + term + '%'}`
        );
      }
      
      // Búsqueda en array tags legacy
      searchConditions.push(
        sql`array_to_string(${recipes.tags}, ' ') ILIKE ${'%' + query + '%'}`
      );
      
      // Búsqueda en ingredientes también
      searchConditions.push(
        sql`array_to_string(${recipes.ingredients}, ' ') ILIKE ${'%' + query + '%'}`
      );
      
      const orCondition = safeOr(...searchConditions);
      if (orCondition) whereConditions.push(orCondition);
    }

    // ARREGLADO: Búsqueda de ingredientes con límites de palabra
    if (ingredients && ingredients.length > 0) {
      const ingredientConditions = ingredients.map(ing => {
        // Para palabras cortas como "res", usar límites de palabra para evitar falsos positivos
        if (ing.length <= 3) {
          // Buscar palabra completa usando regex con límites de palabra \y
          return sql`array_to_string(${recipes.ingredients}, ' ') ~* ${'\\y' + ing + '\\y'}`;
        } else {
          // Para palabras más largas, usar ILIKE normal
          return sql`array_to_string(${recipes.ingredients}, ' ') ILIKE ${'%' + ing + '%'}`;
        }
      });
      const orCondition = safeOr(...ingredientConditions);
      if (orCondition) whereConditions.push(orCondition);
    }

    // Filtros de tiempo (funcionan correctamente)
    if (filters?.timeRange) {
      switch (filters.timeRange) {
        case "lte_10":
          whereConditions.push(lte(recipes.cookingTimeMinutes, 10));
          break;
        case "lte_15":
          const condition1 = and(gt(recipes.cookingTimeMinutes, 10), lte(recipes.cookingTimeMinutes, 15));
          if (condition1) whereConditions.push(condition1);
          break;
        case "min_16_30":
          const condition2 = and(gte(recipes.cookingTimeMinutes, 16), lte(recipes.cookingTimeMinutes, 30));
          if (condition2) whereConditions.push(condition2);
          break;
        case "min_31_45":
          const condition3 = and(gte(recipes.cookingTimeMinutes, 31), lte(recipes.cookingTimeMinutes, 45));
          if (condition3) whereConditions.push(condition3);
          break;
        case "gt_45":
          whereConditions.push(gt(recipes.cookingTimeMinutes, 45));
          break;
      }
    }

    if (filters?.difficulty) {
      whereConditions.push(eq(recipes.difficulty, filters.difficulty));
    }

    // ARREGLADO: Filtrado de tags con formato PostgreSQL correcto
    if (filters?.tags && filters.tags.length > 0) {
      const pgTagsArray = `{${filters.tags.map(tag => `"${tag.replace(/"/g, '\\"')}"`).join(',')}}`;
      whereConditions.push(sql`${recipes.tags} && ${pgTagsArray}::text[]`);
    }

    const baseQuery = db
      .select()
      .from(recipes)
      .where(and(...whereConditions))
      .orderBy(desc(recipes.createdAt));

    const withLimit = filters?.limit ? baseQuery.limit(filters.limit) : baseQuery;
    const withOffset = filters?.offset ? withLimit.offset(filters.offset) : withLimit;
    
    return await withOffset;
  }

  async createRecipe(recipe: InsertRecipe): Promise<Recipe> {
    const [newRecipe] = await db
      .insert(recipes)
      .values(recipe)
      .returning();
    return newRecipe;
  }

  // Collection operations
  async getUserCollections(userId: string): Promise<Collection[]> {
    return await db
      .select()
      .from(collections)
      .where(eq(collections.userId, userId))
      .orderBy(desc(collections.updatedAt));
  }

  async getCollectionById(id: string): Promise<Collection | undefined> {
    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id));
    return collection;
  }

  async createCollection(collection: InsertCollection): Promise<Collection> {
    const [newCollection] = await db
      .insert(collections)
      .values(collection)
      .returning();
    return newCollection;
  }

  async deleteCollection(collectionId: string): Promise<void> {
    // Primero eliminar todas las recetas de la colección
    await db
      .delete(collectionRecipes)
      .where(eq(collectionRecipes.collectionId, collectionId));
    
    // Luego eliminar la colección
    await db
      .delete(collections)
      .where(eq(collections.id, collectionId));
  }

  async addRecipeToCollection(collectionId: string, recipeId: string): Promise<void> {
    await db
      .insert(collectionRecipes)
      .values({
        collectionId,
        recipeId,
      });
  }

  async removeRecipeFromCollection(collectionId: string, recipeId: string): Promise<void> {
    await db
      .delete(collectionRecipes)
      .where(
        and(
          eq(collectionRecipes.collectionId, collectionId),
          eq(collectionRecipes.recipeId, recipeId)
        )
      );
  }

  async getCollectionRecipes(collectionId: string): Promise<Recipe[]> {
    return await db
      .select({
        id: recipes.id,
        title: recipes.title,
        description: recipes.description,
        creatorName: recipes.creatorName,
        creatorInstagram: recipes.creatorInstagram,
        creatorTiktok: recipes.creatorTiktok,
        imageUrl: recipes.imageUrl,
        videoUrl: recipes.videoUrl,
        difficulty: recipes.difficulty,
        cookingTimeMinutes: recipes.cookingTimeMinutes,
        ingredients: recipes.ingredients,
        categorizedTags: recipes.categorizedTags,
        budget: recipes.budget,
        servings: recipes.servings,
        timeRange: recipes.timeRange,
        cuisine: recipes.cuisine,
        mealType: recipes.mealType,
        cookingMethod: recipes.cookingMethod,
        tags: recipes.tags,
        isActive: recipes.isActive,
        createdAt: recipes.createdAt,
      })
      .from(collectionRecipes)
      .innerJoin(recipes, eq(collectionRecipes.recipeId, recipes.id))
      .where(eq(collectionRecipes.collectionId, collectionId))
      .orderBy(desc(collectionRecipes.addedAt));
  }

  // Saved recipes operations
  async saveRecipe(userId: string, recipeId: string): Promise<void> {
    await db
      .insert(savedRecipes)
      .values({
        userId,
        recipeId,
      })
      .onConflictDoNothing();
  }

  async unsaveRecipe(userId: string, recipeId: string): Promise<void> {
    await db
      .delete(savedRecipes)
      .where(
        and(
          eq(savedRecipes.userId, userId),
          eq(savedRecipes.recipeId, recipeId)
        )
      );
  }

  async getUserSavedRecipes(userId: string): Promise<Recipe[]> {
    return await db
      .select({
        id: recipes.id,
        title: recipes.title,
        description: recipes.description,
        creatorName: recipes.creatorName,
        creatorInstagram: recipes.creatorInstagram,
        creatorTiktok: recipes.creatorTiktok,
        imageUrl: recipes.imageUrl,
        videoUrl: recipes.videoUrl,
        difficulty: recipes.difficulty,
        cookingTimeMinutes: recipes.cookingTimeMinutes,
        ingredients: recipes.ingredients,
        categorizedTags: recipes.categorizedTags,
        budget: recipes.budget,
        servings: recipes.servings,
        timeRange: recipes.timeRange,
        cuisine: recipes.cuisine,
        mealType: recipes.mealType,
        cookingMethod: recipes.cookingMethod,
        tags: recipes.tags,
        isActive: recipes.isActive,
        createdAt: recipes.createdAt,
      })
      .from(savedRecipes)
      .innerJoin(recipes, eq(savedRecipes.recipeId, recipes.id))
      .where(eq(savedRecipes.userId, userId))
      .orderBy(desc(savedRecipes.savedAt));
  }

  async isRecipeSaved(userId: string, recipeId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(savedRecipes)
      .where(
        and(
          eq(savedRecipes.userId, userId),
          eq(savedRecipes.recipeId, recipeId)
        )
      );
    return !!result;
  }

  // Search history operations
  async addSearchHistory(searchHistoryData: InsertSearchHistory): Promise<void> {
    await db
      .insert(searchHistory)
      .values(searchHistoryData);
  }

  async getUserSearchHistory(userId: string, limit = 10): Promise<SearchHistory[]> {
    return await db
      .select()
      .from(searchHistory)
      .where(eq(searchHistory.userId, userId))
      .orderBy(desc(searchHistory.searchedAt))
      .limit(limit);
  }

  // Chat message operations
  async saveChatMessage(messageData: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db
      .insert(chatMessages)
      .values(messageData)
      .returning();
    return message;
  }

  async getUserChatMessages(userId: string | null, sessionId?: string, limit = 10): Promise<ChatMessage[]> {
    // OPTIMIZADO: Consulta más rápida usando índices específicos
    if (userId) {
      // Usa idx_chat_user_time para authenticated users
      return await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.userId, userId))
        .orderBy(desc(chatMessages.createdAt))
        .limit(limit);
    } else if (sessionId) {
      // Usa idx_chat_session_time para guest users
      return await db
        .select()
        .from(chatMessages)
        .where(
          and(
            sql`${chatMessages.userId} IS NULL`,
            eq(chatMessages.sessionId, sessionId)
          )
        )
        .orderBy(desc(chatMessages.createdAt))
        .limit(limit);
    } else {
      return [];
    }
  }

  async getLastChatMessage(userId?: string | null, sessionId?: string | null): Promise<ChatMessage | null> {
    // OPTIMIZADO: Usa índices para consulta más rápida
    if (userId) {
      // Usa idx_chat_user_time
      const [message] = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.userId, userId))
        .orderBy(desc(chatMessages.createdAt))
        .limit(1);
      return message || null;
    } else if (sessionId) {
      // Usa idx_chat_session_time
      const [message] = await db
        .select()
        .from(chatMessages)
        .where(
          and(
            sql`${chatMessages.userId} IS NULL`,
            eq(chatMessages.sessionId, sessionId)
          )
        )
        .orderBy(desc(chatMessages.createdAt))
        .limit(1);
      return message || null;
    } else {
      return null;
    }
  }

  // Challenge operations
  async getActiveChallenges(): Promise<Challenge[]> {
    const now = new Date();
    return await db
      .select()
      .from(challenges)
      .where(
        and(
          eq(challenges.isActive, true),
          lte(challenges.startDate, now),
          gte(challenges.endDate, now)
        )
      )
      .orderBy(challenges.startDate);
  }

  async getChallengeById(id: string): Promise<Challenge | undefined> {
    const [challenge] = await db
      .select()
      .from(challenges)
      .where(eq(challenges.id, id));
    return challenge;
  }

  async createChallenge(challenge: InsertChallenge): Promise<Challenge> {
    const [newChallenge] = await db
      .insert(challenges)
      .values(challenge)
      .returning();
    return newChallenge;
  }

  // User challenge operations
  async getUserChallenges(userId: string): Promise<(UserChallenge & { challenge: Challenge })[]> {
    const userChallengesData = await db
      .select()
      .from(userChallenges)
      .leftJoin(challenges, eq(userChallenges.challengeId, challenges.id))
      .where(eq(userChallenges.userId, userId))
      .orderBy(desc(userChallenges.startedAt));

    return userChallengesData.map((row) => ({
      ...row.user_challenges,
      challenge: row.challenges!,
    }));
  }

  async getUserChallengeProgress(userId: string, challengeId: string): Promise<UserChallenge | undefined> {
    const [userChallenge] = await db
      .select()
      .from(userChallenges)
      .where(
        and(
          eq(userChallenges.userId, userId),
          eq(userChallenges.challengeId, challengeId)
        )
      );
    return userChallenge;
  }

  async startChallenge(userId: string, challengeId: string): Promise<UserChallenge> {
    // Check if already started
    const existing = await this.getUserChallengeProgress(userId, challengeId);
    if (existing) {
      return existing;
    }

    const [userChallenge] = await db
      .insert(userChallenges)
      .values({
        userId,
        challengeId,
        currentProgress: 0,
        isCompleted: false,
      })
      .returning();
    return userChallenge;
  }

  async updateChallengeProgress(
    userId: string,
    challengeId: string,
    progress: number,
    metadata?: any
  ): Promise<UserChallenge> {
    // Get challenge to check if it should be completed
    const challenge = await this.getChallengeById(challengeId);
    const shouldComplete = challenge && progress >= challenge.targetValue;

    const updateData: any = {
      currentProgress: progress,
      ...(metadata && { metadata }),
    };

    if (shouldComplete) {
      updateData.isCompleted = true;
      updateData.completedAt = new Date();
    }

    const [updated] = await db
      .update(userChallenges)
      .set(updateData)
      .where(
        and(
          eq(userChallenges.userId, userId),
          eq(userChallenges.challengeId, challengeId)
        )
      )
      .returning();

    return updated;
  }

  async completeChallenge(userId: string, challengeId: string): Promise<UserChallenge> {
    const [completed] = await db
      .update(userChallenges)
      .set({
        isCompleted: true,
        completedAt: new Date(),
      })
      .where(
        and(
          eq(userChallenges.userId, userId),
          eq(userChallenges.challengeId, challengeId)
        )
      )
      .returning();

    return completed;
  }
}

export const storage = new DatabaseStorage();
