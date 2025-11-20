import { sql, relations } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  integer,
  boolean,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (supports both internal auth and Replit Auth)
export const users = pgTable(
  "users",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    email: varchar("email").unique(),
    password: varchar("password"), // For internal auth system
    walletAddress: varchar("wallet_address").unique(), // For Web3 wallet auth
    firstName: varchar("first_name"),
    lastName: varchar("last_name"),
    profileImageUrl: varchar("profile_image_url"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
    // User preferences
    dietaryRestrictions: text("dietary_restrictions").array().default(sql`'{}'::text[]`),
    allergies: text("allergies").array().default(sql`'{}'::text[]`),
    cookingStyle: varchar("cooking_style"), // saludable, economico, rapido
    maxCookingTime: integer("max_cooking_time").default(30),
    prefersFewUtensils: boolean("prefers_few_utensils").default(false),
    // Usage tracking
    dailySearchCount: integer("daily_search_count").default(0),
    lastSearchDate: timestamp("last_search_date"),
    isPremium: boolean("is_premium").default(false),
  },
  (table) => [
    index("idx_users_email").on(table.email), // Para getUserByEmail
    index("idx_users_daily_search").on(table.dailySearchCount, table.lastSearchDate), // Para stats
  ],
);

export const recipes = pgTable(
  "recipes",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    title: text("title").notNull(),
    description: text("description"),
    creatorName: text("creator_name").notNull(),
    creatorInstagram: text("creator_instagram"),
    creatorTiktok: text("creator_tiktok"),
    imageUrl: text("image_url").notNull(),
    videoUrl: text("video_url").notNull(),
    difficulty: varchar("difficulty").notNull(), // muy_facil, facil, media, avanzada
    cookingTimeMinutes: integer("cooking_time_minutes").notNull(),
    ingredients: text("ingredients").array().notNull(),
    // Estructura mejorada de tags categorizados
    categorizedTags: jsonb("categorized_tags").default(sql`'{}'::jsonb`),
    // Campos específicos para filtros rápidos
    budget: varchar("budget"), // economico, medio, premium
    servings: varchar("servings"), // para_1, para_2, para_3_4, para_5_plus, vianda, para_eventos
    timeRange: varchar("time_range"), // lte_10, lte_15, min_16_30, min_31_45, gt_45
    cuisine: varchar("cuisine"), // argentina, mexicana, italiana, etc.
    mealType: varchar("meal_type"), // desayuno, almuerzo, cena, snack, etc.
    cookingMethod: varchar("cooking_method"), // horno, sarten, plancha, etc.
    // Tags legacy (mantener por compatibilidad)
    tags: text("tags").array().default(sql`'{}'::text[]`),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("idx_recipes_active").on(table.isActive), // Para filtrar activas
    index("idx_recipes_search").on(table.title, table.difficulty, table.timeRange), // Para búsquedas
    index("idx_recipes_ingredients").on(table.ingredients), // Para búsqueda por ingredientes
    index("idx_recipes_creator").on(table.creatorName), // Para tu boost +15
  ],
);

export const collections = pgTable("collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  userId: varchar("user_id").notNull().references(() => users.id),
  isCollaborative: boolean("is_collaborative").default(false),
  isWeeklyMenu: boolean("is_weekly_menu").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const collectionRecipes = pgTable("collection_recipes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  collectionId: varchar("collection_id").notNull().references(() => collections.id),
  recipeId: varchar("recipe_id").notNull().references(() => recipes.id),
  addedAt: timestamp("added_at").defaultNow(),
});

export const savedRecipes = pgTable(
  "saved_recipes",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id),
    recipeId: varchar("recipe_id").notNull().references(() => recipes.id),
    savedAt: timestamp("saved_at").defaultNow(),
  },
  (table) => [
    index("idx_saved_user_recipe").on(table.userId, table.recipeId), // Para isRecipeSaved
    index("idx_saved_user_time").on(table.userId, table.savedAt.desc()), // Para getUserSavedRecipes
  ],
);

