/**
 * User-directed trail-map downloads for the offline field kit.
 *
 * Cache-aware: checks Cache Storage before fetching so repeat downloads do not
 * consume bandwidth. The dashboard intentionally never calls this at startup.
 */

import type { Resort } from '../types';

// Must match the cache name in service-worker.js
export const TRAIL_MAPS_CACHE = 'trail-maps-v1';

/**
 * Check if an image is already in the service worker cache
 * @param src - The image source URL
 * @returns Promise<boolean> - true if cached
 */
export const isImageCached = async (src: string): Promise<boolean> => {
  if (!('caches' in window)) return false;

  try {
    const cache = await caches.open(TRAIL_MAPS_CACHE);
    const response = await cache.match(src);
    return response !== undefined;
  } catch {
    // Cache API not available or error - assume not cached
    return false;
  }
};

/**
 * Preload a single image by creating an Image object and fully decoding it
 * Uses decode() API when available to ensure image is ready to render instantly
 * @param src - The image source URL
 * @returns Promise that resolves when image is fully loaded and decoded
 */
const decodeImage = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      // Use decode() to ensure image is fully decoded and ready to display
      // This prevents the "scanning in" effect when displaying
      if (img.decode) {
        try {
          await img.decode();
        } catch {
          // decode() can fail on some images, but that's okay - onload means it's cached
        }
      }
      resolve();
    };
    img.onerror = () => reject(new Error(`Failed to preload: ${src}`));
    img.src = src;
  });
};

const preloadImage = async (src: string): Promise<void> => {
  const response = await fetch(src, { cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`Failed to download: ${src}`);
  }

  if ('caches' in window) {
    const cache = await caches.open(TRAIL_MAPS_CACHE);
    await cache.put(src, response.clone());
  }

  const blobUrl = URL.createObjectURL(await response.blob());
  try {
    await decodeImage(blobUrl);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
};

export const getCachedTrailMapUrls = async (resorts: Resort[]): Promise<Set<string>> => {
  const cachedUrls = new Set<string>();
  if (!('caches' in window)) return cachedUrls;

  const cache = await caches.open(TRAIL_MAPS_CACHE);
  await Promise.all(
    resorts.map(async (resort) => {
      if (resort.trailMapImage && await cache.match(resort.trailMapImage)) {
        cachedUrls.add(resort.trailMapImage);
      }
    }),
  );

  return cachedUrls;
};

export const clearTrailMapCache = async (): Promise<void> => {
  if ('caches' in window) {
    await caches.delete(TRAIL_MAPS_CACHE);
  }
};

/**
 * Preload all trail map images from resort data
 * Cache-aware: skips images already in service worker cache
 * Loads uncached images SEQUENTIALLY to avoid saturating network bandwidth
 * @param resorts - Array of resorts with trailMapImage property
 * @param options - Configuration options
 * @returns Promise that resolves when all images are preloaded
 */
export const preloadTrailMaps = async (
  resorts: Resort[],
  options?: {
    onProgress?: (loaded: number, total: number) => void;
    onError?: (error: Error, src: string) => void;
  }
): Promise<void> => {
  // Filter resorts that have trail map images
  const trailMapImages = resorts
    .map(r => r.trailMapImage)
    .filter((src): src is string => !!src);

  if (trailMapImages.length === 0) {
    console.log('No trail maps to preload');
    return;
  }

  // Check which images are already cached
  const cacheChecks = await Promise.all(
    trailMapImages.map(async (src) => ({
      src,
      cached: await isImageCached(src),
    }))
  );

  const uncachedImages = cacheChecks.filter(({ cached }) => !cached).map(({ src }) => src);
  const cachedCount = trailMapImages.length - uncachedImages.length;

  if (uncachedImages.length === 0) {
    console.log(`All ${trailMapImages.length} trail maps already cached, skipping preload`);
    return;
  }

  console.log(`${cachedCount}/${trailMapImages.length} trail maps cached, preloading ${uncachedImages.length} uncached...`);

  let loadedCount = 0;
  const total = uncachedImages.length;

  // Preload uncached images SEQUENTIALLY to avoid bandwidth saturation
  for (const src of uncachedImages) {
    try {
      await preloadImage(src);
      loadedCount++;
      options?.onProgress?.(loadedCount, total);
    } catch (error) {
      // Don't fail the entire operation if one image fails
      const err = error instanceof Error ? error : new Error(String(error));
      options?.onError?.(err, src);
      console.warn(`Failed to preload trail map: ${src}`, error);
    }
  }

  console.log(`Preloaded ${loadedCount}/${total} uncached trail map images`);
};
