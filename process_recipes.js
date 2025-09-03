import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { storage } from './server/storage.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to extract video thumbnail - Instagram URLs include thumbnail extraction
function extractThumbnailFromVideoUrl(videoUrl) {
  try {
    // For Instagram video URLs, we can often get a thumbnail by modifying the URL
    // but for now, we'll use the video URL as imageUrl since it contains visual data
    // In a real implementation, you'd use ffmpeg or similar to extract the first frame
    
    // For now, let's use a placeholder or try to extract from the URL pattern
    if (videoUrl.includes('instagram.fphl1-1.fna.fbcdn.net')) {
      // Instagram video URLs often have corresponding image URLs
      // We'll use the video URL for now and handle thumbnail extraction separately
      return videoUrl.replace(/\.mp4.*$/, '_thumbnail.jpg');
    }
    
    return videoUrl; // fallback to video URL
  } catch (error) {
    console.error('Error extracting thumbnail:', error);
    return videoUrl;
  }
}

// Function to transform enriched recipe to our database schema
function transformRecipe(recipeData) {
  const { original, enriched } = recipeData;
  
  // Get video URL for image extraction
  const videoUrl = original.videos_duration?.[0]?.url || '';
  const imageUrl = extractThumbnailFromVideoUrl(videoUrl);
  
  // Map enriched data to our schema
  const transformed = {
    title: enriched.title || 'Sin título',
    description: enriched.description || '',
    creatorName: enriched.creatorName || 'Desconocido',
    creatorInstagram: enriched.creatorInstagram || '',
    creatorTiktok: enriched.creatorTiktok === 'none' ? '' : (enriched.creatorTiktok || ''),
    imageUrl: imageUrl,
    videoUrl: videoUrl,
    difficulty: enriched.difficulty || 'media',
    cookingTimeMinutes: enriched.cookingTimeMinutes || 30,
    ingredients: enriched.ingredients || [],
    categorizedTags: enriched.categorizedTags || {},
    budget: enriched.budget || 'medio',
    servings: enriched.servings || 'para_2',
    timeRange: enriched.timeRange || 'min_16_30',
    cuisine: enriched.cuisine || 'general',
    mealType: enriched.mealType || 'plato_principal',
    cookingMethod: enriched.cookingMethod || 'variado',
    tags: enriched.tags || [],
    isActive: true
  };
  
  return transformed;
}

async function processRecipes() {
  try {
    console.log('🍳 Loading recipes from JSON file...');
    
    // Read the JSON file
    const jsonPath = path.join(__dirname, 'attached_assets', 'enriched_recipes_production_1756930101799.json');
    const rawData = fs.readFileSync(jsonPath, 'utf8');
    const data = JSON.parse(rawData);
    
    console.log(`📊 Found ${data.metadata.totalRecipes} total recipes`);
    
    // Filter for recipes that have enriched data
    const enrichedRecipes = data.recipes.filter(recipe => recipe.enriched && recipe.status === 'success');
    
    console.log(`✨ Processing ${enrichedRecipes.length} enriched recipes...`);
    
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    for (const recipeData of enrichedRecipes) {
      try {
        const transformedRecipe = transformRecipe(recipeData);
        
        console.log(`📝 Processing: ${transformedRecipe.title}`);
        
        // Check if recipe already exists by title and creator
        const existingRecipes = await storage.getRecipes({});
        const exists = existingRecipes.some(r => 
          r.title === transformedRecipe.title && 
          r.creatorName === transformedRecipe.creatorName
        );
        
        if (exists) {
          console.log(`⚠️  Recipe "${transformedRecipe.title}" by ${transformedRecipe.creatorName} already exists, skipping...`);
          continue;
        }
        
        // Insert the recipe
        await storage.createRecipe(transformedRecipe);
        successCount++;
        console.log(`✅ Successfully added: ${transformedRecipe.title}`);
        
      } catch (error) {
        errorCount++;
        const errorMessage = `Error processing recipe "${recipeData.enriched?.title || 'Unknown'}": ${error.message}`;
        errors.push(errorMessage);
        console.error(`❌ ${errorMessage}`);
      }
    }
    
    console.log(`\n🎉 Processing complete!`);
    console.log(`✅ Successfully processed: ${successCount} recipes`);
    console.log(`❌ Errors: ${errorCount} recipes`);
    
    if (errors.length > 0) {
      console.log(`\n🔍 Error details:`);
      errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
    }
    
    return {
      success: successCount,
      errors: errorCount,
      errorDetails: errors
    };
    
  } catch (error) {
    console.error('❌ Fatal error during processing:', error);
    throw error;
  }
}

// Run the processing
if (import.meta.url === `file://${process.argv[1]}`) {
  processRecipes()
    .then(result => {
      console.log('\n📋 Final Results:', result);
      process.exit(0);
    })
    .catch(error => {
      console.error('💥 Processing failed:', error);
      process.exit(1);
    });
}

export { processRecipes, transformRecipe };