import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for managing localStorage with automatic JSON parsing/stringifying
 * and built-in error handling for private browsing mode and quota exceeded errors.
 *
 * @template T - The type of the stored value
 * @param key - The localStorage key
 * @param defaultValue - The default value to use if no stored value exists
 * @returns A tuple of [value, setValue] similar to useState
 *
 * @example
 * const [units, setUnits] = useLocalStorage<'metric' | 'imperial'>('ski-units', 'metric');
 * const [sections, setSections] = useLocalStorage<string[]>('ski-section-order', defaultOrder);
 */
export function useLocalStorage<T>(key: string, defaultValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  // Initialize state with localStorage value or default
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      // Silent fail for localStorage errors (private browsing, quota exceeded, etc.)
      return defaultValue;
    }
  });

  // Wrapped setValue function that updates both state and localStorage
  const setValue = useCallback((value: T | ((prev: T) => T)) => {
    // Allow value to be a function (like useState)
    setStoredValue((prevValue) => {
      const newValue = value instanceof Function ? value(prevValue) : value;

      // Save to localStorage
      try {
        localStorage.setItem(key, JSON.stringify(newValue));
      } catch {
        // Silent fail for localStorage errors (private browsing, quota exceeded, etc.)
      }

      return newValue;
    });
  }, [key]);

  // Sync with localStorage changes from other tabs/windows
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null) {
        try {
          setStoredValue(JSON.parse(e.newValue));
        } catch {
          // Silent fail for parse errors
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key]);

  return [storedValue, setValue];
}
