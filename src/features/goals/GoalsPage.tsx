import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Calendar,
  CheckCircle2,
  Pencil,
  PiggyBank,
  Plus,
  ShieldAlert,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Modal } from '../../components/ui/Modal';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { DynamicIcon } from '../../components/ui/Icons';
import { daysBetweenNowAnd, getMonthKey, getYearKey, monthsBetweenNowAnd } from '../../lib/dateUtils';
import { formatDateTimeVN, formatDateVN, toLocalDateInput } from '../../lib/formatters';
import { SavingGoal } from '../../types/finance.types';

const GOAL_ICONS = ['PiggyBank', 'Laptop', 'Plane', 'ShieldCheck', 'Home', 'Car', 'GraduationCap', 'Target'];
const GOAL_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#06b6d4'];

export const GoalsPage: React.FC = () => {
  const {
    transactions,
    categories,
    goals,
    contributions,
    budgets,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeGoal,
    upsertBudget,
    deleteBudget,
  } = useFinance();
  const { formatCurrency } = useTheme();

  const currentMonth = getMonthKey();
  const currentYear = getYearKey();

  // Goal Create/Edit Modal
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingGoal | null>(null);
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState(10000000);
  const [gCurrent, setGCurrent] = useState(0);
  const [gDeadline, setGDeadline] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return toLocalDateInput(d);
  });
  const [gIcon, setGIcon] = useState('PiggyBank');
  const [gColor, setGColor] = useState('#10b981');

  // Deposit/Withdraw Modal
  const [contribGoal, setContribGoal] = useState<SavingGoal | null>(null);
  const [contribType, setContribType] = useState<'deposit' | 'withdraw'>('deposit');
  const [contribAmount, setContribAmount] = useState(0);
  const [contribNote, setContribNote] = useState('');

  // Budget / Target Modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [bKind, setBKind] = useState<'spending_limit' | 'income_target'>('spending_limit');
  const [bScope, setBScope] = useState<'monthly' | 'yearly'>('monthly');
  const [bCatId, setBCatId] = useState<string>('');
  const [bAmount, setBAmount] = useState<number>(0);

  const openNewGoal = () => {
    setEditingGoal(null);
    setGName('');
    setGTarget(10000000);
    setGCurrent(0);
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    setGDeadline(toLocalDateInput(d));
    setGIcon('PiggyBank');
    setGColor('#10b981');
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingGoal) => {
    setEditingGoal(g);
    setGName(g.name);
    setGTarget(g.targetAmount);
    setGCurrent(g.currentAmount);
    setGDeadline(g.deadline);
    setGIcon(g.icon);
    setGColor(g.color);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim() || gTarget <= 0) return;
    if (editingGoal) {
      updateGoal(editingGoal.id, {
        name: gName.trim(),
        targetAmount: gTarget,
        currentAmount: gCurrent,
        deadline: gDeadline,
        icon: gIcon,
        color: gColor,
      });
    } else {
      addGoal({
        name: gName.trim(),
        targetAmount: gTarget,
        currentAmount: gCurrent,
        deadline: gDeadline,
        icon: gIcon,
        color: gColor,
      });
    }
    setGoalModalOpen(false);
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal || contribAmount <= 0) return;
    contributeGoal(contribGoal.id, contribType, contribAmount, contribNote);
    setContribGoal(null);
    setContribAmount(0);
    setContribNote('');
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (bAmount <= 0) return;
    upsertBudget({
      kind: bKind,
      scope: bKind === 'spending_limit' ? 'monthly' : bScope,
      period: bKind === 'spending_limit' || bScope === 'monthly' ? currentMonth : currentYear,
      categoryId: bKind === 'spending_limit' && bCatId ? bCatId : null,
      targetAmount: bAmount,
    });
    setBudgetModalOpen(false);
    setBAmount(0);
    setBCatId('');
  };

  // Compute Income Targets progress
  const incomeTargets = useMemo(() => {
    return budgets
      .filter((b) => b.kind === 'income_target' && (b.period === currentMonth || b.period === currentYear))
      .map((b) => {
        const actual = transactions
          .filter((t) => t.type === 'income' && t.datetime.startsWith(b.period))
          .reduce((s, t) => s + t.amount, 0);
        const pct = b.targetAmount > 0 ? Math.round((actual / b.targetAmount) * 100) : 0;
        return { ...b, actual, pct };
      });
  }, [budgets, transactions, currentMonth, currentYear]);

  // Compute Spending Limits progress
  const spendingLimits = useMemo(() => {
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
        return { ...b, spent, pct, cat };
      })
      .sort((a, b) => (a.categoryId === null ? -1 : b.pct - a.pct));
  }, [budgets, transactions, categories, currentMonth]);

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  return (
    <div className="space-y-8">
      {/* SECTION 1: SAVING GOALS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PiggyBank size={20} className="text-accent-600" />
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">Mục tiêu Tiết kiệm</h3>
              <p className="text-xs text-slate-400">
                Theo dõi tiến độ tích lũy và gợi ý số tiền cần tiết kiệm hàng tháng
              </p>
            </div>
          </div>
          <button
            onClick={openNewGoal}
            className="app-btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
          >
            <Plus size={15} /> Tạo mục tiêu mới
          </button>
        </div>

        {goals.length === 0 ? (
          <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center py-10 text-xs text-slate-400">
            Bạn chưa có mục tiêu tiết kiệm nào. Hãy tạo mục tiêu đầu tiên!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((g) => {
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                  : 0;
              const remaining = Math.max(0, g.targetAmount - g.currentAmount);
              const monthsLeft = monthsBetweenNowAnd(g.deadline);
              const daysLeft = daysBetweenNowAnd(g.deadline);
              const suggestedMonthly =
                remaining > 0 && monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : 0;
              const goalLogs = contributions.filter((c) => c.goalId === g.id).slice(0, 3);

              return (
                <div
                  key={g.id}
                  className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-app-sm flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: g.color }}
                        >
                          <DynamicIcon name={g.icon} size={20} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-sm sm:text-base">{g.name}</h4>
                            {g.status === 'completed' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                                <CheckCircle2 size={11} /> Hoàn thành
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <Calendar size={12} /> Hạn: {formatDateVN(g.deadline)} (
                            {daysLeft > 0 ? `còn ${daysLeft} ngày` : 'đã đến hạn'})
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditGoal(g)}
                          className="p-1.5 text-slate-400 hover:text-accent-600"
                          title="Sửa"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Xóa mục tiêu "${g.name}"?`)) deleteGoal(g.id);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-500"
                          title="Xóa"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs font-bold mb-1.5">
                        <span>{formatCurrency(g.currentAmount)}</span>
                        <span className="text-slate-400">
                          {pct}% / {formatCurrency(g.targetAmount)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: g.color }}
                        />
                      </div>
                    </div>

                    {remaining > 0 && (
                      <div className="mt-3 p-2.5 rounded-app-sm bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
                        <span>Cần thêm: <strong>{formatCurrency(remaining)}</strong></span>
                        {suggestedMonthly > 0 && (
                          <span className="text-accent-600 font-bold">
                            Gợi ý: {formatCurrency(suggestedMonthly)}/tháng
                          </span>
                        )}
                      </div>
                    )}

                    {goalLogs.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-[11px] font-semibold text-slate-400">Lịch sử nạp/rút gần đây:</p>
                        {goalLogs.map((log) => (
                          <div key={log.id} className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="truncate">{log.note} · {formatDateTimeVN(log.datetime)}</span>
                            <span
                              className={`font-bold shrink-0 ml-2 ${
                                log.type === 'deposit' ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {log.type === 'deposit' ? '+' : '-'}
                              {formatCurrency(log.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => {
                        setContribGoal(g);
                        setContribType('deposit');
                        setContribAmount(500000);
                        setContribNote('');
                      }}
                      className="py-2 px-3 rounded-app-sm bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition"
                    >
                      <ArrowDownToLine size={14} /> Nạp tiền
                    </button>
                    <button
                      onClick={() => {
                        setContribGoal(g);
                        setContribType('withdraw');
                        setContribAmount(500000);
                        setContribNote('');
                      }}
                      className="py-2 px-3 rounded-app-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    >
                      <ArrowUpFromLine size={14} /> Rút tiền
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: INCOME TARGETS & SPENDING LIMITS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target size={20} className="text-accent-600" />
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">Mục tiêu Thu nhập & Hạn mức Chi tiêu</h3>
              <p className="text-xs text-slate-400">
                Cảnh báo tự động: Xanh (&lt;80%), Vàng (80%–99%), Đỏ (≥100%)
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setBKind('income_target');
                setBScope('monthly');
                setBCatId('');
                setBAmount(25000000);
                setBudgetModalOpen(true);
              }}
              className="px-3 py-2 text-xs font-bold rounded-app-sm border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
            >
              <TrendingUp size={14} /> Đặt mục tiêu Thu
            </button>
            <button
              onClick={() => {
                setBKind('spending_limit');
                setBScope('monthly');
                setBCatId('');
                setBAmount(3000000);
                setBudgetModalOpen(true);
              }}
              className="app-btn-primary px-3 py-2 text-xs font-bold flex items-center gap-1"
            >
              <ShieldAlert size={14} /> Đặt hạn mức Chi
            </button>
          </div>
        </div>

        {/* Income Targets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {incomeTargets.map((t) => (
            <div
              key={t.id}
              className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-xs font-bold text-emerald-600 uppercase">
                    Mục tiêu Thu nhập {t.scope === 'monthly' ? `Tháng (${t.period})` : `Năm (${t.period})`}
                  </span>
                  <p className="text-base font-extrabold mt-0.5">
                    {formatCurrency(t.actual)}{' '}
                    <span className="text-xs font-semibold text-slate-400">
                      / {formatCurrency(t.targetAmount)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 font-extrabold text-xs">
                    {t.pct}%
                  </span>
                  <button
                    onClick={() => deleteBudget(t.id)}
                    className="p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${Math.min(100, t.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Spending Limits */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h4 className="font-bold text-sm mb-4">Hạn mức chi tiêu tháng {currentMonth}</h4>
          {spendingLimits.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Chưa có hạn mức chi tiêu nào.</p>
          ) : (
            <div className="space-y-4">
              {spendingLimits.map((b) => {
                const statusColor =
                  b.pct >= 100
                    ? { bar: 'bg-rose-500', text: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-950/50', label: 'Vượt hạn mức' }
                    : b.pct >= 80
                    ? { bar: 'bg-amber-500', text: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/50', label: 'Sắp chạm ngưỡng' }
                    : { bar: 'bg-emerald-500', text: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/50', label: 'An toàn' };

                return (
                  <div key={b.id} className="p-3.5 rounded-app-sm border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        {b.cat ? (
                          <span
                            className="w-8 h-8 rounded-app-sm flex items-center justify-center text-white"
                            style={{ backgroundColor: b.cat.color }}
                          >
                            <DynamicIcon name={b.cat.icon} size={15} />
                          </span>
                        ) : (
                          <span className="w-8 h-8 rounded-app-sm bg-accent-600 text-white flex items-center justify-center">
                            <Target size={15} />
                          </span>
                        )}
                        <div>
                          <p className="text-sm font-bold">
                            {b.cat ? `Danh mục: ${b.cat.name}` : 'Tổng hạn mức chi tiêu cả tháng'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Đã chi {formatCurrency(b.spent)} / {formatCurrency(b.targetAmount)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${statusColor.bg} ${statusColor.text}`}>
                          {b.pct}% · {statusColor.label}
                        </span>
                        <button
                          onClick={() => deleteBudget(b.id)}
                          className="p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${statusColor.bar}`}
                        style={{ width: `${Math.min(100, b.pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Modal: Create / Edit Saving Goal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Chỉnh sửa mục tiêu tiết kiệm' : 'Tạo mục tiêu tiết kiệm mới'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Tên mục tiêu *
            </label>
            <input
              type="text"
              required
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="VD: Mua Laptop, Du lịch Nhật Bản, Quỹ dự phòng..."
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <CurrencyInput label="Số tiền mục tiêu" value={gTarget} onChange={setGTarget} required />
          <CurrencyInput label="Số tiền hiện có ban đầu" value={gCurrent} onChange={setGCurrent} />
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Hạn hoàn thành *
            </label>
            <input
              type="date"
              required
              value={gDeadline}
              onChange={(e) => setGDeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1.5">Biểu tượng</p>
              <div className="flex flex-wrap gap-1.5">
                {GOAL_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setGIcon(ic)}
                    className={`p-2 rounded-app-sm ${
                      gIcon === ic ? 'bg-accent-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    <DynamicIcon name={ic} size={15} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1.5">Màu</p>
              <div className="flex gap-1.5">
                {GOAL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGColor(c)}
                    className={`w-6 h-6 rounded-full ${gColor === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <button type="submit" className="w-full app-btn-primary py-2.5 text-sm font-bold">
            {editingGoal ? 'Lưu thay đổi' : 'Tạo mục tiêu'}
          </button>
        </form>
      </Modal>

      {/* Modal: Deposit / Withdraw Saving Goal */}
      <Modal
        open={!!contribGoal}
        onClose={() => setContribGoal(null)}
        title={contribType === 'deposit' ? 'Nạp tiền vào mục tiêu' : 'Rút tiền từ mục tiêu'}
        subtitle={contribGoal?.name}
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <CurrencyInput
            label="Số tiền (VNĐ)"
            value={contribAmount}
            onChange={setContribAmount}
            showQuickChips
            required
          />
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Ghi chú
            </label>
            <input
              type="text"
              value={contribNote}
              onChange={(e) => setContribNote(e.target.value)}
              placeholder="VD: Trích lương tháng này..."
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <button type="submit" className="w-full app-btn-primary py-2.5 text-sm font-bold">
            Xác nhận {contribType === 'deposit' ? 'Nạp tiền' : 'Rút tiền'}
          </button>
        </form>
      </Modal>

      {/* Modal: Add Spending Limit / Income Target */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title={bKind === 'income_target' ? 'Đặt Mục tiêu Thu nhập' : 'Đặt Hạn mức Chi tiêu'}
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          {bKind === 'income_target' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Kỳ áp dụng
              </label>
              <select
                value={bScope}
                onChange={(e) => setBScope(e.target.value as 'monthly' | 'yearly')}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="monthly">Tháng này ({currentMonth})</option>
                <option value="yearly">Cả năm ({currentYear})</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Phạm vi hạn mức (Tháng {currentMonth})
              </label>
              <select
                value={bCatId}
                onChange={(e) => setBCatId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">Tổng chi tiêu toàn bộ tháng</option>
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    Danh mục: {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <CurrencyInput
            label={bKind === 'income_target' ? 'Mục tiêu thu nhập (VNĐ)' : 'Hạn mức chi tiêu tối đa (VNĐ)'}
            value={bAmount}
            onChange={setBAmount}
            showQuickChips
            required
          />

          <button type="submit" className="w-full app-btn-primary py-2.5 text-sm font-bold">
            Lưu cấu hình
          </button>
        </form>
      </Modal>
    </div>
  );
};
