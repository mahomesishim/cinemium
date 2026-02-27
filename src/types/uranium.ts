export type PerkType = 'nameColor' | 'exclusiveAvatar';

export interface Perk {
  id: string;
  type: PerkType;
  name: string;
  description: string;
  price: number;
  value: string; // color hex for nameColor, avatar ID for exclusiveAvatar
  previewUrl?: string; // for exclusive avatars
}

export interface UraniumTransaction {
  id: string;
  accountId: string;
  amount: number;
  type: 'earn' | 'spend' | 'daily_claim';
  description: string;
  timestamp: number;
  metadata?: {
    contentId?: string;
    contentTitle?: string;
    minutesWatched?: number;
    perkId?: string;
  };
}

export interface UraniumBalance {
  accountId: string;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  lastDailyClaimDate: string; // YYYY-MM-DD format
  transactions: UraniumTransaction[];
}

export interface WatchSession {
  accountId: string;
  contentId: string;
  startTime: number;
  lastUpdateTime: number;
  lastVideoTime: number;
  validMinutesWatched: number;
}
