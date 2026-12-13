export type WeatherType = 'Clear' | 'Cloudy' | 'Rain' | 'Thunderstorms' | 'Fog';

export interface WeatherProfile {
  type: WeatherType;
  gripMultiplier: number;
  brakingMultiplier: number;
  fogFarScale: number;
  rainIntensity: number;
}

export const WEATHER_PROFILES: Record<WeatherType, WeatherProfile> = {
  Clear: { type: 'Clear', gripMultiplier: 1.0, brakingMultiplier: 1.0, fogFarScale: 1.0, rainIntensity: 0 },
  Cloudy: { type: 'Cloudy', gripMultiplier: 0.98, brakingMultiplier: 0.98, fogFarScale: 0.9, rainIntensity: 0 },
  Rain: { type: 'Rain', gripMultiplier: 0.84, brakingMultiplier: 0.86, fogFarScale: 0.72, rainIntensity: 0.65 },
  Thunderstorms: { type: 'Thunderstorms', gripMultiplier: 0.78, brakingMultiplier: 0.82, fogFarScale: 0.62, rainIntensity: 1.0 },
  Fog: { type: 'Fog', gripMultiplier: 0.95, brakingMultiplier: 0.95, fogFarScale: 0.45, rainIntensity: 0 },
};

export const WEATHER_SEQUENCE: WeatherType[] = ['Clear', 'Cloudy', 'Rain', 'Thunderstorms', 'Fog'];
