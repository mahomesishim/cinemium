import type { UraniumBalance, UraniumTransaction, WatchSession } from '../types/uranium';

const URANIUM_STORAGE_KEY = 'cinemium_uranium_data';
const WATCH_SESSION_KEY = 'cinemium_watch_session';
const URANIUM_PER_MINUTE = 10; // 10 Uranium per valid minute watched
const DAILY_FREE_URANIUM = 250;

// Get all uranium balances
export function getAllUraniumBalances(): Record<string, UraniumBalance> {
  const data = localStorage.getItem(URANIUM_STORAGE_KEY);
  return data ? JSON.parse(data) : {};
}

// Save all uranium balances
function saveAllUraniumBalances(balances: Record<string, UraniumBalance>): void {
  localStorage.setItem(URANIUM_STORAGE_KEY, JSON.stringify(balances));
}

// Get uranium balance for specific account
export function getUraniumBalance(accountId: string): UraniumBalance {
  const allBalances = getAllUraniumBalances();
  
  if (!allBalances[accountId]) {
    const newBalance: UraniumBalance = {
      accountId,
      balance: 0,
      totalEarned: 0,
      totalSpent: 0,
      lastDailyClaimDate: '',
      transactions: []
    };
    allBalances[accountId] = newBalance;
    saveAllUraniumBalances(allBalances);
    return newBalance;
  }
  
  return allBalances[accountId];
}

// Add uranium to account
export function addUranium(
  accountId: string,
  amount: number,
  type: 'earn' | 'daily_claim',
  description: string,
  metadata?: UraniumTransaction['metadata']
): UraniumBalance {
  const allBalances = getAllUraniumBalances();
  const balance = getUraniumBalance(accountId);
  
  const transaction: UraniumTransaction = {
    id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    accountId,
    amount,
    type,
    description,
    timestamp: Date.now(),
    metadata
  };
  
  balance.balance += amount;
  balance.totalEarned += amount;
  balance.transactions.unshift(transaction);
  
  // Keep only last 100 transactions
  if (balance.transactions.length > 100) {
    balance.transactions = balance.transactions.slice(0, 100);
  }
  
  allBalances[accountId] = balance;
  saveAllUraniumBalances(allBalances);
  
  return balance;
}

// Spend uranium
export function spendUranium(
  accountId: string,
  amount: number,
  description: string,
  metadata?: UraniumTransaction['metadata']
): { success: boolean; balance?: UraniumBalance; error?: string } {
  const allBalances = getAllUraniumBalances();
  const balance = getUraniumBalance(accountId);
  
  if (balance.balance < amount) {
    return { success: false, error: 'Insufficient Uranium balance' };
  }
  
  const transaction: UraniumTransaction = {
    id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    accountId,
    amount,
    type: 'spend',
    description,
    timestamp: Date.now(),
    metadata
  };
  
  balance.balance -= amount;
  balance.totalSpent += amount;
  balance.transactions.unshift(transaction);
  
  if (balance.transactions.length > 100) {
    balance.transactions = balance.transactions.slice(0, 100);
  }
  
  allBalances[accountId] = balance;
  saveAllUraniumBalances(allBalances);
  
  return { success: true, balance };
}

// Check if daily claim is available
export function canClaimDaily(accountId: string): boolean {
  const balance = getUraniumBalance(accountId);
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  return balance.lastDailyClaimDate !== today;
}

// Claim daily free uranium
export function claimDailyUranium(accountId: string): { success: boolean; balance?: UraniumBalance; error?: string } {
  if (!canClaimDaily(accountId)) {
    return { success: false, error: 'Daily Uranium already claimed today' };
  }
  
  const allBalances = getAllUraniumBalances();
  const balance = addUranium(accountId, DAILY_FREE_URANIUM, 'daily_claim', 'Daily free Uranium');
  
  balance.lastDailyClaimDate = new Date().toISOString().split('T')[0];
  allBalances[accountId] = balance;
  saveAllUraniumBalances(allBalances);
  
  return { success: true, balance };
}

// Watch session management
export function startWatchSession(accountId: string, contentId: string, contentTitle: string): void {
  const session: WatchSession = {
    accountId,
    contentId,
    startTime: Date.now(),
    lastUpdateTime: Date.now(),
    lastVideoTime: 0,
    validMinutesWatched: 0
  };
  
  localStorage.setItem(WATCH_SESSION_KEY, JSON.stringify(session));
}

export function getWatchSession(): WatchSession | null {
  const data = localStorage.getItem(WATCH_SESSION_KEY);
  return data ? JSON.parse(data) : null;
}

export function updateWatchSession(currentVideoTime: number): number {
  const session = getWatchSession();
  if (!session) return 0;
  
  const now = Date.now();
  const realTimeElapsed = (now - session.lastUpdateTime) / 1000; // seconds
  const videoTimeElapsed = currentVideoTime - session.lastVideoTime; // seconds
  
  // Anti-skip validation: video time should not advance more than 1.5x real time
  // This allows for small buffering/seeking but prevents major skips
  const isValidProgress = videoTimeElapsed > 0 && videoTimeElapsed <= realTimeElapsed * 1.5;
  
  let uraniumEarned = 0;
  
  if (isValidProgress && videoTimeElapsed >= 1) {
    // Convert seconds to minutes and add to valid watch time
    const minutesWatched = videoTimeElapsed / 60;
    session.validMinutesWatched += minutesWatched;
    
    // Award Uranium for each complete minute
    const completeMinutes = Math.floor(session.validMinutesWatched);
    if (completeMinutes > 0) {
      uraniumEarned = completeMinutes * URANIUM_PER_MINUTE;
      session.validMinutesWatched -= completeMinutes; // Keep fractional part
    }
  }
  
  session.lastUpdateTime = now;
  session.lastVideoTime = currentVideoTime;
  localStorage.setItem(WATCH_SESSION_KEY, JSON.stringify(session));
  
  return uraniumEarned;
}

export function endWatchSession(contentTitle: string): void {
  const session = getWatchSession();
  if (!session) return;
  
  // Award any remaining fractional minutes
  const remainingMinutes = Math.floor(session.validMinutesWatched);
  if (remainingMinutes > 0) {
    const uraniumEarned = remainingMinutes * URANIUM_PER_MINUTE;
    addUranium(
      session.accountId,
      uraniumEarned,
      'earn',
      `Watched ${contentTitle}`,
      {
        contentId: session.contentId,
        contentTitle,
        minutesWatched: remainingMinutes
      }
    );
  }
  
  localStorage.removeItem(WATCH_SESSION_KEY);
}

export function clearWatchSession(): void {
  localStorage.removeItem(WATCH_SESSION_KEY);
}
