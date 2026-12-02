export const CACHE_PREFIX = 'sommething-';

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  if (process.env.NODE_ENV !== 'production') {
    unregisterServiceWorker();
    return;
  }

  navigator.serviceWorker
    .register('/sw.js')
    .then(() => {
      // Service Worker registered successfully
      // Update detection is handled by UpdateNotification component
    })
    .catch((error) => {
      console.error('Service Worker registration failed:', error);
    });
}

export async function unregisterServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));

    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name))
    );
  } catch (error) {
    console.error('Service Worker removal failed:', error);
  }
}
