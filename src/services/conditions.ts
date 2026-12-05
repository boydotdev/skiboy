import type { WeatherData, LiftStatus } from '../types';
import type { WeatherSourceId } from '../config';

export interface ConditionsResponse {
  resorts: Record<string, {
    weather: WeatherData | null;
    liftStatus: LiftStatus | null;
    error: string | null;
  }>;
  lastUpdated: string | null;
  region: string;
  source: string;
  initialLoadComplete?: boolean; // false if server is still doing initial data fetch
}

export async function fetchAllConditions(source?: WeatherSourceId): Promise<ConditionsResponse> {
  const params = new URLSearchParams();
  if (source) {
    params.set('source', source);
  }

  const url = params.toString() ? `/api/conditions?${params}` : '/api/conditions';
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Conditions API error: ${response.status}`);
  }

  return response.json();
}
