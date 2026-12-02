import { DebtRecord, WalletTransfer } from '../types/finance.types';
import { STORAGE_KEYS, readUserRows, replaceUserRows } from '../lib/storage';

export function getUserDebts(userId: string): DebtRecord[] {
  return readUserRows<DebtRecord>(STORAGE_KEYS.DEBTS, userId).sort((a, b) =>
    a.dueDate.localeCompare(b.dueDate)
  );
}

export function saveUserDebts(userId: string, debts: DebtRecord[]): void {
  replaceUserRows(STORAGE_KEYS.DEBTS, userId, debts);
}

export function getUserTransfers(userId: string): WalletTransfer[] {
  return readUserRows<WalletTransfer>(STORAGE_KEYS.WALLET_TRANSFERS, userId).sort((a, b) =>
    b.datetime.localeCompare(a.datetime)
  );
}

export function saveUserTransfers(userId: string, transfers: WalletTransfer[]): void {
  replaceUserRows(STORAGE_KEYS.WALLET_TRANSFERS, userId, transfers);
}
