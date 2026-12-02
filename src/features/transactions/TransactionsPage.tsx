import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { DynamicIcon } from '../../components/ui/Icons';
import { formatDateTimeVN } from '../../lib/formatters';
import { Transaction } from '../../types/finance.types';

interface TransactionsPageProps {
  onQuickAdd: () => void;
  onEditTx: (tx: Transaction) => void;
  onOpenCategoryManager: () => void;
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  onQuickAdd,
  onEditTx,
  onOpenCategoryManager,
}) => {
  const { transactions, categories, wallets, deleteTransaction, exportTransactionsCSV } = useFinance();
  const { formatCurrency } = useTheme();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [catFilter, setCatFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');

  const availableMonths = useMemo(() => {
    const set = new Set(transactions.map((t) => t.datetime.slice(0, 7)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (catFilter !== 'all' && t.categoryId !== catFilter) return false;
      if (walletFilter !== 'all' && t.walletId !== walletFilter) return false;
      if (monthFilter !== 'all' && !t.datetime.startsWith(monthFilter)) return false;
      if (q) {
        const catName = categories.find((c) => c.id === t.categoryId)?.name.toLowerCase() ?? '';
        const walName = wallets.find((w) => w.id === t.walletId)?.name.toLowerCase() ?? '';
        if (!t.note.toLowerCase().includes(q) && !catName.includes(q) && !walName.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [transactions, categories, wallets, search, typeFilter, catFilter, walletFilter, monthFilter]);

  const summary = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onQuickAdd}
            className="app-btn-primary px-4 py-2 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus size={16} /> Ghi chép mới
          </button>
          <button
            onClick={onOpenCategoryManager}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-app-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <SlidersHorizontal size={15} /> Quản lý danh mục
          </button>
        </div>
        <button
          onClick={exportTransactionsCSV}
          className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-app-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
        >
          <Download size={15} /> Xuất CSV
        </button>
      </div>

      {/* Filters */}
      <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm ghi chú, danh mục..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'income' | 'expense')}
          className="px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="all">Tất cả Thu & Chi</option>
          <option value="expense">Chỉ Chi tiêu</option>
          <option value="income">Chỉ Thu nhập</option>
        </select>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="all">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.type === 'income' ? 'Thu' : 'Chi'})
            </option>
          ))}
        </select>

        <select
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="all">Tất cả nguồn tiền</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="all">Tất cả các tháng</option>
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              Tháng {m.split('-')[1]}/{m.split('-')[0]}
            </option>
          ))}
        </select>
      </div>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-400">Tổng Thu (đang lọc)</p>
          <p className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            +{formatCurrency(summary.income)}
          </p>
        </div>
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-400">Tổng Chi (đang lọc)</p>
          <p className="text-sm sm:text-base font-extrabold text-rose-600 dark:text-rose-400 mt-1">
            -{formatCurrency(summary.expense)}
          </p>
        </div>
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-400">Chênh lệch ({filtered.length} gd)</p>
          <p className="text-sm sm:text-base font-extrabold mt-1">{formatCurrency(summary.net)}</p>
        </div>
      </div>

      {/* Transaction List */}
      <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">
            Không tìm thấy giao dịch nào khớp bộ lọc.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((tx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              const wal = wallets.find((w) => w.id === tx.walletId);
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-app-sm transition"
                >
                  <div
                    className="w-10 h-10 rounded-app-sm flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat?.color || '#64748b' }}
                  >
                    <DynamicIcon name={cat?.icon || 'Wallet'} size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold truncate">{cat?.name || 'Khác'}</p>
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                        {wal?.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {tx.note || 'Không có ghi chú'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTimeVN(tx.datetime)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-extrabold ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <button
                        onClick={() => onEditTx(tx)}
                        className="p-1 text-slate-400 hover:text-accent-600 transition"
                        title="Sửa"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Xóa giao dịch này?')) deleteTransaction(tx.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-500 transition"
                        title="Xóa"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
