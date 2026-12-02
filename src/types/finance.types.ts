export type TransactionType = 'income' | 'expense';
export type WalletType = 'cash' | 'bank' | 'ewallet' | 'credit' | 'savings';

export interface Wallet {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  icon: string;
  color: string;
}

export interface WalletTransfer {
  id: string;
  userId: string;
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  datetime: string;
  note: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  datetime: string; // YYYY-MM-DDTHH:mm
  categoryId: string;
  walletId: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  icon: string;
  color: string;
  status: 'active' | 'completed';
  createdAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  userId: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  datetime: string;
  note?: string;
}

export interface BudgetTarget {
  id: string;
  userId: string;
  kind: 'spending_limit' | 'income_target';
  scope: 'monthly' | 'yearly';
  period: string; // YYYY-MM or YYYY
  categoryId: string | null;
  targetAmount: number;
  alert80Triggered: boolean;
  alert100Triggered: boolean;
}

export type DebtDirection = 'lend' | 'borrow'; // lend = cho vay (phải thu), borrow = đi vay (phải trả)

export interface DebtRecord {
  id: string;
  userId: string;
  direction: DebtDirection;
  personName: string;
  totalAmount: number;
  paidAmount: number;
  startDate: string; // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD
  note: string;
  status: 'open' | 'settled';
  createdAt: string;
}