export const searchHistory = pgTable("search_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  query: text("query"),
  detectedIngredients: text("detected_ingredients").array(),
  filters: jsonb("filters"),
  resultCount: integer("result_count"),
  searchedAt: timestamp("searched_at").defaultNow(),
});

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id), // Null for guest users
    sessionId: varchar("session_id"), // For guest users tracking
    userMessage: text("user_message").notNull(),
    aiResponse: text("ai_response").notNull(),
    messageType: varchar("message_type").notNull().default('text'), // 'text' or 'image'
    imageUrl: text("image_url"), // For image uploads
    detectedIngredients: text("detected_ingredients").array(),
    recipeResults: jsonb("recipe_results"), // Store the recipes that were shown
    remainingRecipeIds: text("remaining_recipe_ids").array(), // Para "ver más"
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("idx_chat_user_time").on(table.userId, table.createdAt), // Para getUserChatMessages
    index("idx_chat_session_time").on(table.sessionId, table.createdAt), // Para guest users
    index("idx_chat_created_desc").on(table.createdAt.desc()), // Para ordenamiento
  ],
);

// Weekly challenges table
export const challenges = pgTable(
  "challenges",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    title: text("title").notNull(),
    description: text("description").notNull(),
    type: varchar("type").notNull(), // 'cook_recipes', 'try_new', 'consecutive_days', 'use_ingredients', 'save_recipes'
    targetValue: integer("target_value").notNull(), // Número objetivo (ej: cocinar 5 recetas)
    rewardPoints: integer("reward_points").notNull().default(100),
    rewardBadge: varchar("reward_badge"), // Nombre del badge/insignia
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("idx_challenges_active").on(table.isActive, table.startDate, table.endDate),
  ],
);

// User challenges progress table
export const userChallenges = pgTable(
  "user_challenges",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
    challengeId: varchar("challenge_id").notNull().references(() => challenges.id, { onDelete: 'cascade' }),
    currentProgress: integer("current_progress").notNull().default(0),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedAt: timestamp("completed_at"),
    startedAt: timestamp("started_at").defaultNow(),
    metadata: jsonb("metadata"), // Para guardar datos adicionales como recetas cocinadas, días consecutivos, etc.
  },
  (table) => [
    index("idx_user_challenges_user").on(table.userId),
    index("idx_user_challenges_challenge").on(table.challengeId),
    index("idx_user_challenges_completed").on(table.userId, table.isCompleted),
  ],
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  collections: many(collections),
  savedRecipes: many(savedRecipes),
  searchHistory: many(searchHistory),
  chatMessages: many(chatMessages),
  userChallenges: many(userChallenges),
}));

export const recipesRelations = relations(recipes, ({ many }) => ({
  collectionRecipes: many(collectionRecipes),
  savedRecipes: many(savedRecipes),
}));

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  user: one(users, {
    fields: [collections.userId],
    references: [users.id],
  }),
  collectionRecipes: many(collectionRecipes),
}));

export const collectionRecipesRelations = relations(collectionRecipes, ({ one }) => ({
  collection: one(collections, {
    fields: [collectionRecipes.collectionId],
    references: [collections.id],
  }),
  recipe: one(recipes, {
    fields: [collectionRecipes.recipeId],
    references: [recipes.id],
  }),
}));

export const savedRecipesRelations = relations(savedRecipes, ({ one }) => ({
  user: one(users, {
    fields: [savedRecipes.userId],
    references: [users.id],
  }),
  recipe: one(recipes, {
    fields: [savedRecipes.recipeId],
    references: [recipes.id],
  }),
}));

export const challengesRelations = relations(challenges, ({ many }) => ({
  userChallenges: many(userChallenges),
}));

export const userChallengesRelations = relations(userChallenges, ({ one }) => ({
  user: one(users, {
    fields: [userChallenges.userId],
    references: [users.id],
  }),
  challenge: one(challenges, {
    fields: [userChallenges.challengeId],
    references: [challenges.id],
  }),
}));

