import { Category, Wallet } from '../types/finance.types';
import { generateId } from '../lib/crypto';
import { STORAGE_KEYS, readUserRows, replaceUserRows } from '../lib/storage';

export const DEFAULT_EXPENSE_CATEGORIES: Omit<Category, 'id' | 'userId'>[] = [
  { name: 'Ăn uống', type: 'expense', icon: 'Utensils', color: '#ef4444', isDefault: true },
  { name: 'Di chuyển', type: 'expense', icon: 'Car', color: '#f97316', isDefault: true },
  { name: 'Hóa đơn', type: 'expense', icon: 'Receipt', color: '#eab308', isDefault: true },
  { name: 'Mua sắm', type: 'expense', icon: 'ShoppingBag', color: '#ec4899', isDefault: true },
  { name: 'Giải trí', type: 'expense', icon: 'Gamepad2', color: '#8b5cf6', isDefault: true },
  { name: 'Sức khỏe', type: 'expense', icon: 'HeartPulse', color: '#10b981', isDefault: true },
  { name: 'Giáo dục', type: 'expense', icon: 'GraduationCap', color: '#3b82f6', isDefault: true },
  { name: 'Nhà cửa', type: 'expense', icon: 'Home', color: '#06b6d4', isDefault: true },
  { name: 'Chi khác', type: 'expense', icon: 'MoreHorizontal', color: '#64748b', isDefault: true },
];

export const DEFAULT_INCOME_CATEGORIES: Omit<Category, 'id' | 'userId'>[] = [
  { name: 'Lương', type: 'income', icon: 'Briefcase', color: '#10b981', isDefault: true },
  { name: 'Thưởng', type: 'income', icon: 'Gift', color: '#14b8a6', isDefault: true },
  { name: 'Đầu tư', type: 'income', icon: 'TrendingUp', color: '#3b82f6', isDefault: true },
  { name: 'Thu nhập phụ', type: 'income', icon: 'Sparkles', color: '#8b5cf6', isDefault: true },
  { name: 'Thu khác', type: 'income', icon: 'PlusCircle', color: '#64748b', isDefault: true },
];

export const DEFAULT_WALLETS: Omit<Wallet, 'id' | 'userId'>[] = [
  { name: 'Tiền mặt', type: 'cash', initialBalance: 2000000, icon: 'Banknote', color: '#10b981' },
  { name: 'Ngân hàng', type: 'bank', initialBalance: 15000000, icon: 'Landmark', color: '#2563eb' },
  { name: 'Ví điện tử', type: 'ewallet', initialBalance: 1500000, icon: 'Smartphone', color: '#ec4899' },
];

export function initDefaultsForUser(userId: string): { categories: Category[]; wallets: Wallet[] } {
  const existingCats = readUserRows<Category>(STORAGE_KEYS.CATEGORIES, userId);
  const existingWallets = readUserRows<Wallet>(STORAGE_KEYS.WALLETS, userId);

  let categories = existingCats;
  if (categories.length === 0) {
    categories = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES].map((c) => ({
      ...c,
      id: generateId(),
      userId,
    }));
    replaceUserRows(STORAGE_KEYS.CATEGORIES, userId, categories);
  }

  let wallets = existingWallets;
  if (wallets.length === 0) {
    wallets = DEFAULT_WALLETS.map((w) => ({
      ...w,
      id: generateId(),
      userId,
    }));
    replaceUserRows(STORAGE_KEYS.WALLETS, userId, wallets);
  }

  return { categories, wallets };
}

export function getUserCategories(userId: string): Category[] {
  return readUserRows<Category>(STORAGE_KEYS.CATEGORIES, userId);
}

export function saveUserCategories(userId: string, categories: Category[]): void {
  replaceUserRows(STORAGE_KEYS.CATEGORIES, userId, categories);
}

export function getUserWallets(userId: string): Wallet[] {
  return readUserRows<Wallet>(STORAGE_KEYS.WALLETS, userId);
}

export function saveUserWallets(userId: string, wallets: Wallet[]): void {
  replaceUserRows(STORAGE_KEYS.WALLETS, userId, wallets);
}
