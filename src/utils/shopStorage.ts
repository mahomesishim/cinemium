import type { Perk } from '../types/uranium';

const SHOP_PERKS_KEY = 'cinemium_shop_perks';
const PURCHASED_PERKS_KEY = 'cinemium_purchased_perks';
const EQUIPPED_PERKS_KEY = 'cinemium_equipped_perks';

// ─── Default Name Tag Colors ───────────────────────────────────────────────

export const DEFAULT_NAME_COLORS: Perk[] = [
  {
    id: 'color_gold',
    type: 'nameColor',
    name: 'Gold',
    description: 'Shine bright with a rich gold name tag',
    price: 500,
    value: '#F59E0B',
  },
  {
    id: 'color_rose',
    type: 'nameColor',
    name: 'Rose Gold',
    description: 'Elegant rose gold display name',
    price: 600,
    value: '#FB7185',
  },
  {
    id: 'color_neon_green',
    type: 'nameColor',
    name: 'Neon Green',
    description: 'Stand out with electric neon green',
    price: 750,
    value: '#4ADE80',
  },
  {
    id: 'color_cyan',
    type: 'nameColor',
    name: 'Cyber Cyan',
    description: 'Futuristic cyber cyan glow',
    price: 750,
    value: '#22D3EE',
  },
  {
    id: 'color_orange',
    type: 'nameColor',
    name: 'Blaze Orange',
    description: 'Fiery orange that commands attention',
    price: 500,
    value: '#FB923C',
  },
  {
    id: 'color_violet',
    type: 'nameColor',
    name: 'Violet',
    description: 'Deep violet mystique',
    price: 800,
    value: '#A78BFA',
  },
  {
    id: 'color_crimson',
    type: 'nameColor',
    name: 'Crimson',
    description: 'Bold crimson red presence',
    price: 500,
    value: '#F43F5E',
  },
  {
    id: 'color_gradient_fire',
    type: 'nameColor',
    name: 'Fire Gradient',
    description: 'Blazing fire gradient from red to gold',
    price: 1500,
    value: 'gradient:linear-gradient(90deg,#EF4444,#F59E0B)',
  },
  {
    id: 'color_gradient_ocean',
    type: 'nameColor',
    name: 'Ocean Gradient',
    description: 'Deep ocean gradient from teal to cyan',
    price: 1500,
    value: 'gradient:linear-gradient(90deg,#14B8A6,#22D3EE)',
  },
  {
    id: 'color_gradient_aurora',
    type: 'nameColor',
    name: 'Aurora Gradient',
    description: 'Northern lights gradient — ultra rare',
    price: 2500,
    value: 'gradient:linear-gradient(90deg,#4ADE80,#22D3EE,#A78BFA)',
  },
  {
    id: 'color_gradient_sunset',
    type: 'nameColor',
    name: 'Sunset Gradient',
    description: 'Warm sunset from orange to pink',
    price: 1800,
    value: 'gradient:linear-gradient(90deg,#FB923C,#FB7185)',
  },
  {
    id: 'color_rainbow',
    type: 'nameColor',
    name: 'Rainbow',
    description: 'Animated rainbow that glows and shifts — the ultimate flex',
    price: 5000,
    value: 'rainbow',
  },
  {
    id: 'color_white',
    type: 'nameColor',
    name: 'Pure White',
    description: 'Clean and minimal pure white',
    price: 300,
    value: '#FFFFFF',
  },
];

// ─── Shop Perks (Exclusive Avatars managed by admin) ──────────────────────

export function getShopPerks(): Perk[] {
  try {
    const data = localStorage.getItem(SHOP_PERKS_KEY);
    const stored: Perk[] = data ? JSON.parse(data) : [];
    // Merge default name colors with admin-added ones
    const adminAvatars = stored.filter(p => p.type === 'exclusiveAvatar');
    const adminColors = stored.filter(p => p.type === 'nameColor');
    // Admin can override default colors by id
    const mergedColors = DEFAULT_NAME_COLORS.map(dc => {
      const override = adminColors.find(ac => ac.id === dc.id);
      return override ?? dc;
    });
    // Add any extra admin-added colors not in defaults
    const extraColors = adminColors.filter(ac => !DEFAULT_NAME_COLORS.find(dc => dc.id === ac.id));
    return [...adminAvatars, ...mergedColors, ...extraColors];
  } catch {
    return [...DEFAULT_NAME_COLORS];
  }
}

