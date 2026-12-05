export type Units = 'metric' | 'imperial';
export type TimeMode = 'now' | '24h' | '48h' | '72h';

export interface Resort {
  id: string;
  name: string;
  japaneseName?: string; // Optional, only used in Japan region
  area: string;
  pass: 'epic' | 'ikon' | 'indy' | 'independent';
  latitude: number;
  longitude: number;
  elevation: {
    base: number;
    summit: number;
  };
  lifts: number;
  runs: number;
  website: string;
  trailMapUrl: string;
  trailMapImage?: string;
  liftStatusUrl?: string;
  liftStatusType?: 'liftie' | 'scrape';
  webcamUrl?: string;
  webcams?: Webcam[];
}

export interface Webcam {
  name: string;
  url: string;
  type: 'youtube' | 'image' | 'iframe' | 'brownrice' | 'external';
  refreshInterval?: number; // seconds, for image type auto-refresh
}

export interface CurrentWeather {
  temperature: number;
  windSpeed: number;
  snowfall: number;
  precipitation: number;
  weatherCode: number;
}

export interface HourlyData {
  time: string[];
  temperature: number[];
  snowfall: number[];
  snowDepth: number[];
  windSpeed: number[];
  windGusts: number[];
  precipitation: number[];
  precipitationProbability: number[];
  weatherCode: number[];
  visibility: number[];
  cloudCover: number[];
}

export interface SnowTiming {
  startsIn: number | null;  // hours from now, null if no snow expected
  peakHour: number | null;  // hours from now when peak intensity occurs
  peakIntensity: number;    // cm/hr at peak
  duration: number;         // hours of snowfall
}

export interface ForecastPeriod {
  avgTemperature: number;
  maxWindSpeed: number;
  maxWindGust: number;
  totalSnowfall: number;
  dominantWeatherCode: number;
  avgPrecipProbability: number;
  minVisibility: number;
  avgCloudCover: number;
  snowTiming: SnowTiming;
}

export interface WeatherData {
  current: CurrentWeather;
  hourly: HourlyData;
  snowfall12h: number;
  snowfall24h: number;
  snowfall48h: number;
  snowfall7d: number;
  currentSnowDepth: number; // Current snow depth at location in cm
  forecast24h: ForecastPeriod;
  forecast48h: ForecastPeriod;
  forecast72h: ForecastPeriod;
}

export interface LiftStatus {
  open: number;
  closed: number;
  hold: number;
  total: number;
  percentage: number;
  lifts: Record<string, 'open' | 'closed' | 'hold' | 'scheduled'>;
  lastUpdated?: string;
}

export interface ResortWithWeather extends Resort {
  weather: WeatherData | null;
  liftStatus: LiftStatus | null;
  loading: boolean;
  error: string | null;
}
