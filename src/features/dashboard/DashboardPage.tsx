import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  BellRing,
  ChevronRight,
  Handshake,
  PiggyBank,
  Plus,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { daysBetweenNowAnd, getMonthKey } from '../../lib/dateUtils';
import { formatDateTimeVN, toLocalDateInput } from '../../lib/formatters';
import { DynamicIcon } from '../../components/ui/Icons';
import { NavTab } from '../../components/layout/AppShell';
import { Transaction } from '../../types/finance.types';

interface DashboardPageProps {
  onNavigate: (tab: NavTab) => void;
  onQuickAdd: () => void;
  onEditTx: (tx: Transaction) => void;
  onOpenWallets: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  onQuickAdd,
  onEditTx,
  onOpenWallets,
}) => {
  const { transactions, categories, wallets, walletBalances, totalBalance, goals, budgets, debts } =
    useFinance();
  const { formatCurrency } = useTheme();

  const currentMonth = getMonthKey();
  const todayStr = toLocalDateInput();

  const hasLoggedToday = useMemo(
    () => transactions.some((t) => t.datetime.startsWith(todayStr)),
    [transactions, todayStr]
  );

  const urgentDebts = useMemo(
    () =>
      debts.filter((d) => d.status === 'open' && daysBetweenNowAnd(d.dueDate) <= 5),
    [debts]
  );

  const monthStats = useMemo(() => {
    const monthTxs = transactions.filter((t) => t.datetime.startsWith(currentMonth));
    const income = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const savings = income - expense;
    const rate = income > 0 ? Math.round((savings / income) * 100) : 0;
    return { income, expense, savings, rate, count: monthTxs.length };
  }, [transactions, currentMonth]);

  const spendingBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.kind === 'spending_limit' && b.period === currentMonth)
      .map((b) => {
        const spent = transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              t.datetime.startsWith(currentMonth) &&
              (!b.categoryId || t.categoryId === b.categoryId)
          )
          .reduce((s, t) => s + t.amount, 0);
        const pct = b.targetAmount > 0 ? Math.round((spent / b.targetAmount) * 100) : 0;
        const cat = b.categoryId ? categories.find((c) => c.id === b.categoryId) : null;
        return { ...b, spent, pct, label: cat ? cat.name : 'Tổng chi tiêu tháng' };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [budgets, transactions, categories, currentMonth]);

  const recentTxs = transactions.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Smart Daily / Debt Reminder Banner */}
      {(!hasLoggedToday || urgentDebts.length > 0) && (
        <div className="app-card bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-app-sm bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center shrink-0">
              <BellRing size={18} />
            </span>
            <div className="text-xs">
              <p className="font-bold text-slate-900 dark:text-white">
                {!hasLoggedToday
                  ? 'Hôm nay bạn chưa ghi chép khoản thu chi nào!'
                  : `Có ${urgentDebts.length} khoản trong Sổ nợ sắp đến hạn trả`}
              </p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                {!hasLoggedToday
                  ? 'Ghi lại ngay để báo cáo tháng và hạn mức chi tiêu luôn chính xác.'
                  : `${urgentDebts[0].personName} — còn ${formatCurrency(
                      urgentDebts[0].totalAmount - urgentDebts[0].paidAmount
                    )}`}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {!hasLoggedToday && (
              <button onClick={onQuickAdd} className="app-btn-primary px-3 py-1.5 text-xs font-bold">
                Ghi ngay
              </button>
            )}
            {urgentDebts.length > 0 && (
              <button
                onClick={() => onNavigate('debts')}
                className="px-3 py-1.5 text-xs font-bold rounded-app-sm bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center gap-1"
              >
                <Handshake size={14} /> Xem sổ nợ
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="app-card bg-gradient-to-br from-accent-600 to-accent-700 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium opacity-90">Tổng số dư hiện có</span>
            <WalletIcon size={18} className="opacity-85" />
          </div>
          <p className="text-2xl font-extrabold mt-2 tracking-tight">
            {formatCurrency(totalBalance)}
          </p>
          <p className="text-[11px] opacity-80 mt-1.5">
            Tổng hợp từ {wallets.length} nguồn tiền đang hoạt động
          </p>
        </div>

        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Thu nhập tháng này</span>
            <span className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft size={17} />
            </span>
          </div>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
            +{formatCurrency(monthStats.income)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">Kỳ {currentMonth}</p>
        </div>

        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Chi tiêu tháng này</span>
            <span className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
              <ArrowUpRight size={17} />
            </span>
          </div>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-2">
            -{formatCurrency(monthStats.expense)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">{monthStats.count} giao dịch trong tháng</p>
        </div>

        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tiết kiệm tháng này</span>
            <span className="w-8 h-8 rounded-full bg-accent-50 dark:bg-accent-500/15 text-accent-600 flex items-center justify-center">
              <TrendingUp size={17} />
            </span>
          </div>
          <p
            className={`text-xl font-extrabold mt-2 ${
              monthStats.savings >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'
            }`}
          >
            {formatCurrency(monthStats.savings)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Tỷ lệ tiết kiệm: <strong className="text-accent-600">{monthStats.rate}%</strong> thu nhập
          </p>
        </div>
      </div>

      {/* Wallets Strip + Manage/Transfer Button */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Nguồn tiền / Ví của bạn
          </h3>
          <button
            onClick={onOpenWallets}
            className="text-xs font-bold text-accent-600 hover:underline flex items-center gap-1"
          >
            <ArrowRightLeft size={13} /> Quản lý ví & Chuyển khoản
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {wallets.map((w) => (
            <div
              key={w.id}
              onClick={onOpenWallets}
              className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between cursor-pointer hover:border-accent-500/50 transition"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-app-sm flex items-center justify-center text-white"
                  style={{ backgroundColor: w.color }}
                >
                  <DynamicIcon name={w.icon} size={19} />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">{w.name}</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatCurrency(walletBalances[w.id] ?? 0)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent transactions */}
        <div className="lg:col-span-7 app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base">Giao dịch gần đây</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={onQuickAdd}
                className="text-xs font-semibold text-accent-600 hover:underline flex items-center gap-1"
              >
                <Plus size={14} /> Thêm mới
              </button>
              <button
                onClick={() => onNavigate('transactions')}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center"
              >
                Xem tất cả <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {recentTxs.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-10">Chưa có giao dịch nào.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTxs.map((tx) => {
                const cat = categories.find((c) => c.id === tx.categoryId);
                const wal = wallets.find((w) => w.id === tx.walletId);
                return (
                  <div
                    key={tx.id}
                    onClick={() => onEditTx(tx)}
                    className="py-3 flex items-center gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-app-sm transition"
                  >
                    <div
                      className="w-10 h-10 rounded-app-sm flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat?.color || '#64748b' }}
                    >
                      <DynamicIcon name={cat?.icon || 'Wallet'} size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{cat?.name || 'Khác'}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {tx.note || wal?.name} · {formatDateTimeVN(tx.datetime)}
                      </p>
                    </div>
                    <p
                      className={`text-sm font-bold whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column: Budgets + Saving Goals */}
        <div className="lg:col-span-5 space-y-6">
          <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Hạn mức chi tiêu tháng</h3>
              <button
                onClick={() => onNavigate('goals')}
                className="text-xs font-semibold text-accent-600 hover:underline flex items-center"
              >
                Quản lý <ChevronRight size={14} />
              </button>
            </div>
            {spendingBudgets.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Chưa thiết lập hạn mức tháng này.</p>
            ) : (
              <div className="space-y-3.5">
                {spendingBudgets.slice(0, 4).map((b) => {
                  const barColor =
                    b.pct >= 100
                      ? 'bg-rose-500'
                      : b.pct >= 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                  const badgeColor =
                    b.pct >= 100
                      ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/60'
                      : b.pct >= 80
                      ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60'
                      : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60';
                  return (
                    <div key={b.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold">{b.label}</span>
                        <span className={`px-1.5 py-0.5 rounded font-bold text-[11px] ${badgeColor}`}>
                          {b.pct}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${Math.min(100, b.pct)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                        <span>Đã chi: {formatCurrency(b.spent)}</span>
                        <span>Hạn mức: {formatCurrency(b.targetAmount)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <PiggyBank size={18} className="text-accent-600" />
                <h3 className="font-bold text-base">Mục tiêu tiết kiệm</h3>
              </div>
              <button
                onClick={() => onNavigate('goals')}
                className="text-xs font-semibold text-accent-600 hover:underline flex items-center"
              >
                Chi tiết <ChevronRight size={14} />
              </button>
            </div>
            {goals.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Chưa có mục tiêu tiết kiệm.</p>
            ) : (
              <div className="space-y-3.5">
                {goals.slice(0, 3).map((g) => {
                  const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                  return (
                    <div key={g.id} className="p-3 rounded-app-sm bg-slate-50 dark:bg-slate-800/60">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                            style={{ backgroundColor: g.color }}
                          >
                            <DynamicIcon name={g.icon} size={14} />
                          </span>
                          <span className="text-xs font-bold">{g.name}</span>
                        </div>
                        <span className="text-xs font-bold text-accent-600">{pct}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: g.color }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {formatCurrency(g.currentAmount)} / {formatCurrency(g.targetAmount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