export function saveShopPerks(perks: Perk[]): void {
  localStorage.setItem(SHOP_PERKS_KEY, JSON.stringify(perks));
}

export function addExclusiveAvatar(perk: Omit<Perk, 'id' | 'type'>): Perk {
  const stored: Perk[] = (() => {
    try {
      const data = localStorage.getItem(SHOP_PERKS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  })();

  const newPerk: Perk = {
    ...perk,
    id: `excl_avatar_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    type: 'exclusiveAvatar',
  };

  stored.push(newPerk);
  localStorage.setItem(SHOP_PERKS_KEY, JSON.stringify(stored));
  return newPerk;
}

export function removeShopPerk(perkId: string): void {
  const stored: Perk[] = (() => {
    try {
      const data = localStorage.getItem(SHOP_PERKS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  })();
  const filtered = stored.filter(p => p.id !== perkId);
  localStorage.setItem(SHOP_PERKS_KEY, JSON.stringify(filtered));
}

export function updateShopPerkPrice(perkId: string, newPrice: number): void {
  const stored: Perk[] = (() => {
    try {
      const data = localStorage.getItem(SHOP_PERKS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  })();
  const idx = stored.findIndex(p => p.id === perkId);
  if (idx !== -1) {
    stored[idx].price = newPrice;
    localStorage.setItem(SHOP_PERKS_KEY, JSON.stringify(stored));
  } else {
    // It's a default color — store an override
    const defaultColor = DEFAULT_NAME_COLORS.find(dc => dc.id === perkId);
    if (defaultColor) {
      stored.push({ ...defaultColor, price: newPrice });
      localStorage.setItem(SHOP_PERKS_KEY, JSON.stringify(stored));
    }
  }
}

// ─── Purchased Perks ──────────────────────────────────────────────────────

function purchasedKey(accountId: string): string {
  return `${PURCHASED_PERKS_KEY}_${accountId}`;
}

export function getPurchasedPerks(accountId: string): string[] {
  try {
    const data = localStorage.getItem(purchasedKey(accountId));
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addPurchasedPerk(accountId: string, perkId: string): void {
  const current = getPurchasedPerks(accountId);
  if (!current.includes(perkId)) {
    current.push(perkId);
    localStorage.setItem(purchasedKey(accountId), JSON.stringify(current));
  }
}

export function hasPurchasedPerk(accountId: string, perkId: string): boolean {
  return getPurchasedPerks(accountId).includes(perkId);
}

// ─── Equipped Perks ───────────────────────────────────────────────────────

function equippedKey(accountId: string): string {
  return `${EQUIPPED_PERKS_KEY}_${accountId}`;
}

interface EquippedPerks {
  nameColorId: string | null;
  avatarPerkId: string | null;
}

export function getEquippedPerks(accountId: string): EquippedPerks {
  try {
    const data = localStorage.getItem(equippedKey(accountId));
    return data ? JSON.parse(data) : { nameColorId: null, avatarPerkId: null };
  } catch {
    return { nameColorId: null, avatarPerkId: null };
  }
}

export function equipNameColor(accountId: string, perkId: string | null): void {
  const current = getEquippedPerks(accountId);
  current.nameColorId = perkId;
  localStorage.setItem(equippedKey(accountId), JSON.stringify(current));
}

export function equipAvatarPerk(accountId: string, perkId: string | null): void {
  const current = getEquippedPerks(accountId);
  current.avatarPerkId = perkId;
  localStorage.setItem(equippedKey(accountId), JSON.stringify(current));
}

export function getEquippedNameColorValue(accountId: string): string | null {
  const equipped = getEquippedPerks(accountId);
  if (!equipped.nameColorId) return null;
  const perks = getShopPerks();
  const perk = perks.find(p => p.id === equipped.nameColorId);
  return perk?.value ?? null;
}
