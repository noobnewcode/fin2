import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { buildMonthCalendar } from '../../lib/dateUtils';
import { formatDateVN, formatTimeVN, toLocalDateInput } from '../../lib/formatters';
import { DynamicIcon } from '../../components/ui/Icons';
import { Transaction } from '../../types/finance.types';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface CalendarPageProps {
  onAddForDate: (dateStr: string) => void;
  onEditTx: (tx: Transaction) => void;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ onAddForDate, onEditTx }) => {
  const { transactions, categories, wallets } = useFinance();
  const { formatCurrency } = useTheme();

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState<string>(toLocalDateInput(now));

  const cells = useMemo(() => buildMonthCalendar(viewYear, viewMonth), [viewYear, viewMonth]);

  const dailyTotals = useMemo(() => {
    const map: Record<string, { income: number; expense: number; count: number }> = {};
    transactions.forEach((tx) => {
      const dateStr = tx.datetime.slice(0, 10);
      if (!map[dateStr]) map[dateStr] = { income: 0, expense: 0, count: 0 };
      if (tx.type === 'income') map[dateStr].income += tx.amount;
      else map[dateStr].expense += tx.amount;
      map[dateStr].count += 1;
    });
    return map;
  }, [transactions]);

  const selectedDayTxs = useMemo(() => {
    return transactions
      .filter((t) => t.datetime.startsWith(selectedDate))
      .sort((a, b) => a.datetime.localeCompare(b.datetime)); // Chronological HH:mm order
  }, [transactions, selectedDate]);

  const selectedSummary = dailyTotals[selectedDate] || { income: 0, expense: 0, count: 0 };

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const jumpToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedDate(toLocalDateInput(t));
  };

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthTotal = useMemo(() => {
    let income = 0;
    let expense = 0;
    transactions.forEach((t) => {
      if (t.datetime.startsWith(monthPrefix)) {
        if (t.type === 'income') income += t.amount;
        else expense += t.amount;
      }
    });
    return { income, expense };
  }, [transactions, monthPrefix]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left: Monthly Calendar Grid */}
      <div className="xl:col-span-8 app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-app-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={16} />
            </button>
            <h3 className="text-base sm:text-lg font-extrabold min-w-[140px] text-center">
              Tháng {viewMonth + 1}/{viewYear}
            </h3>
            <button
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-app-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight size={16} />
            </button>
            <button
              onClick={jumpToday}
              className="px-3 py-1.5 text-xs font-semibold rounded-app-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Hôm nay
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-emerald-600 dark:text-emerald-400">
              Thu: +{formatCurrency(monthTotal.income, true)}
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              Chi: -{formatCurrency(monthTotal.expense, true)}
            </span>
          </div>
        </div>

        {/* Weekday header */}
        <div className="grid grid-cols-7 gap-1 mb-1.5">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-center text-xs font-bold text-slate-400 py-1.5">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar cells */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((cell) => {
            const stats = dailyTotals[cell.dateStr];
            const isSelected = selectedDate === cell.dateStr;
            return (
              <button
                key={cell.dateStr}
                onClick={() => setSelectedDate(cell.dateStr)}
                className={`min-h-[68px] sm:min-h-[86px] p-1.5 sm:p-2 rounded-app-sm border text-left flex flex-col justify-between transition ${
                  isSelected
                    ? 'border-accent-600 bg-accent-50/70 dark:bg-accent-500/15 ring-1 ring-accent-500'
                    : cell.isCurrentMonth
                    ? 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    : 'border-transparent bg-slate-50/60 dark:bg-slate-950/40 opacity-45'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                      cell.isToday
                        ? 'bg-accent-600 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  {stats && stats.count > 0 && (
                    <span className="hidden sm:inline text-[10px] text-slate-400 font-semibold">
                      {stats.count} gd
                    </span>
                  )}
                </div>

                {stats && (
                  <div className="space-y-0.5 mt-1 w-full">
                    {stats.income > 0 && (
                      <p className="text-[10px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400 truncate leading-tight">
                        +{formatCurrency(stats.income, true)}
                      </p>
                    )}
                    {stats.expense > 0 && (
                      <p className="text-[10px] sm:text-[11px] font-bold text-rose-600 dark:text-rose-400 truncate leading-tight">
                        -{formatCurrency(stats.expense, true)}
                      </p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Day Hourly Detail Panel */}
      <div className="xl:col-span-4 app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-400">Chi tiết theo khung giờ</p>
            <h3 className="text-base font-extrabold mt-0.5">Ngày {formatDateVN(selectedDate)}</h3>
          </div>
          <button
            onClick={() => onAddForDate(selectedDate)}
            className="app-btn-primary px-3 py-2 text-xs font-bold flex items-center gap-1"
          >
            <Plus size={14} /> Thêm giao dịch
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2.5 rounded-app-sm bg-emerald-50/70 dark:bg-emerald-950/30">
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">Tổng Thu</p>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              +{formatCurrency(selectedSummary.income)}
            </p>
          </div>
          <div className="p-2.5 rounded-app-sm bg-rose-50/70 dark:bg-rose-950/30">
            <p className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold">Tổng Chi</p>
            <p className="text-sm font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
              -{formatCurrency(selectedSummary.expense)}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pt-3 space-y-2.5">
          {selectedDayTxs.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400">
              Không có khoản thu chi nào trong ngày {formatDateVN(selectedDate)}.
            </div>
          ) : (
            selectedDayTxs.map((tx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              const wal = wallets.find((w) => w.id === tx.walletId);
              return (
                <div
                  key={tx.id}
                  onClick={() => onEditTx(tx)}
                  className="p-3 rounded-app-sm border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer flex items-start gap-3 transition"
                >
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="text-[11px] font-bold text-slate-500 flex items-center gap-0.5">
                      <Clock size={11} /> {formatTimeVN(tx.datetime)}
                    </span>
                    <div
                      className="w-8 h-8 rounded-app-sm flex items-center justify-center text-white"
                      style={{ backgroundColor: cat?.color || '#64748b' }}
                    >
                      <DynamicIcon name={cat?.icon || 'Wallet'} size={15} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold truncate">{cat?.name || 'Khác'}</p>
                      <p
                        className={`text-sm font-extrabold whitespace-nowrap ${
                          tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {tx.note || 'Không có ghi chú'} · {wal?.name}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
