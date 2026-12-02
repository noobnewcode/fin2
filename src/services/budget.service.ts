import { BudgetTarget } from '../types/finance.types';
import { STORAGE_KEYS, readUserRows, replaceUserRows } from '../lib/storage';

export function getUserBudgets(userId: string): BudgetTarget[] {
  return readUserRows<BudgetTarget>(STORAGE_KEYS.BUDGETS, userId);
}

export function saveUserBudgets(userId: string, budgets: BudgetTarget[]): void {
  replaceUserRows(STORAGE_KEYS.BUDGETS, userId, budgets);
}
