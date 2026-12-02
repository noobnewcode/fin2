import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, FilterX, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { DynamicIcon } from '../../components/ui/Icons';
import { formatDateTimeVN } from '../../lib/formatters';
import { Transaction } from '../../types/finance.types';

interface ReportsPageProps {
  onEditTx: (tx: Transaction) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ onEditTx }) => {
  const { transactions, categories, wallets } = useFinance();
  const { formatCurrency, resolvedTheme } = useTheme();

  const now = new Date();
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);

  const yearsList = useMemo(() => {
    const s = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    transactions.forEach((t) => s.add(parseInt(t.datetime.slice(0, 4), 10)));
    return Array.from(s).sort((a, b) => b - a);
  }, [transactions]);

  const periodPrefix =
    viewMode === 'monthly'
      ? `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`
      : String(selectedYear);

  const periodTxs = useMemo(
    () => transactions.filter((t) => t.datetime.startsWith(periodPrefix)),
    [transactions, periodPrefix]
  );

  const summary = useMemo(() => {
    const totalIncome = periodTxs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = periodTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const saved = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.round((saved / totalIncome) * 100) : 0;
    return { totalIncome, totalExpense, saved, savingsRate };
  }, [periodTxs]);

  // Donut Chart Data (Expense breakdown by category)
  const expensePieData = useMemo(() => {
    const map: Record<string, number> = {};
    periodTxs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.categoryId] = (map[t.categoryId] || 0) + t.amount;
      });
    return Object.entries(map)
      .map(([catId, value]) => {
        const cat = categories.find((c) => c.id === catId);
        return {
          categoryId: catId,
          name: cat?.name || 'Khác',
          color: cat?.color || '#64748b',
          icon: cat?.icon || 'Wallet',
          value,
          pct: summary.totalExpense > 0 ? Math.round((value / summary.totalExpense) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [periodTxs, categories, summary.totalExpense]);

  // Bar Chart Data (By days in month OR 12 months in year)
  const comparisonData = useMemo(() => {
    if (viewMode === 'yearly') {
      return Array.from({ length: 12 }, (_, i) => {
        const mKey = `${selectedYear}-${String(i + 1).padStart(2, '0')}`;
        let thu = 0;
        let chi = 0;
        periodTxs.forEach((t) => {
          if (t.datetime.startsWith(mKey)) {
            if (t.type === 'income') thu += t.amount;
            else chi += t.amount;
          }
        });
        return { label: `T${i + 1}`, Thu: thu, Chi: chi };
      });
    } else {
      const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
      const buckets = Array.from({ length: daysInMonth }, (_, i) => ({
        label: String(i + 1).padStart(2, '0'),
        Thu: 0,
        Chi: 0,
      }));
      periodTxs.forEach((t) => {
        const day = parseInt(t.datetime.slice(8, 10), 10);
        if (day >= 1 && day <= daysInMonth) {
          if (t.type === 'income') buckets[day - 1].Thu += t.amount;
          else buckets[day - 1].Chi += t.amount;
        }
      });
      return buckets;
    }
  }, [periodTxs, viewMode, selectedYear, selectedMonth]);

  // Drill-down transactions for clicked Pie slice
  const activeCatTxs = useMemo(() => {
    if (!activeCategoryId) return [];
    return periodTxs.filter((t) => t.type === 'expense' && t.categoryId === activeCategoryId);
  }, [periodTxs, activeCategoryId]);

  const activeCatInfo = categories.find((c) => c.id === activeCategoryId);

  const topExpenses = useMemo(() => {
    return periodTxs
      .filter((t) => t.type === 'expense')
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [periodTxs]);

  const gridStroke = resolvedTheme === 'dark' ? '#1e293b' : '#e2e8f0';
  const tickColor = resolvedTheme === 'dark' ? '#94a3b8' : '#64748b';

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 p-1 rounded-app-sm bg-slate-100 dark:bg-slate-800">
          <button
            onClick={() => {
              setViewMode('monthly');
              setActiveCategoryId(null);
            }}
            className={`px-4 py-1.5 text-xs font-bold rounded-app-sm transition ${
              viewMode === 'monthly'
                ? 'bg-white dark:bg-slate-700 text-accent-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Báo cáo theo Tháng
          </button>
          <button
            onClick={() => {
              setViewMode('yearly');
              setActiveCategoryId(null);
            }}
            className={`px-4 py-1.5 text-xs font-bold rounded-app-sm transition ${
              viewMode === 'yearly'
                ? 'bg-white dark:bg-slate-700 text-accent-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Báo cáo theo Năm
          </button>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === 'monthly' && (
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(Number(e.target.value));
                setActiveCategoryId(null);
              }}
              className="px-3 py-2 text-xs font-semibold rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          )}
          <select
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value));
              setActiveCategoryId(null);
            }}
            className="px-3 py-2 text-xs font-semibold rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            {yearsList.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tổng Thu nhập</span>
            <TrendingUp size={16} className="text-emerald-500" />
          </div>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5">
            +{formatCurrency(summary.totalIncome)}
          </p>
        </div>
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tổng Chi tiêu</span>
            <TrendingDown size={16} className="text-rose-500" />
          </div>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-1.5">
            -{formatCurrency(summary.totalExpense)}
          </p>
        </div>
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tiết kiệm (Thu - Chi)</span>
            <Wallet size={16} className="text-accent-600" />
          </div>
          <p className="text-xl font-extrabold mt-1.5">{formatCurrency(summary.saved)}</p>
        </div>
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tỷ lệ tiết kiệm</span>
            <Award size={16} className="text-amber-500" />
          </div>
          <p className="text-xl font-extrabold text-accent-600 mt-1.5">{summary.savingsRate}%</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {expensePieData[0] ? `Chi nhiều nhất: ${expensePieData[0].name}` : 'Chưa có chi tiêu'}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart */}
        <div className="lg:col-span-5 app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold text-base">Cơ cấu chi tiêu theo danh mục</h3>
              <p className="text-[11px] text-slate-400">Bấm vào lát cắt hoặc danh mục để xem chi tiết</p>
            </div>
            {activeCategoryId && (
              <button
                onClick={() => setActiveCategoryId(null)}
                className="text-xs font-semibold text-accent-600 flex items-center gap-1 hover:underline"
              >
                <FilterX size={14} /> Bỏ chọn
              </button>
            )}
          </div>

          {expensePieData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400">
              Không có dữ liệu chi tiêu trong kỳ này.
            </div>
          ) : (
            <>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={2}
                      onClick={(_data, index) => {
                        const clicked = expensePieData[index];
                        if (!clicked) return;
                        setActiveCategoryId((prev) =>
                          prev === clicked.categoryId ? null : clicked.categoryId
                        );
                      }}
                      className="cursor-pointer outline-none"
                    >
                      {expensePieData.map((item) => (
                        <Cell
                          key={item.categoryId}
                          fill={item.color}
                          opacity={activeCategoryId && activeCategoryId !== item.categoryId ? 0.35 : 1}
                          stroke="transparent"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: resolvedTheme === 'dark' ? '#0f172a' : '#ffffff',
                        borderColor: gridStroke,
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 mt-2 max-h-52 overflow-y-auto">
                {expensePieData.map((item) => {
                  const selected = activeCategoryId === item.categoryId;
                  return (
                    <button
                      key={item.categoryId}
                      onClick={() =>
                        setActiveCategoryId((prev) =>
                          prev === item.categoryId ? null : item.categoryId
                        )
                      }
                      className={`w-full flex items-center justify-between p-2 rounded-app-sm text-xs transition ${
                        selected
                          ? 'bg-accent-50 dark:bg-accent-500/15 ring-1 ring-accent-500'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold">{formatCurrency(item.value)}</span>
                        <span className="text-[11px] text-slate-400 w-10 text-right">{item.pct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Bar Chart: Income vs Expense */}
        <div className="lg:col-span-7 app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col">
          <h3 className="font-bold text-base mb-1">
            So sánh Thu vs. Chi ({viewMode === 'monthly' ? `Tháng ${selectedMonth}/${selectedYear}` : `Năm ${selectedYear}`})
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">
            {viewMode === 'monthly' ? 'Tổng hợp theo từng ngày trong tháng' : 'Tổng hợp cả 12 tháng trong năm'}
          </p>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, true)}
                />
                <Tooltip
                  formatter={(v) => formatCurrency(Number(v ?? 0))}
                  contentStyle={{
                    backgroundColor: resolvedTheme === 'dark' ? '#0f172a' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Thu" name="Thu nhập" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Chi" name="Chi tiêu" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Drill-down list when a Pie Slice / Category is clicked */}
      {activeCategoryId && activeCatInfo && (
        <div className="app-card bg-white dark:bg-slate-900 border-2 border-accent-500/40">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-app-sm flex items-center justify-center text-white"
                style={{ backgroundColor: activeCatInfo.color }}
              >
                <DynamicIcon name={activeCatInfo.icon} size={16} />
              </span>
              <div>
                <h4 className="font-bold text-sm">
                  Giao dịch thuộc khoản "{activeCatInfo.name}" ({activeCatTxs.length} giao dịch)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Tổng: {formatCurrency(activeCatTxs.reduce((s, t) => s + t.amount, 0))}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveCategoryId(null)}
              className="text-xs font-semibold text-slate-500 hover:underline"
            >
              Đóng
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeCatTxs.map((tx) => {
              const wal = wallets.find((w) => w.id === tx.walletId);
              return (
                <div
                  key={tx.id}
                  onClick={() => onEditTx(tx)}
                  className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-app-sm"
                >
                  <div>
                    <p className="text-xs font-semibold">{tx.note || 'Không có ghi chú'}</p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTimeVN(tx.datetime)} · {wal?.name}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-rose-600">-{formatCurrency(tx.amount)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Largest Expenses */}
      <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-base mb-3">Top khoản chi lớn nhất trong kỳ</h3>
        {topExpenses.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">Chưa có khoản chi nào.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topExpenses.map((tx, idx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              return (
                <div
                  key={tx.id}
                  onClick={() => onEditTx(tx)}
                  className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-app-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {cat?.name} — {tx.note || 'Không có ghi chú'}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatDateTimeVN(tx.datetime)}</p>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-rose-600 shrink-0">
                    -{formatCurrency(tx.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
