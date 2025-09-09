// @ts-ignore - InstagramDownloader types
import InstagramDownloader from "@xncn/instadownloader";

/**
 * Service for getting Instagram media thumbnails using @xncn/instadownloader
 */

export async function getInstagramThumbnail(instagramUrl) {
  console.log('🔍 [Instagram Service] Starting thumbnail extraction...');
  console.log('📍 [Instagram Service] URL received:', instagramUrl);
  
  try {
    // Validate URL format
    if (!instagramUrl || typeof instagramUrl !== 'string') {
      console.error('❌ [Instagram Service] Invalid URL provided:', instagramUrl);
      throw new Error('Invalid Instagram URL provided');
    }
    
    // Log the attempt
    console.log('⚡ [Instagram Service] Calling InstagramDownloader with:');
    console.log('   - URL:', instagramUrl);
    console.log('   - Retry count: 2');
    
    // Call the Instagram downloader
    const startTime = Date.now();
    
    // Try different ways to call the downloader
    let data;
    try {
      console.log('🔄 [Instagram Service] Trying InstagramDownloader.default...');
      data = await InstagramDownloader.default({
        retryCount: 2,
        url: instagramUrl,
      });
    } catch (error) {
      console.log('⚠️ [Instagram Service] Default method failed, trying direct call...');
      try {
        data = await InstagramDownloader({
          retryCount: 2,
          url: instagramUrl,
        });
      } catch (error2) {
        console.log('⚠️ [Instagram Service] Direct call failed, trying with different parameters...');
        // Try with minimal parameters
        data = await InstagramDownloader.default({
          url: instagramUrl,
        });
      }
    }
    
    const endTime = Date.now();
    
    console.log(`✅ [Instagram Service] API call completed in ${endTime - startTime}ms`);
    console.log('📦 [Instagram Service] Raw response received:');
    console.log('   - Title:', data.title || 'N/A');
    console.log('   - Media count:', data.media ? data.media.length : 0);
    
    // Log detailed media information
    if (data.media && data.media.length > 0) {
      console.log('🎬 [Instagram Service] Media details:');
      data.media.forEach((item, index) => {
        console.log(`   [${index}] Type: ${item.type || 'Unknown'}`);
        console.log(`   [${index}] API: ${item.api || 'Unknown'}`);
        console.log(`   [${index}] Has thumbnail: ${!!item.thumbnail}`);
        console.log(`   [${index}] Has media: ${!!item.media}`);
        if (item.thumbnail) {
          console.log(`   [${index}] Thumbnail URL: ${item.thumbnail}`);
        }
      });
      
      // Extract the thumbnail from the first media item
      const firstMedia = data.media[0];
      if (firstMedia.thumbnail) {
        console.log('🖼️ [Instagram Service] Successfully extracted thumbnail URL');
        console.log('🎯 [Instagram Service] Final thumbnail:', firstMedia.thumbnail);
        return firstMedia.thumbnail;
      } else {
        console.error('❌ [Instagram Service] First media item has no thumbnail');
        throw new Error('No thumbnail found in media');
      }
    } else {
      console.error('❌ [Instagram Service] No media items found in response');
      console.log('📋 [Instagram Service] Full response:', JSON.stringify(data, null, 2));
      throw new Error('No media found in Instagram response');
    }
    
  } catch (error) {
    console.error('💥 [Instagram Service] Error occurred:');
    console.error('   - Error type:', error.constructor.name);
    console.error('   - Error message:', error.message);
    console.error('   - Error stack:', error.stack);
    
    // Log additional context for debugging
    console.error('🔍 [Instagram Service] Debug context:');
    console.error('   - Original URL:', instagramUrl);
    console.error('   - Timestamp:', new Date().toISOString());
    
    // Re-throw with additional context
    throw new Error(`Instagram thumbnail extraction failed: ${error.message}`);
  }
}

/**
 * Helper function to build Instagram URL from post ID
 */
export function buildInstagramUrl(postId) {
  console.log('🔗 [Instagram Service] Building Instagram URL from post ID:', postId);
  
  if (!postId || typeof postId !== 'string') {
    console.error('❌ [Instagram Service] Invalid post ID:', postId);
    throw new Error('Invalid post ID provided');
  }
  
  // Clean the post ID (remove any existing URL parts)
  const cleanPostId = postId.replace(/.*\/p\//, '').replace(/\/.*$/, '');
  console.log('🧹 [Instagram Service] Cleaned post ID:', cleanPostId);
  
  const fullUrl = `https://www.instagram.com/p/${cleanPostId}/`;
  console.log('✅ [Instagram Service] Built Instagram URL:', fullUrl);
  
  return fullUrl;
}

/**
 * Main function that combines URL building and thumbnail extraction
 */
export async function getInstagramThumbnailFromPostId(postId) {
  console.log('🚀 [Instagram Service] Starting full process for post ID:', postId);
  
  try {
    // Build the Instagram URL
    const instagramUrl = buildInstagramUrl(postId);
    
    // Get the thumbnail
    const thumbnailUrl = await getInstagramThumbnail(instagramUrl);
    
    console.log('🎉 [Instagram Service] Successfully completed thumbnail extraction');
    console.log('📤 [Instagram Service] Returning thumbnail URL:', thumbnailUrl);
    
    return thumbnailUrl;
    
  } catch (error) {
    console.error('💥 [Instagram Service] Full process failed for post ID:', postId);
    console.error('   - Error:', error.message);
    throw error;
  }
}