export const searchHistoryRelations = relations(searchHistory, ({ one }) => ({
  user: one(users, {
    fields: [searchHistory.userId],
    references: [users.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRecipeSchema = createInsertSchema(recipes).omit({
  id: true,
  createdAt: true,
});

export const insertCollectionSchema = createInsertSchema(collections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSearchHistorySchema = createInsertSchema(searchHistory).omit({
  id: true,
  searchedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

// Tipo para tags categorizados
export const CategorizedTagsSchema = z.object({
  intencion_estilo: z.array(z.enum([
    "saludable", "rapido", "economico", "facil", "para_principiantes",
    "alto_en_proteina", "bajo_en_calorias", "alto_en_fibra",
    "comfort_food", "gourmet", "meal_prep", "aprovechar_sobras"
  ])).optional(),
  momento: z.array(z.enum([
    "desayuno", "brunch", "almuerzo", "merienda", "cena",
    "snack", "postre", "bebida", "smoothie", "sopa",
    "ensalada", "sandwich", "bowl"
  ])).optional(),
  cocina: z.array(z.enum([
    "argentina", "mexicana", "peruana", "italiana", "espanola",
    "francesa", "estadounidense", "japonesa", "china", "india",
    "thai", "arabe", "mediterranea", "brasilena", "saltena",
    "portena", "patagonica", "noroeste_argentino"
  ])).optional(),
  metodo: z.array(z.enum([
    "horno", "sarten", "olla", "parrilla", "plancha",
    "wok", "vapor", "microondas", "freidora_de_aire",
    "olla_lenta", "olla_a_presion", "sin_coccion",
    "sous_vide", "licuadora"
  ])).optional(),
  tiempo: z.array(z.enum([
    "lte_10", "lte_15", "min_16_30", "min_31_45", "gt_45"
  ])).optional(),
  dificultad: z.array(z.enum([
    "muy_facil", "facil", "media", "avanzada"
  ])).optional(),
  presupuesto: z.array(z.enum([
    "economico", "medio", "premium"
  ])).optional(),
  porciones: z.array(z.enum([
    "para_1", "para_2", "para_3_4", "para_5_plus", "vianda", "para_eventos"
  ])).optional(),
  dietas: z.array(z.enum([
    "vegano", "vegetariano", "pescetariano", "flexitariano",
    "keto", "low_carb", "mediterranea", "sin_azucar_anadida", "bajo_en_sodio"
  ])).optional(),
  restricciones: z.array(z.enum([
    "sin_gluten", "sin_lactosa", "sin_huevo", "sin_soja",
    "sin_frutos_secos", "sin_mariscos", "sin_pescado", "sin_sesamo"
  ])).optional(),
  proteina: z.array(z.enum([
    "pollo", "carne_vacuna", "cerdo", "pavo", "cordero",
    "pescado_blanco", "salmon", "mariscos", "huevo",
    "tofu", "tempeh", "legumbres"
  ])).optional(),
  base: z.array(z.enum([
    "arroz", "pasta", "fideos", "quinoa", "cuscus",
    "avena", "pan", "tortillas", "papas", "batata"
  ])).optional(),
  verduras_frutas: z.array(z.enum([
    "tomate", "cebolla", "ajo", "zanahoria", "calabaza",
    "berenjena", "zucchini", "brocoli", "coliflor",
    "hojas_verdes", "pimiento", "maiz", "palta",
    "banana", "manzana", "frutos_rojos"
  ])).optional(),
  lacteos: z.array(z.enum([
    "leche", "yogur", "crema", "queso_blando",
    "queso_duro", "ricotta", "mozzarella"
  ])).optional(),
  grasas_salsas: z.array(z.enum([
    "aceite_de_oliva", "manteca", "mayonesa", "salsa_de_tomate",
    "soja_sillao", "pesto", "vinagreta", "mani_peanut_butter"
  ])).optional(),
  sabor: z.array(z.enum([
    "picante", "dulce", "salado", "agridulce",
    "umami", "ahumado", "citrico", "herbal"
  ])).optional(),
  textura: z.array(z.enum([
    "cremoso", "crujiente", "jugoso", "esponjoso"
  ])).optional(),
  ocasion: z.array(z.enum([
    "entre_semana", "asado", "picnic", "cumpleanos",
    "navidad", "pascua", "date_night", "post_entreno",
    "para_ninos", "para_estudiantes"
  ])).optional()
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type CategorizedTags = z.infer<typeof CategorizedTagsSchema>;
export type InsertRecipe = z.infer<typeof insertRecipeSchema>;
export type Collection = typeof collections.$inferSelect;
export type InsertCollection = z.infer<typeof insertCollectionSchema>;
export type SavedRecipe = typeof savedRecipes.$inferSelect;
export type SearchHistory = typeof searchHistory.$inferSelect;
export type InsertSearchHistory = z.infer<typeof insertSearchHistorySchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type Challenge = typeof challenges.$inferSelect;
export type InsertChallenge = typeof challenges.$inferInsert;
export type UserChallenge = typeof userChallenges.$inferSelect;
export type InsertUserChallenge = typeof userChallenges.$inferInsert;
