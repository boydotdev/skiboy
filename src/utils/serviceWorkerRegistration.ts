/**
 * Service Worker Registration
 * Registers the service worker for offline caching of trail maps
 */

export const registerServiceWorker = async (): Promise<void> => {
  // Only register in production and if service workers are supported
  if (import.meta.env.DEV) {
    console.log('[SW] Skipping service worker registration in development mode');
    return;
  }

  if (!('serviceWorker' in navigator)) {
    console.log('[SW] Service workers not supported');
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register('/service-worker.js', {
      scope: '/',
    });

    console.log('[SW] Service worker registered successfully:', registration.scope);

    // Handle updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (!newWorker) return;

      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          console.log('[SW] New service worker available, will activate on next page load');
          // Optionally show a notification to the user that an update is available
        }
      });
    });

    // Check for updates periodically (every hour)
    setInterval(() => {
      registration.update();
    }, 60 * 60 * 1000);

  } catch (error) {
    console.error('[SW] Service worker registration failed:', error);
  }
};

/**
 * Unregister all service workers (useful for debugging)
 */
export const unregisterServiceWorker = async (): Promise<void> => {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
      console.log('[SW] Service worker unregistered');
    }
  } catch (error) {
    console.error('[SW] Service worker unregistration failed:', error);
  }
};

/**
 * Clear all caches (useful for debugging)
 */
export const clearAllCaches = async (): Promise<void> => {
  if (!('caches' in window)) {
    return;
  }

  try {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
    console.log('[Cache] All caches cleared');
  } catch (error) {
    console.error('[Cache] Failed to clear caches:', error);
  }
};
