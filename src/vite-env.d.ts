/// <reference types="vite/client" />

declare const __BUILD_TIME__: string;

declare module 'virtual:region-config' {
  import type { RegionConfig } from './config/types';
  export const config: RegionConfig;
}

declare module 'virtual:region-resorts' {
  import type { Resort } from './types';
  export const resorts: Resort[];
}
