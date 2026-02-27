import { Account } from '../types/user';

const ACCOUNTS_KEY = 'cinemium_accounts';
const CURRENT_ACCOUNT_KEY = 'cinemium_current_account';
const SESSION_KEY = 'cinemium_session';

// Simple hash function for password storage (not cryptographically secure, but sufficient for local storage)
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

// Seed default admin account
function seedAdminAccount(): void {
  const accounts = getAllAccounts();
  const adminExists = accounts.some(acc => acc.username.toLowerCase() === 'kevin');
  
  if (!adminExists) {
    const adminAccount: Account = {
      id: 'admin_kevin',
      username: 'kevin',
      passwordHash: simpleHash('Kevin@Cinemium2025!'),
      displayName: 'Kevin',
      avatarId: '',
      accentColor: '#E50914',
      role: 'admin',
      restricted: false,
      createdAt: Date.now(),
      friends: [],
      friendRequests: {
        incoming: [],
        outgoing: []
      },
      uraniumBalance: 0,
      purchasedPerks: [],
      equippedNameColor: '',
      exclusiveAvatars: []
    };
    accounts.push(adminAccount);
    saveAccounts(accounts);
  } else {
    // Update existing Kevin account password and ensure all fields exist
    const kevinAccount = accounts.find(acc => acc.username.toLowerCase() === 'kevin');
    if (kevinAccount) {
      kevinAccount.passwordHash = simpleHash('Kevin@Cinemium2025!');
      // Ensure friends fields exist
      if (!kevinAccount.friends) kevinAccount.friends = [];
      if (!kevinAccount.friendRequests) {
        kevinAccount.friendRequests = { incoming: [], outgoing: [] };
      }
      // Ensure uranium fields exist
      if (kevinAccount.uraniumBalance === undefined) kevinAccount.uraniumBalance = 0;
      if (!kevinAccount.purchasedPerks) kevinAccount.purchasedPerks = [];
      if (kevinAccount.equippedNameColor === undefined) kevinAccount.equippedNameColor = '';
      if (!kevinAccount.exclusiveAvatars) kevinAccount.exclusiveAvatars = [];
      saveAccounts(accounts);
    }
  }
}

// Get all accounts
export function getAllAccounts(): Account[] {
  try {
    const data = localStorage.getItem(ACCOUNTS_KEY);
    const accounts: Account[] = data ? JSON.parse(data) : [];
    // Migrate old accounts to include all required fields
    return accounts.map(acc => ({
      ...acc,
      friends: acc.friends || [],
      friendRequests: acc.friendRequests || { incoming: [], outgoing: [] },
      uraniumBalance: acc.uraniumBalance ?? 0,
      purchasedPerks: acc.purchasedPerks || [],
      equippedNameColor: acc.equippedNameColor || '',
      exclusiveAvatars: acc.exclusiveAvatars || []
    }));
  } catch {
    return [];
  }
}

