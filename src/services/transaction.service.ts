import { Transaction } from '../types/finance.types';
import { STORAGE_KEYS, readUserRows, replaceUserRows } from '../lib/storage';

export function getUserTransactions(userId: string): Transaction[] {
  return readUserRows<Transaction>(STORAGE_KEYS.TRANSACTIONS, userId).sort((a, b) =>
    b.datetime.localeCompare(a.datetime)
  );
}

export function saveUserTransactions(userId: string, txs: Transaction[]): void {
  replaceUserRows(STORAGE_KEYS.TRANSACTIONS, userId, txs);
}
