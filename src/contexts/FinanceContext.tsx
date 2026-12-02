import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  BudgetTarget,
  Category,
  DebtRecord,
  GoalContribution,
  SavingGoal,
  Transaction,
  Wallet,
  WalletTransfer,
} from '../types/finance.types';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';
import { generateId } from '../lib/crypto';
import { formatMoney, toLocalDateTimeInput } from '../lib/formatters';
import {
  getUserCategories,
  getUserWallets,
  initDefaultsForUser,
  saveUserCategories,
  saveUserWallets,
} from '../services/category.service';
import { getUserTransactions, saveUserTransactions } from '../services/transaction.service';
import {
  getUserGoalContributions,
  getUserGoals,
  saveUserGoalContributions,
  saveUserGoals,
} from '../services/goal.service';
import { getUserBudgets, saveUserBudgets } from '../services/budget.service';
import {
  getUserDebts,
  getUserTransfers,
  saveUserDebts,
  saveUserTransfers,
} from '../services/debt.service';

interface FinanceContextValue {
  transactions: Transaction[];
  categories: Category[];
  wallets: Wallet[];
  transfers: WalletTransfer[];
  walletBalances: Record<string, number>;
  totalBalance: number;
  goals: SavingGoal[];
  contributions: GoalContribution[];
  budgets: BudgetTarget[];
  debts: DebtRecord[];
  addTransaction: (tx: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  addCategory: (cat: Omit<Category, 'id' | 'userId' | 'isDefault'>) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  addWallet: (wallet: Omit<Wallet, 'id' | 'userId'>) => void;
  updateWallet: (id: string, patch: Partial<Wallet>) => void;
  deleteWallet: (id: string) => void;
  transferBetweenWallets: (fromId: string, toId: string, amount: number, note?: string) => void;
  addGoal: (goal: Omit<SavingGoal, 'id' | 'userId' | 'status' | 'createdAt'>) => void;
  updateGoal: (id: string, patch: Partial<SavingGoal>) => void;
  deleteGoal: (id: string) => void;
  contributeGoal: (goalId: string, type: 'deposit' | 'withdraw', amount: number, note?: string) => void;
  upsertBudget: (budget: Omit<BudgetTarget, 'id' | 'userId' | 'alert80Triggered' | 'alert100Triggered'>) => void;
  deleteBudget: (id: string) => void;
  addDebt: (debt: Omit<DebtRecord, 'id' | 'userId' | 'status' | 'createdAt'>) => void;
  updateDebt: (id: string, patch: Partial<DebtRecord>) => void;
  deleteDebt: (id: string) => void;
  recordDebtPayment: (debtId: string, amount: number, walletId?: string, createTx?: boolean) => void;
  exportTransactionsCSV: () => void;
  exportFullBackupJSON: () => void;
  importFullBackupJSON: (jsonText: string) => void;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { addNotification, pushToast } = useNotifications();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transfers, setTransfers] = useState<WalletTransfer[]>([]);
  const [goals, setGoals] = useState<SavingGoal[]>([]);
  const [contributions, setContributions] = useState<GoalContribution[]>([]);
  const [budgets, setBudgets] = useState<BudgetTarget[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setCategories([]);
      setWallets([]);
      setTransfers([]);
      setGoals([]);
      setContributions([]);
      setBudgets([]);
      setDebts([]);
      return;
    }
    const { categories: initCats, wallets: initWals } = initDefaultsForUser(user.id);
    setCategories(initCats.length ? initCats : getUserCategories(user.id));
    setWallets(initWals.length ? initWals : getUserWallets(user.id));
    setTransfers(getUserTransfers(user.id));
    setTransactions(getUserTransactions(user.id));
    setGoals(getUserGoals(user.id));
    setContributions(getUserGoalContributions(user.id));
    setBudgets(getUserBudgets(user.id));
    setDebts(getUserDebts(user.id));
  }, [user]);

  const walletBalances = useMemo(() => {
    const map: Record<string, number> = {};
    wallets.forEach((w) => {
      map[w.id] = w.initialBalance;
    });
    transactions.forEach((tx) => {
      if (map[tx.walletId] === undefined) map[tx.walletId] = 0;
      map[tx.walletId] += tx.type === 'income' ? tx.amount : -tx.amount;
    });
    transfers.forEach((tr) => {
      if (map[tr.fromWalletId] !== undefined) map[tr.fromWalletId] -= tr.amount;
      if (map[tr.toWalletId] !== undefined) map[tr.toWalletId] += tr.amount;
    });
    return map;
  }, [wallets, transactions, transfers]);

  const totalBalance = useMemo(
    () => Object.values(walletBalances).reduce((sum, v) => sum + v, 0),
    [walletBalances]
  );

  const evaluateBudgetAlerts = (nextTransactions: Transaction[], currentBudgets: BudgetTarget[]) => {
    if (!user) return;
    let changed = false;
    const updatedBudgets = currentBudgets.map((b) => {
      if (b.kind !== 'spending_limit' || b.targetAmount <= 0) return b;
      const spent = nextTransactions
        .filter((tx) => {
          if (tx.type !== 'expense') return false;
          if (!tx.datetime.startsWith(b.period)) return false;
          if (b.categoryId && tx.categoryId !== b.categoryId) return false;
          return true;
        })
        .reduce((sum, tx) => sum + tx.amount, 0);

      const pct = (spent / b.targetAmount) * 100;
      const label = b.categoryId
        ? categories.find((c) => c.id === b.categoryId)?.name ?? 'Danh mục'
        : 'Tổng chi tiêu';

      let alert80 = b.alert80Triggered;
      let alert100 = b.alert100Triggered;

      if (pct >= 100 && !alert100) {
        alert100 = true;
        alert80 = true;
        changed = true;
        addNotification({
          category: 'budget_exceeded',
          title: `Vượt hạn mức chi tiêu: ${label}`,
          message: `Bạn đã chi ${formatMoney(spent)} (${Math.round(pct)}% hạn mức ${formatMoney(
            b.targetAmount
          )}) trong kỳ ${b.period}.`,
          actionTab: 'goals',
        });
      } else if (pct >= 80 && pct < 100 && !alert80) {
        alert80 = true;
        changed = true;
        addNotification({
          category: 'budget_warning',
          title: `Sắp chạm hạn mức: ${label}`,
          message: `Bạn đã chi ${Math.round(pct)}% hạn mức (${formatMoney(spent)} / ${formatMoney(
            b.targetAmount
          )}) trong kỳ ${b.period}.`,
          actionTab: 'goals',
        });
      } else if (pct < 80 && (alert80 || alert100)) {
        alert80 = false;
        alert100 = false;
        changed = true;
      }

      return { ...b, alert80Triggered: alert80, alert100Triggered: alert100 };
    });

    if (changed) {
      setBudgets(updatedBudgets);
      saveUserBudgets(user.id, updatedBudgets);
    }
  };

  const addTransaction = (tx: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user) return;
    const now = new Date().toISOString();
    const created: Transaction = {
      ...tx,
      id: generateId(),
      userId: user.id,
      createdAt: now,
      updatedAt: now,
    };
    const next = [created, ...transactions].sort((a, b) => b.datetime.localeCompare(a.datetime));
    setTransactions(next);
    saveUserTransactions(user.id, next);
    pushToast({
      type: 'success',
      title: tx.type === 'income' ? 'Đã ghi nhận khoản thu' : 'Đã ghi nhận khoản chi',
      message: formatMoney(tx.amount),
    });
    if (tx.type === 'expense') {
      evaluateBudgetAlerts(next, budgets);
    }
  };

  const updateTransaction = (id: string, patch: Partial<Transaction>) => {
    if (!user) return;
    const next = transactions
      .map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t))
      .sort((a, b) => b.datetime.localeCompare(a.datetime));
    setTransactions(next);
    saveUserTransactions(user.id, next);
    pushToast({ type: 'success', title: 'Đã cập nhật giao dịch' });
    evaluateBudgetAlerts(next, budgets);
  };

  const deleteTransaction = (id: string) => {
    if (!user) return;
    const next = transactions.filter((t) => t.id !== id);
    setTransactions(next);
    saveUserTransactions(user.id, next);
    pushToast({ type: 'info', title: 'Đã xóa giao dịch' });
    evaluateBudgetAlerts(next, budgets);
  };

  const addCategory = (cat: Omit<Category, 'id' | 'userId' | 'isDefault'>) => {
    if (!user) return;
    const created: Category = { ...cat, id: generateId(), userId: user.id, isDefault: false };
    const next = [...categories, created];
    setCategories(next);
    saveUserCategories(user.id, next);
    pushToast({ type: 'success', title: `Đã thêm danh mục "${cat.name}"` });
  };

  const updateCategory = (id: string, patch: Partial<Category>) => {
    if (!user) return;
    const next = categories.map((c) => (c.id === id ? { ...c, ...patch } : c));
    setCategories(next);
    saveUserCategories(user.id, next);
    pushToast({ type: 'success', title: 'Đã cập nhật danh mục' });
  };

  const deleteCategory = (id: string) => {
    if (!user) return;
    const inUse = transactions.some((t) => t.categoryId === id);
    if (inUse) {
      pushToast({
        type: 'error',
        title: 'Không thể xóa danh mục này',
        message: 'Danh mục đang được sử dụng bởi một hoặc nhiều giao dịch.',
      });
      return;
    }
    const next = categories.filter((c) => c.id !== id);
    setCategories(next);
    saveUserCategories(user.id, next);
    pushToast({ type: 'info', title: 'Đã xóa danh mục' });
  };

  // Wallets CRUD & Transfer
  const addWallet = (wallet: Omit<Wallet, 'id' | 'userId'>) => {
    if (!user) return;
    const created: Wallet = { ...wallet, id: generateId(), userId: user.id };
    const next = [...wallets, created];
    setWallets(next);
    saveUserWallets(user.id, next);
    pushToast({ type: 'success', title: `Đã thêm ví "${wallet.name}"` });
  };

  const updateWallet = (id: string, patch: Partial<Wallet>) => {
    if (!user) return;
    const next = wallets.map((w) => (w.id === id ? { ...w, ...patch } : w));
    setWallets(next);
    saveUserWallets(user.id, next);
    pushToast({ type: 'success', title: 'Đã cập nhật nguồn tiền' });
  };

  const deleteWallet = (id: string) => {
    if (!user) return;
    if (wallets.length <= 1) {
      pushToast({ type: 'error', title: 'Phải giữ lại ít nhất 1 nguồn tiền' });
      return;
    }
    if (transactions.some((t) => t.walletId === id)) {
      pushToast({
        type: 'error',
        title: 'Không thể xóa ví này',
        message: 'Ví đang có giao dịch gắn kèm. Hãy sửa hoặc xóa giao dịch trước.',
      });
      return;
    }
    const next = wallets.filter((w) => w.id !== id);
    setWallets(next);
    saveUserWallets(user.id, next);
    pushToast({ type: 'info', title: 'Đã xóa nguồn tiền' });
  };

  const transferBetweenWallets = (fromId: string, toId: string, amount: number, note?: string) => {
    if (!user || fromId === toId || amount <= 0) return;
    const tr: WalletTransfer = {
      id: generateId(),
      userId: user.id,
      fromWalletId: fromId,
      toWalletId: toId,
      amount,
      datetime: toLocalDateTimeInput(),
      note: note?.trim() || 'Chuyển tiền nội bộ giữa các ví',
    };
    const next = [tr, ...transfers];
    setTransfers(next);
    saveUserTransfers(user.id, next);
    const fromName = wallets.find((w) => w.id === fromId)?.name || 'Ví nguồn';
    const toName = wallets.find((w) => w.id === toId)?.name || 'Ví đích';
    pushToast({
      type: 'success',
      title: 'Chuyển tiền giữa ví thành công',
      message: `${fromName} → ${toName}: ${formatMoney(amount)}`,
    });
  };

  const addGoal = (goal: Omit<SavingGoal, 'id' | 'userId' | 'status' | 'createdAt'>) => {
    if (!user) return;
    const status = goal.currentAmount >= goal.targetAmount ? 'completed' : 'active';
    const created: SavingGoal = {
      ...goal,
      id: generateId(),
      userId: user.id,
      status,
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...goals];
    setGoals(next);
    saveUserGoals(user.id, next);
    pushToast({ type: 'success', title: `Đã tạo mục tiêu "${goal.name}"` });
  };

  const updateGoal = (id: string, patch: Partial<SavingGoal>) => {
    if (!user) return;
    const next = goals.map((g) => {
      if (g.id !== id) return g;
      const merged = { ...g, ...patch };
      merged.status = merged.currentAmount >= merged.targetAmount ? 'completed' : 'active';
      return merged;
    });
    setGoals(next);
    saveUserGoals(user.id, next);
    pushToast({ type: 'success', title: 'Đã cập nhật mục tiêu tiết kiệm' });
  };

  const deleteGoal = (id: string) => {
    if (!user) return;
    const next = goals.filter((g) => g.id !== id);
    setGoals(next);
    saveUserGoals(user.id, next);
    const nextContrib = contributions.filter((c) => c.goalId !== id);
    setContributions(nextContrib);
    saveUserGoalContributions(user.id, nextContrib);
    pushToast({ type: 'info', title: 'Đã xóa mục tiêu tiết kiệm' });
  };

  const contributeGoal = (
    goalId: string,
    type: 'deposit' | 'withdraw',
    amount: number,
    note?: string
  ) => {
    if (!user || amount <= 0) return;
    const target = goals.find((g) => g.id === goalId);
    if (!target) return;

    const wasCompleted = target.status === 'completed';
    const nextAmount =
      type === 'deposit'
        ? target.currentAmount + amount
        : Math.max(0, target.currentAmount - amount);
    const isNowCompleted = nextAmount >= target.targetAmount;

    const nextGoals = goals.map((g) =>
      g.id === goalId
        ? { ...g, currentAmount: nextAmount, status: (isNowCompleted ? 'completed' : 'active') as 'active' | 'completed' }
        : g
    );
    setGoals(nextGoals);
    saveUserGoals(user.id, nextGoals);

    const record: GoalContribution = {
      id: generateId(),
      goalId,
      userId: user.id,
      type,
      amount,
      datetime: toLocalDateTimeInput(),
      note: note?.trim() || (type === 'deposit' ? 'Nạp tiền vào mục tiêu' : 'Rút tiền từ mục tiêu'),
    };
    const nextContribs = [record, ...contributions];
    setContributions(nextContribs);
    saveUserGoalContributions(user.id, nextContribs);

    if (isNowCompleted && !wasCompleted) {
      addNotification({
        category: 'goal_completed',
        title: `Chúc mừng! Hoàn thành mục tiêu "${target.name}"`,
        message: `Bạn đã đạt ${formatMoney(nextAmount)} / ${formatMoney(target.targetAmount)}!`,
        actionTab: 'goals',
      });
    } else {
      pushToast({
        type: 'success',
        title: type === 'deposit' ? 'Đã nạp tiền vào mục tiêu' : 'Đã rút tiền từ mục tiêu',
        message: `${target.name}: ${formatMoney(amount)}`,
      });
    }
  };

  const upsertBudget = (
    budget: Omit<BudgetTarget, 'id' | 'userId' | 'alert80Triggered' | 'alert100Triggered'>
  ) => {
    if (!user) return;
    const existingIdx = budgets.findIndex(
      (b) =>
        b.kind === budget.kind &&
        b.scope === budget.scope &&
        b.period === budget.period &&
        b.categoryId === budget.categoryId
    );
    let next: BudgetTarget[];
    if (existingIdx >= 0) {
      next = budgets.map((b, idx) =>
        idx === existingIdx
          ? { ...b, targetAmount: budget.targetAmount, alert80Triggered: false, alert100Triggered: false }
          : b
      );
    } else {
      const created: BudgetTarget = {
        ...budget,
        id: generateId(),
        userId: user.id,
        alert80Triggered: false,
        alert100Triggered: false,
      };
      next = [created, ...budgets];
    }
    setBudgets(next);
    saveUserBudgets(user.id, next);
    pushToast({ type: 'success', title: 'Đã lưu mục tiêu / hạn mức' });
    evaluateBudgetAlerts(transactions, next);
  };

  const deleteBudget = (id: string) => {
    if (!user) return;
    const next = budgets.filter((b) => b.id !== id);
    setBudgets(next);
    saveUserBudgets(user.id, next);
    pushToast({ type: 'info', title: 'Đã xóa hạn mức' });
  };

  // Debts CRUD & Payment
  const addDebt = (debt: Omit<DebtRecord, 'id' | 'userId' | 'status' | 'createdAt'>) => {
    if (!user) return;
    const created: DebtRecord = {
      ...debt,
      id: generateId(),
      userId: user.id,
      status: debt.paidAmount >= debt.totalAmount ? 'settled' : 'open',
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...debts].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    setDebts(next);
    saveUserDebts(user.id, next);
    pushToast({
      type: 'success',
      title: debt.direction === 'lend' ? 'Đã thêm khoản cho vay' : 'Đã thêm khoản đi vay',
      message: `${debt.personName}: ${formatMoney(debt.totalAmount)}`,
    });
  };

  const updateDebt = (id: string, patch: Partial<DebtRecord>) => {
    if (!user) return;
    const next = debts.map((d) => {
      if (d.id !== id) return d;
      const merged = { ...d, ...patch };
      merged.status = merged.paidAmount >= merged.totalAmount ? 'settled' : 'open';
      return merged;
    });
    setDebts(next);
    saveUserDebts(user.id, next);
    pushToast({ type: 'success', title: 'Đã cập nhật sổ nợ' });
  };

  const deleteDebt = (id: string) => {
    if (!user) return;
    const next = debts.filter((d) => d.id !== id);
    setDebts(next);
    saveUserDebts(user.id, next);
    pushToast({ type: 'info', title: 'Đã xóa bản ghi sổ nợ' });
  };

  const recordDebtPayment = (debtId: string, amount: number, walletId?: string, createTx = true) => {
    if (!user || amount <= 0) return;
    const target = debts.find((d) => d.id === debtId);
    if (!target) return;

    const nextPaid = Math.min(target.totalAmount, target.paidAmount + amount);
    const isSettled = nextPaid >= target.totalAmount;
    const nextDebts = debts.map((d) =>
      d.id === debtId
        ? { ...d, paidAmount: nextPaid, status: (isSettled ? 'settled' : 'open') as 'open' | 'settled' }
        : d
    );
    setDebts(nextDebts);
    saveUserDebts(user.id, nextDebts);

    if (createTx && walletId) {
      const txType = target.direction === 'lend' ? 'income' : 'expense';
      const fallbackCat =
        categories.find((c) => c.type === txType && (c.name === 'Thu khác' || c.name === 'Chi khác')) ||
        categories.find((c) => c.type === txType);
      if (fallbackCat) {
        addTransaction({
          type: txType,
          amount,
          datetime: toLocalDateTimeInput(),
          categoryId: fallbackCat.id,
          walletId,
          note:
            target.direction === 'lend'
              ? `Thu nợ từ ${target.personName}`
              : `Trả nợ cho ${target.personName}`,
        });
      }
    } else {
      pushToast({
        type: 'success',
        title: isSettled ? `Đã tất toán với ${target.personName}!` : 'Đã ghi nhận thanh toán nợ',
        message: formatMoney(amount),
      });
    }
  };

  const exportTransactionsCSV = () => {
    const header = ['Thời gian', 'Loại', 'Danh mục', 'Nguồn tiền', 'Số tiền (VNĐ)', 'Ghi chú'];
    const rows = transactions.map((tx) => {
      const cat = categories.find((c) => c.id === tx.categoryId)?.name ?? '';
      const wal = wallets.find((w) => w.id === tx.walletId)?.name ?? '';
      return [
        tx.datetime.replace('T', ' '),
        tx.type === 'income' ? 'Thu nhập' : 'Chi tiêu',
        `"${cat.replace(/"/g, '""')}"`,
        `"${wal.replace(/"/g, '""')}"`,
        tx.type === 'income' ? tx.amount : -tx.amount,
        `"${(tx.note || '').replace(/"/g, '""')}"`,
      ].join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fintrack-giaodich-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Đã xuất file CSV giao dịch' });
  };

  const exportFullBackupJSON = () => {
    if (!user) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      version: '2.0.0',
      wallets,
      transfers,
      categories,
      transactions,
      goals,
      contributions,
      budgets,
      debts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fintrack-backup-${user.email}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Đã tải xuống bản sao lưu JSON' });
  };

  const importFullBackupJSON = (jsonText: string) => {
    if (!user) return;
    try {
      const data = JSON.parse(jsonText);
      if (!Array.isArray(data.transactions) || !Array.isArray(data.categories)) {
        throw new Error('File sao lưu không đúng định dạng.');
      }
      const rebind = <T extends { userId: string }>(arr: T[]) =>
        arr.map((item) => ({ ...item, userId: user.id }));
      const nextWallets = Array.isArray(data.wallets) ? rebind<Wallet>(data.wallets) : wallets;
      const nextTransfers = Array.isArray(data.transfers) ? rebind<WalletTransfer>(data.transfers) : [];
      const nextCats = rebind<Category>(data.categories);
      const nextTxs = rebind<Transaction>(data.transactions);
      const nextGoals = Array.isArray(data.goals) ? rebind<SavingGoal>(data.goals) : [];
      const nextContribs = Array.isArray(data.contributions)
        ? rebind<GoalContribution>(data.contributions)
        : [];
      const nextBudgets = Array.isArray(data.budgets) ? rebind<BudgetTarget>(data.budgets) : [];
      const nextDebts = Array.isArray(data.debts) ? rebind<DebtRecord>(data.debts) : [];

      saveUserWallets(user.id, nextWallets);
      saveUserTransfers(user.id, nextTransfers);
      saveUserCategories(user.id, nextCats);
      saveUserTransactions(user.id, nextTxs);
      saveUserGoals(user.id, nextGoals);
      saveUserGoalContributions(user.id, nextContribs);
      saveUserBudgets(user.id, nextBudgets);
      saveUserDebts(user.id, nextDebts);

      setWallets(nextWallets);
      setTransfers(nextTransfers);
      setCategories(nextCats);
      setTransactions(nextTxs);
      setGoals(nextGoals);
      setContributions(nextContribs);
      setBudgets(nextBudgets);
      setDebts(nextDebts);

      pushToast({ type: 'success', title: 'Khôi phục dữ liệu thành công!' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Khôi phục thất bại',
        message: err instanceof Error ? err.message : 'File JSON không hợp lệ.',
      });
    }
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        categories,
        wallets,
        transfers,
        walletBalances,
        totalBalance,
        goals,
        contributions,
        budgets,
        debts,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addCategory,
        updateCategory,
        deleteCategory,
        addWallet,
        updateWallet,
        deleteWallet,
        transferBetweenWallets,
        addGoal,
        updateGoal,
        deleteGoal,
        contributeGoal,
        upsertBudget,
        deleteBudget,
        addDebt,
        updateDebt,
        deleteDebt,
        recordDebtPayment,
        exportTransactionsCSV,
        exportFullBackupJSON,
        importFullBackupJSON,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
}
