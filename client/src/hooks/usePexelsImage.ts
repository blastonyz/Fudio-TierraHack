import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

interface PexelsImageData {
  imageUrl: string | null;
  alt: string;
  photographer?: string;
  photographerUrl?: string;
}

async function fetchPexelsImage(query: string): Promise<PexelsImageData> {
  try {
    const response = await fetch(`/api/images/search?query=${encodeURIComponent(query)}&per_page=1`);
    const data = await response.json();
    
    return {
      imageUrl: data.imageUrl,
      alt: data.alt || `${query} recipe`,
      photographer: data.photographer,
      photographerUrl: data.photographerUrl,
    };
  } catch (error) {
    console.error('Error fetching Pexels image:', error);
    return {
      imageUrl: null,
      alt: `${query} recipe`,
    };
  }
}

export function usePexelsImage(recipeTitle: string, fallbackImageUrl?: string) {
  const [shouldFetchPexels, setShouldFetchPexels] = useState(false);
  
  // Extract main dish name from recipe title for better search
  const extractSearchQuery = (title: string) => {
    // Remove common cooking words and get main dish
    const cleanTitle = title
      .toLowerCase()
      .replace(/\b(receta|de|con|fácil|rápida|casera|deliciosa|rica|sabrosa)\b/g, '')
      .replace(/[^\w\s]/g, '')
      .trim()
      .split(' ')
      .slice(0, 2) // Take first 2 meaningful words
      .join(' ');
    
    return cleanTitle || title.split(' ')[0];
  };

  const searchQuery = extractSearchQuery(recipeTitle);

  // Use React Query to fetch and cache Pexels images
  const { data: pexelsData, isLoading } = useQuery({
    queryKey: ['pexels-image', searchQuery],
    queryFn: () => fetchPexelsImage(searchQuery),
    enabled: shouldFetchPexels,
    staleTime: 24 * 60 * 60 * 1000, // Cache for 24 hours
    retry: 1,
  });

  useEffect(() => {
    // Trigger Pexels search if no fallback image or fallback image fails
    if (!fallbackImageUrl || fallbackImageUrl.includes('placeholder')) {
      setShouldFetchPexels(true);
    } else {
      // Test if fallback image loads, if not, fetch from Pexels
      const img = new Image();
      img.onload = () => {
        // Image loaded successfully, don't need Pexels
        setShouldFetchPexels(false);
      };
      img.onerror = () => {
        // Image failed to load, fetch from Pexels
        setShouldFetchPexels(true);
      };
      img.src = fallbackImageUrl;
    }
  }, [fallbackImageUrl]);

  // Return the best available image
  const finalImageUrl = pexelsData?.imageUrl || fallbackImageUrl;
  const finalAlt = pexelsData?.alt || `${recipeTitle} recipe`;

  return {
    imageUrl: finalImageUrl,
    alt: finalAlt,
    photographer: pexelsData?.photographer,
    photographerUrl: pexelsData?.photographerUrl,
    isLoadingPexels: isLoading,
    isUsingPexels: !!pexelsData?.imageUrl,
  };
}