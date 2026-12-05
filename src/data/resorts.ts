import { config } from '../config';
import type { Resort } from '../types';
import { resorts as activeRegionResorts } from 'virtual:region-resorts';

// Export resorts for current region
export const resorts: Resort[] = activeRegionResorts;

// Area names come from config
export const areaNames = config.areaNames;

// Pass names are shared across all regions
export const passNames: Record<string, { name: string; color: string; accent: string }> = {
  epic: { name: 'Epic', color: '#1e40af', accent: '#3b82f6' },
  ikon: { name: 'Ikon', color: '#b45309', accent: '#f59e0b' },
  indy: { name: 'Indy', color: '#7c3aed', accent: '#a78bfa' },
  independent: { name: 'Indie', color: '#475569', accent: '#94a3b8' },
};