// Save all accounts
function saveAccounts(accounts: Account[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

// Generate unique ID
function generateId(): string {
  return `acc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Register a new account
export function registerAccount(
  username: string,
  password: string,
  displayName: string,
  avatarId: string
): { success: boolean; error?: string; account?: Account } {
  const accounts = getAllAccounts();
  
  // Check if username already exists
  if (accounts.some(acc => acc.username.toLowerCase() === username.toLowerCase())) {
    return { success: false, error: 'Username already taken' };
  }

  // Validate username format
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return { success: false, error: 'Username must be 3-20 characters (letters, numbers, underscores only)' };
  }

  // Validate password
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }

  const newAccount: Account = {
    id: generateId(),
    username,
    passwordHash: simpleHash(password),
    displayName,
    avatarId,
    accentColor: '#E50914',
    role: 'guest',
    restricted: false,
    createdAt: Date.now(),
    friends: [],
    friendRequests: {
      incoming: [],
      outgoing: []
    },
    uraniumBalance: 0,
    purchasedPerks: [],
    equippedNameColor: '',
    exclusiveAvatars: []
  };

  accounts.push(newAccount);
  saveAccounts(accounts);

  return { success: true, account: newAccount };
}

// Login to an account
export function loginAccount(
  username: string,
  password: string
): { success: boolean; error?: string; account?: Account } {
  const accounts = getAllAccounts();
  const account = accounts.find(
    acc => acc.username.toLowerCase() === username.toLowerCase()
  );

  if (!account) {
    return { success: false, error: 'Account not found' };
  }

  if (account.passwordHash !== simpleHash(password)) {
    return { success: false, error: 'Incorrect password' };
  }

  // Check if account is restricted
  if (account.restricted) {
    return { success: false, error: 'restricted' };
  }

  return { success: true, account };
}

// Verify account password (for Who's Watching screen)
export function verifyAccountPassword(accountId: string, password: string): boolean {
  const accounts = getAllAccounts();
  const account = accounts.find(acc => acc.id === accountId);
  
  if (!account) return false;
  if (account.restricted) return false;
  return account.passwordHash === simpleHash(password);
}

// Get current account
export function getCurrentAccount(): Account | null {
  try {
    const data = localStorage.getItem(CURRENT_ACCOUNT_KEY);
    if (!data) return null;
    const account: Account = JSON.parse(data);
    
    // Check if account is restricted
    if (account.restricted) {
      logoutAccount();
      return null;
    }
    
    // Ensure all fields exist
    if (!account.friends) account.friends = [];
    if (!account.friendRequests) {
      account.friendRequests = { incoming: [], outgoing: [] };
    }
    if (account.uraniumBalance === undefined) account.uraniumBalance = 0;
    if (!account.purchasedPerks) account.purchasedPerks = [];
    if (account.equippedNameColor === undefined) account.equippedNameColor = '';
    if (!account.exclusiveAvatars) account.exclusiveAvatars = [];
    
    return account;
  } catch {
    return null;
  }
}

// Set current account
export function setCurrentAccount(account: Account): void {
  localStorage.setItem(CURRENT_ACCOUNT_KEY, JSON.stringify(account));
  setSession(account.id);
}

// Logout current account
export function logoutAccount(): void {
  localStorage.removeItem(CURRENT_ACCOUNT_KEY);
  clearSession();
}

// Session management for persistent login
export function setSession(accountId: string): void {
  localStorage.setItem(SESSION_KEY, accountId);
}

export function getSession(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

// Update account details
export function updateAccount(accountId: string, updates: Partial<Account>): boolean {
  const accounts = getAllAccounts();
  const index = accounts.findIndex(acc => acc.id === accountId);
  
  if (index === -1) return false;

  accounts[index] = { ...accounts[index], ...updates };
  saveAccounts(accounts);

  // Update current account if it's the one being modified
  const current = getCurrentAccount();
  if (current && current.id === accountId) {
    setCurrentAccount(accounts[index]);
  }

  return true;
}

// Delete account
export function deleteAccount(accountId: string): boolean {
  const accounts = getAllAccounts();
  const filtered = accounts.filter(acc => acc.id !== accountId);
  
  if (filtered.length === accounts.length) return false;

  saveAccounts(filtered);

  // Clear current account if it's the one being deleted
  const current = getCurrentAccount();
  if (current && current.id === accountId) {
    logoutAccount();
  }

  return true;
}

// Get account by ID
export function getAccountById(accountId: string): Account | null {
  const accounts = getAllAccounts();
  const account = accounts.find(acc => acc.id === accountId) || null;
  if (account) {
    // Ensure all fields exist
    if (!account.friends) account.friends = [];
    if (!account.friendRequests) {
      account.friendRequests = { incoming: [], outgoing: [] };
    }
    if (account.uraniumBalance === undefined) account.uraniumBalance = 0;
    if (!account.purchasedPerks) account.purchasedPerks = [];
    if (account.equippedNameColor === undefined) account.equippedNameColor = '';
    if (!account.exclusiveAvatars) account.exclusiveAvatars = [];
  }
  return account;
}

// Get account by username
export function getAccountByUsername(username: string): Account | null {
  const accounts = getAllAccounts();
  const account = accounts.find(acc => acc.username.toLowerCase() === username.toLowerCase()) || null;
  if (account) {
    // Ensure all fields exist
    if (!account.friends) account.friends = [];
    if (!account.friendRequests) {
      account.friendRequests = { incoming: [], outgoing: [] };
    }
    if (account.uraniumBalance === undefined) account.uraniumBalance = 0;
    if (!account.purchasedPerks) account.purchasedPerks = [];
    if (account.equippedNameColor === undefined) account.equippedNameColor = '';
    if (!account.exclusiveAvatars) account.exclusiveAvatars = [];
  }
  return account;
}

// Initialize accounts (seed admin)
export function initializeAccounts(): void {
  seedAdminAccount();
}
