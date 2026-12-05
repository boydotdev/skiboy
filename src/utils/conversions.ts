/**
 * Unit conversion utilities for weather and resort data
 */

/**
 * Convert centimeters to inches
 */
export const cmToInches = (cm: number): number => cm / 2.54;

/**
 * Convert kilometers per hour to miles per hour
 */
export const kmhToMph = (kmh: number): number => kmh * 0.621371;

/**
 * Convert Celsius to Fahrenheit
 */
export const cToF = (c: number): number => (c * 9) / 5 + 32;

/**
 * Convert meters to feet
 */
export const metersToFeet = (m: number): number => m * 3.28084;

/**
 * Format temperature with appropriate unit
 */
export const formatTemperature = (celsius: number, isImperial: boolean): string => {
  const temp = isImperial ? cToF(celsius) : celsius;
  return `${Math.round(temp)}°${isImperial ? 'F' : 'C'}`;
};

/**
 * Format snowfall with appropriate unit
 */
export const formatSnowfall = (cm: number, isImperial: boolean): string => {
  const val = isImperial ? cmToInches(cm) : cm;
  return `${val.toFixed(1)} ${isImperial ? 'in' : 'cm'}`;
};

/**
 * Format wind speed with appropriate unit
 */
export const formatWindSpeed = (kmh: number, isImperial: boolean): string => {
  const val = isImperial ? kmhToMph(kmh) : kmh;
  return `${Math.round(val)} ${isImperial ? 'mph' : 'km/h'}`;
};

/**
 * Format elevation with appropriate unit
 */
export const formatElevation = (meters: number, isImperial: boolean): string => {
  const val = isImperial ? metersToFeet(meters) : meters;
  return `${Math.round(val)}${isImperial ? 'ft' : 'm'}`;
};
