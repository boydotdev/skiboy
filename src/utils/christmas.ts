/**
 * Christmas mode utilities
 */

/**
 * Check if today is Christmas (December 25th)
 */
export function isChristmasDay(): boolean {
  const today = new Date();
  return today.getMonth() === 11 && today.getDate() === 25; // Month is 0-indexed
}

/**
 * Check if Christmas mode should be active based on:
 * 1. Query parameter ?christmas=true
 * 2. Current date is December 25th
 */
export function shouldShowChristmasMode(): boolean {
  // Check query parameter first
  const params = new URLSearchParams(window.location.search);
  const christmasParam = params.get('christmas');

  if (christmasParam === 'true') {
    return true;
  }

  // Check if it's Christmas Day
  return isChristmasDay();
}

/**
 * Check if Christmas mode toggle should be visible in settings
 * Only show if it's Christmas Day OR if ?christmas=true is present
 */
export function shouldShowChristmasSettings(): boolean {
  return shouldShowChristmasMode();
}

/**
 * Get Christmas mode enabled state from localStorage
 * Returns null if not set (use default behavior)
 */
export function getChristmasModePreference(): boolean | null {
  try {
    const saved = localStorage.getItem('christmasModeDisabled');
    if (saved === null) return null;
    // If disabled flag is true, return false for enabled
    return saved !== 'true';
  } catch {
    return null;
  }
}

/**
 * Save Christmas mode preference to localStorage
 */
export function setChristmasModePreference(enabled: boolean): void {
  try {
    // Store as "disabled" flag so default is enabled
    localStorage.setItem('christmasModeDisabled', enabled ? 'false' : 'true');
  } catch {
    // Ignore localStorage errors (e.g., private browsing mode)
  }
}

/**
 * Determine if Christmas mode should be active
 * Takes into account automatic activation, query params, and user preference
 */
export function isChristmasModeActive(): boolean {
  // If Christmas mode shouldn't show at all, return false
  if (!shouldShowChristmasMode()) {
    return false;
  }

  // Check user preference
  const preference = getChristmasModePreference();

  // If user has explicitly set a preference, use it
  if (preference !== null) {
    return preference;
  }

  // Default to enabled when Christmas mode is available
  return true;
}
