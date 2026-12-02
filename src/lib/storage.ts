const PREFIX = 'fintrack_pro_v1_';

export const STORAGE_KEYS = {
  USERS: `${PREFIX}users`,
  SESSION: `${PREFIX}session`,
  PREFERENCES: `${PREFIX}preferences`,
  WALLETS: `${PREFIX}wallets`,
  WALLET_TRANSFERS: `${PREFIX}wallet_transfers`,
  CATEGORIES: `${PREFIX}categories`,
  TRANSACTIONS: `${PREFIX}transactions`,
  GOALS: `${PREFIX}goals`,
  GOAL_CONTRIBUTIONS: `${PREFIX}goal_contributions`,
  BUDGETS: `${PREFIX}budgets`,
  DEBTS: `${PREFIX}debts`,
  REMINDERS: `${PREFIX}reminders`,
  NOTIFICATIONS: `${PREFIX}notifications`,
  OTP_STORE: `${PREFIX}otp_store`,
  EMAILJS_CONFIG: `${PREFIX}emailjs_config`,
} as const;

export function readTable<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeTable<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function readUserRows<T extends { userId: string }>(key: string, userId: string): T[] {
  const all = readTable<T[]>(key, []);
  return all.filter((row) => row.userId === userId);
}

export function replaceUserRows<T extends { userId: string }>(
  key: string,
  userId: string,
  userRows: T[]
): void {
  const all = readTable<T[]>(key, []);
  const others = all.filter((row) => row.userId !== userId);
  writeTable(key, [...others, ...userRows]);
}
