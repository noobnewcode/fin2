export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'blue' | 'teal' | 'purple' | 'pink' | 'orange' | 'monochrome';
export type DensityMode = 'compact' | 'comfortable';
export type BorderRadiusMode = 'sharp' | 'medium' | 'rounded';
export type CurrencyCode = 'VND' | 'USD';
export type FontFamilyMode = 'be-vietnam' | 'inter' | 'nunito' | 'quicksand' | 'merriweather' | 'mono';
export type FontScaleMode = 'sm' | 'md' | 'lg';
export type WallpaperType = 'none' | 'preset' | 'custom';

export interface UserPreferences {
  userId: string;
  themeMode: ThemeMode;
  accentColor: AccentColor;
  density: DensityMode;
  borderRadius: BorderRadiusMode;
  currency: CurrencyCode;
  usdExchangeRate: number;
  fontFamily: FontFamilyMode;
  fontScale: FontScaleMode;
  wallpaperType: WallpaperType;
  wallpaperValue: string; // preset key or base64 JPEG
  wallpaperBlur: number; // 0..16
  cardOpacity: number; // 70..100
  soundEnabled: boolean;
}

export const DEFAULT_PREFERENCES = (userId: string): UserPreferences => ({
  userId,
  themeMode: 'system',
  accentColor: 'blue',
  density: 'comfortable',
  borderRadius: 'medium',
  currency: 'VND',
  usdExchangeRate: 25400,
  fontFamily: 'be-vietnam',
  fontScale: 'md',
  wallpaperType: 'none',
  wallpaperValue: '',
  wallpaperBlur: 4,
  cardOpacity: 88,
  soundEnabled: true,
});
