
export type AccentColorKey = 'red' | 'electric-purple' | 'neon-blue' | 'neon-green';

export interface AccentColor {
  key: AccentColorKey;
  label: string;
  hex: string;
  hoverHex: string;
  tailwindBg: string;
  tailwindHoverBg: string;
  tailwindText: string;
  tailwindBorder: string;
  tailwindRing: string;
}

export const ACCENT_COLORS: AccentColor[] = [
  {
    key: 'red',
    label: 'Crimson Red',
    hex: '#dc2626',
    hoverHex: '#b91c1c',
    tailwindBg: 'bg-red-600',
    tailwindHoverBg: 'hover:bg-red-700',
    tailwindText: 'text-red-600',
    tailwindBorder: 'border-red-600',
    tailwindRing: 'ring-red-600',
  },
  {
    key: 'electric-purple',
    label: 'Electric Purple',
    hex: '#a855f7',
    hoverHex: '#9333ea',
    tailwindBg: 'bg-purple-500',
    tailwindHoverBg: 'hover:bg-purple-600',
    tailwindText: 'text-purple-500',
    tailwindBorder: 'border-purple-500',
    tailwindRing: 'ring-purple-500',
  },
  {
    key: 'neon-blue',
    label: 'Neon Blue',
    hex: '#06b6d4',
    hoverHex: '#0891b2',
    tailwindBg: 'bg-cyan-500',
    tailwindHoverBg: 'hover:bg-cyan-600',
    tailwindText: 'text-cyan-500',
    tailwindBorder: 'border-cyan-500',
    tailwindRing: 'ring-cyan-500',
  },
  {
    key: 'neon-green',
    label: 'Neon Green',
    hex: '#22c55e',
    hoverHex: '#16a34a',
    tailwindBg: 'bg-green-500',
    tailwindHoverBg: 'hover:bg-green-600',
    tailwindText: 'text-green-500',
    tailwindBorder: 'border-green-500',
    tailwindRing: 'ring-green-500',
  },
];

const STORAGE_KEY = 'cinemium_accent_color';

function accountColorKey(accountId: string): string {
  return `cinemium_accent_color_${accountId}`;
}

/**
 * Retrieves the accent color for a specific account.
 */
export const getAccentColorForAccount = (accountId: string): AccentColor => {
  try {
    const saved = localStorage.getItem(accountColorKey(accountId)) as AccentColorKey | null;
    return ACCENT_COLORS.find(c => c.key === saved) ?? ACCENT_COLORS[0];
  } catch {
    return ACCENT_COLORS[0];
  }
};

/**
 * Saves the accent color for a specific account.
 */
export const setAccentColorForAccount = (accountId: string, key: AccentColorKey): void => {
  try {
    localStorage.setItem(accountColorKey(accountId), key);
    // Also update the global key so it's picked up on next load
    localStorage.setItem(STORAGE_KEY, key);
    const color = ACCENT_COLORS.find(c => c.key === key) ?? ACCENT_COLORS[0];
    applyAccentColorCSSVars(color);
  } catch (error) {
    console.error('Failed to set accent color for account:', error);
  }
};

/**
 * Retrieves the currently saved accent color from localStorage.
 * Falls back to the first defined accent color if none is saved or if the saved key is invalid.
 */
export const getAccentColor = (): AccentColor => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as AccentColorKey | null;
    return ACCENT_COLORS.find(c => c.key === saved) ?? ACCENT_COLORS[0];
  } catch (error) {
    console.error('Failed to read accent color from localStorage:', error);
    return ACCENT_COLORS[0];
  }
};

/**
 * Persists the given accent color key and applies its CSS variables immediately.
 */
export const setAccentColor = (key: AccentColorKey): void => {
  try {
    localStorage.setItem(STORAGE_KEY, key);
    const color = ACCENT_COLORS.find(c => c.key === key) ?? ACCENT_COLORS[0];
    applyAccentColorCSSVars(color);
  } catch (error) {
    console.error('Failed to set accent color:', error);
  }
};

/**
 * Updates CSS custom properties on the root element to reflect the selected accent colors.
 */
export const applyAccentColorCSSVars = (color: AccentColor): void => {
  try {
    const root = document.documentElement;
    root.style.setProperty('--accent', color.hex);
    root.style.setProperty('--accent-hover', color.hoverHex);
  } catch (error) {
    console.error('Failed to apply accent color CSS variables:', error);
  }
};

/**
 * Initializes the accent color on page load.
 */
export const initAccentColor = (): void => {
  applyAccentColorCSSVars(getAccentColor());
};
