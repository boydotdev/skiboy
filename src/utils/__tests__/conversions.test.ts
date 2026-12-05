import { describe, it, expect } from 'vitest';
import { cmToInches, kmhToMph, cToF, metersToFeet } from '../conversions';

describe('Unit Conversion Utilities', () => {
  describe('cmToInches', () => {
    it('should convert 0 cm to 0 inches', () => {
      expect(cmToInches(0)).toBe(0);
    });

    it('should convert 2.54 cm to 1 inch', () => {
      expect(cmToInches(2.54)).toBeCloseTo(1, 2);
    });

    it('should convert 10 cm to approximately 3.94 inches', () => {
      expect(cmToInches(10)).toBeCloseTo(3.937, 2);
    });

    it('should convert 100 cm to approximately 39.37 inches', () => {
      expect(cmToInches(100)).toBeCloseTo(39.37, 2);
    });

    it('should handle negative values', () => {
      expect(cmToInches(-10)).toBeCloseTo(-3.937, 2);
    });
  });

  describe('kmhToMph', () => {
    it('should convert 0 km/h to 0 mph', () => {
      expect(kmhToMph(0)).toBe(0);
    });

    it('should convert 10 km/h to approximately 6.21 mph', () => {
      expect(kmhToMph(10)).toBeCloseTo(6.21371, 2);
    });

    it('should convert 100 km/h to approximately 62.14 mph', () => {
      expect(kmhToMph(100)).toBeCloseTo(62.1371, 2);
    });

    it('should convert 160.934 km/h to approximately 100 mph', () => {
      expect(kmhToMph(160.934)).toBeCloseTo(100, 0);
    });

    it('should handle negative values', () => {
      expect(kmhToMph(-50)).toBeCloseTo(-31.07, 2);
    });
  });

  describe('cToF', () => {
    it('should convert 0°C to 32°F', () => {
      expect(cToF(0)).toBe(32);
    });

    it('should convert 100°C to 212°F (boiling point of water)', () => {
      expect(cToF(100)).toBe(212);
    });

    it('should convert -40°C to -40°F (same value point)', () => {
      expect(cToF(-40)).toBe(-40);
    });

    it('should convert 25°C to 77°F', () => {
      expect(cToF(25)).toBe(77);
    });

    it('should convert -10°C to 14°F', () => {
      expect(cToF(-10)).toBe(14);
    });

    it('should handle fractional values', () => {
      expect(cToF(37.5)).toBeCloseTo(99.5, 1);
    });
  });

  describe('metersToFeet', () => {
    it('should convert 0 meters to 0 feet', () => {
      expect(metersToFeet(0)).toBe(0);
    });

    it('should convert 1 meter to approximately 3.28 feet', () => {
      expect(metersToFeet(1)).toBeCloseTo(3.28084, 2);
    });

    it('should convert 10 meters to approximately 32.81 feet', () => {
      expect(metersToFeet(10)).toBeCloseTo(32.8084, 2);
    });

    it('should convert 100 meters to approximately 328.08 feet', () => {
      expect(metersToFeet(100)).toBeCloseTo(328.084, 2);
    });

    it('should convert 1000 meters to approximately 3280.84 feet', () => {
      expect(metersToFeet(1000)).toBeCloseTo(3280.84, 2);
    });

    it('should handle negative values', () => {
      expect(metersToFeet(-50)).toBeCloseTo(-164.042, 2);
    });
  });
});
