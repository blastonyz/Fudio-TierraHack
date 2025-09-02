import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DetectedIngredient {
  name: string;
  confidence: number;
  normalized: string; // normalized slug for database matching
}

export async function detectIngredientsFromImages(imageBuffers: Buffer[]): Promise<string[]> {
  try {
    const systemPrompt = `You are an expert at identifying cooking ingredients from photos. 
Analyze the image(s) and return a JSON array of ingredient names in Spanish.
- Only identify clear, recognizable ingredients
- Normalize ingredient names (e.g., "tomates" -> "tomate", "cebollas" -> "cebolla")
- Maximum 12 ingredients per analysis
- Focus on main ingredients, not spices or condiments unless clearly visible
- Return common cooking names, not brand names
- If multiple photos show the same ingredient, don't duplicate it

Respond with JSON in this format: 
["tomate", "cebolla", "pollo", "arroz"]`;

    const contents = [];
    
    // Add all images to the content
    for (const buffer of imageBuffers) {
      contents.push({
        inlineData: {
          data: buffer.toString("base64"),
          mimeType: "image/jpeg",
        },
      });
    }
    
    contents.push(systemPrompt);

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-lite",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: contents,
    });

    const rawJson = response.text;
    if (rawJson) {
      const ingredients: string[] = JSON.parse(rawJson);
      // Deduplicate and limit to 12
      const uniqueIngredients = Array.from(new Set(ingredients)).slice(0, 12);
      return uniqueIngredients;
    }

    return [];
  } catch (error) {
    console.error("Failed to detect ingredients:", error);
    throw new Error(`Failed to detect ingredients: ${error}`);
  }
}

export async function normalizeIngredientSynonyms(ingredients: string[]): Promise<string[]> {
  try {
    const systemPrompt = `You are an expert at normalizing Spanish cooking ingredient names.
Given an array of ingredient names, normalize them to their canonical form for recipe matching.

Normalization rules:
- Convert to singular form (tomates -> tomate)
- Use common cooking names (zapallito/calabacín -> zucchini)
- Normalize brand names to generic (Philadelphia -> queso_blando)
- Convert to lowercase slugs with underscores (Aceite de Oliva -> aceite_de_oliva)
- Remove accents and special characters for slugs (ñ -> n)

Input: ${JSON.stringify(ingredients)}

Respond with JSON array of normalized ingredient slugs:`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: systemPrompt,
    });

    const rawJson = response.text;
    if (rawJson) {
      const normalized: string[] = JSON.parse(rawJson);
      return normalized;
    }

    return ingredients;
  } catch (error) {
    console.error("Failed to normalize ingredients:", error);
    return ingredients; // Return original if normalization fails
  }
}
