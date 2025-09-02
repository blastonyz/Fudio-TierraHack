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
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  password: varchar("password"), // For internal auth system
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
});

export const recipes = pgTable("recipes", {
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
  tags: text("tags").array().notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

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

export const savedRecipes = pgTable("saved_recipes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  recipeId: varchar("recipe_id").notNull().references(() => recipes.id),
  savedAt: timestamp("saved_at").defaultNow(),
});

export const searchHistory = pgTable("search_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  query: text("query"),
  detectedIngredients: text("detected_ingredients").array(),
  filters: jsonb("filters"),
  resultCount: integer("result_count"),
  searchedAt: timestamp("searched_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id), // Null for guest users
  sessionId: varchar("session_id"), // For guest users tracking
  userMessage: text("user_message").notNull(),
  aiResponse: text("ai_response").notNull(),
  messageType: varchar("message_type").notNull().default('text'), // 'text' or 'image'
  imageUrl: text("image_url"), // For image uploads
  detectedIngredients: text("detected_ingredients").array(),
  recipeResults: jsonb("recipe_results"), // Store the recipes that were shown
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  collections: many(collections),
  savedRecipes: many(savedRecipes),
  searchHistory: many(searchHistory),
  chatMessages: many(chatMessages),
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

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type InsertRecipe = z.infer<typeof insertRecipeSchema>;
export type Collection = typeof collections.$inferSelect;
export type InsertCollection = z.infer<typeof insertCollectionSchema>;
export type SavedRecipe = typeof savedRecipes.$inferSelect;
export type SearchHistory = typeof searchHistory.$inferSelect;
export type InsertSearchHistory = z.infer<typeof insertSearchHistorySchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
