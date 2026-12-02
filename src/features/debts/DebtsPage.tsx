import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Coins,
  Handshake,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Modal } from '../../components/ui/Modal';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { daysBetweenNowAnd } from '../../lib/dateUtils';
import { formatDateVN, toLocalDateInput } from '../../lib/formatters';
import { DebtDirection, DebtRecord } from '../../types/finance.types';

export const DebtsPage: React.FC = () => {
  const { debts, wallets, addDebt, updateDebt, deleteDebt, recordDebtPayment } = useFinance();
  const { formatCurrency } = useTheme();

  const [dirFilter, setDirFilter] = useState<'all' | DebtDirection>('all');
  const [statusFilter, setStatusFilter] = useState<'open' | 'settled' | 'all'>('open');

  // Create / Edit Debt Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DebtRecord | null>(null);
  const [direction, setDirection] = useState<DebtDirection>('lend');
  const [personName, setPersonName] = useState('');
  const [totalAmount, setTotalAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [startDate, setStartDate] = useState(toLocalDateInput());
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return toLocalDateInput(d);
  });
  const [note, setNote] = useState('');

  // Payment Modal
  const [payingDebt, setPayingDebt] = useState<DebtRecord | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payWalletId, setPayWalletId] = useState(wallets[0]?.id || '');
  const [syncTx, setSyncTx] = useState(true);

  const stats = useMemo(() => {
    const openDebts = debts.filter((d) => d.status === 'open');
    const totalLendLeft = openDebts
      .filter((d) => d.direction === 'lend')
      .reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0);
    const totalBorrowLeft = openDebts
      .filter((d) => d.direction === 'borrow')
      .reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0);
    return {
      totalLendLeft,
      totalBorrowLeft,
      net: totalLendLeft - totalBorrowLeft,
      openCount: openDebts.length,
    };
  }, [debts]);

  const filtered = useMemo(() => {
    return debts.filter((d) => {
      if (dirFilter !== 'all' && d.direction !== dirFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      return true;
    });
  }, [debts, dirFilter, statusFilter]);

  const openNew = (dir: DebtDirection = 'lend') => {
    setEditing(null);
    setDirection(dir);
    setPersonName('');
    setTotalAmount(0);
    setPaidAmount(0);
    setStartDate(toLocalDateInput());
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setDueDate(toLocalDateInput(d));
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (d: DebtRecord) => {
    setEditing(d);
    setDirection(d.direction);
    setPersonName(d.personName);
    setTotalAmount(d.totalAmount);
    setPaidAmount(d.paidAmount);
    setStartDate(d.startDate);
    setDueDate(d.dueDate);
    setNote(d.note);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim() || totalAmount <= 0) return;
    if (editing) {
      updateDebt(editing.id, {
        direction,
        personName: personName.trim(),
        totalAmount,
        paidAmount,
        startDate,
        dueDate,
        note: note.trim(),
      });
    } else {
      addDebt({
        direction,
        personName: personName.trim(),
        totalAmount,
        paidAmount,
        startDate,
        dueDate,
        note: note.trim(),
      });
    }
    setModalOpen(false);
  };

  const handleConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebt || payAmount <= 0) return;
    recordDebtPayment(payingDebt.id, payAmount, payWalletId || wallets[0]?.id, syncTx);
    setPayingDebt(null);
    setPayAmount(0);
  };

  return (
    <div className="space-y-6">
      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Cho vay (Phải thu)</span>
            <ArrowDownLeft size={16} className="text-emerald-500" />
          </div>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5">
            +{formatCurrency(stats.totalLendLeft)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Số tiền người khác còn nợ bạn</p>
        </div>

        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Đi vay (Phải trả)</span>
            <ArrowUpRight size={16} className="text-rose-500" />
          </div>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-1.5">
            -{formatCurrency(stats.totalBorrowLeft)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Số tiền bạn cần thanh toán</p>
        </div>

        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Chênh lệch công nợ</span>
            <Handshake size={16} className="text-accent-600" />
          </div>
          <p className="text-xl font-extrabold mt-1.5">{formatCurrency(stats.net)}</p>
          <p className="text-[11px] text-slate-400 mt-1">{stats.openCount} khoản đang theo dõi</p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 rounded-app-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'lend', label: 'Cho vay' },
                { id: 'borrow', label: 'Đi vay' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setDirFilter(t.id)}
                className={`px-3 py-1.5 rounded-app-sm transition ${
                  dirFilter === t.id ? 'bg-accent-600 text-white' : 'text-slate-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'open' | 'settled' | 'all')}
            className="px-3 py-2 text-xs font-semibold rounded-app-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <option value="open">Chưa tất toán</option>
            <option value="settled">Đã tất toán</option>
            <option value="all">Tất cả trạng thái</option>
          </select>
        </div>

        <button
          onClick={() => openNew('lend')}
          className="app-btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5"
        >
          <Plus size={15} /> Thêm khoản vay / cho vay
        </button>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-14 text-center text-xs text-slate-400">
          Không có bản ghi nào trong mục này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((d) => {
            const remaining = Math.max(0, d.totalAmount - d.paidAmount);
            const pct = d.totalAmount > 0 ? Math.min(100, Math.round((d.paidAmount / d.totalAmount) * 100)) : 0;
            const daysLeft = daysBetweenNowAnd(d.dueDate);
            const isOverdue = d.status === 'open' && daysLeft < 0;
            const isDueSoon = d.status === 'open' && daysLeft >= 0 && daysLeft <= 5;

            return (
              <div
                key={d.id}
                className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            d.direction === 'lend'
                              ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                              : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {d.direction === 'lend' ? 'Cho vay' : 'Đi vay'}
                        </span>
                        {d.status === 'settled' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                            <CheckCircle2 size={11} /> Đã tất toán
                          </span>
                        ) : isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 text-[10px] font-bold">
                            <AlertCircle size={11} /> Quá hạn {Math.abs(daysLeft)} ngày
                          </span>
                        ) : isDueSoon ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 text-[10px] font-bold">
                            <AlertCircle size={11} /> Còn {daysLeft} ngày đến hạn
                          </span>
                        ) : null}
                      </div>
                      <h4 className="font-extrabold text-base mt-1.5">{d.personName}</h4>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar size={12} /> Ngày vay: {formatDateVN(d.startDate)} · Hạn trả: {formatDateVN(d.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(d)} className="p-1.5 text-slate-400 hover:text-accent-600">
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Xóa bản ghi với ${d.personName}?`)) deleteDebt(d.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {d.note && <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{d.note}</p>}

                  <div className="mt-3.5">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span>Đã trả: {formatCurrency(d.paidAmount)} ({pct}%)</span>
                      <span className={d.direction === 'lend' ? 'text-emerald-600' : 'text-rose-600'}>
                        Còn lại: {formatCurrency(remaining)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          d.direction === 'lend' ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Tổng gốc: {formatCurrency(d.totalAmount)}
                    </p>
                  </div>
                </div>

                {d.status === 'open' && (
                  <button
                    onClick={() => {
                      setPayingDebt(d);
                      setPayAmount(remaining);
                      setPayWalletId(wallets[0]?.id || '');
                      setSyncTx(true);
                    }}
                    className="w-full py-2 px-3 rounded-app-sm bg-slate-100 dark:bg-slate-800 hover:bg-accent-50 hover:text-accent-600 dark:hover:bg-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <Coins size={14} />
                    {d.direction === 'lend' ? 'Ghi nhận thu nợ / Tất toán' : 'Ghi nhận trả nợ / Tất toán'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Add / Edit Debt */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa sổ nợ' : 'Thêm khoản Vay / Cho vay'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-app-sm bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setDirection('lend')}
              className={`py-2 text-xs font-bold rounded-app-sm ${
                direction === 'lend' ? 'bg-emerald-500 text-white shadow' : 'text-slate-500'
              }`}
            >
              Cho vay (Phải thu)
            </button>
            <button
              type="button"
              onClick={() => setDirection('borrow')}
              className={`py-2 text-xs font-bold rounded-app-sm ${
                direction === 'borrow' ? 'bg-rose-500 text-white shadow' : 'text-slate-500'
              }`}
            >
              Đi vay (Phải trả)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Tên người vay / Chủ nợ *</label>
            <input
              type="text"
              required
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="VD: Minh Tuấn, Chị Lan..."
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>

          <CurrencyInput label="Tổng số tiền" value={totalAmount} onChange={setTotalAmount} showQuickChips required />
          <CurrencyInput label="Đã thanh toán trước (nếu có)" value={paidAmount} onChange={setPaidAmount} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày vay</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hạn trả *</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Ghi chú</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Lý do vay, điều khoản hẹn trả..."
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>

          <button type="submit" className="w-full app-btn-primary py-2.5 text-sm font-bold">
            {editing ? 'Lưu thay đổi' : 'Lưu vào Sổ nợ'}
          </button>
        </form>
      </Modal>

      {/* Modal Record Payment */}
      <Modal
        open={!!payingDebt}
        onClose={() => setPayingDebt(null)}
        title={payingDebt?.direction === 'lend' ? 'Ghi nhận Thu nợ' : 'Ghi nhận Trả nợ'}
        subtitle={payingDebt ? `Đối tác: ${payingDebt.personName}` : undefined}
      >
        <form onSubmit={handleConfirmPay} className="space-y-4">
          <CurrencyInput
            label="Số tiền thanh toán đợt này"
            value={payAmount}
            onChange={setPayAmount}
            showQuickChips
            required
          />

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={syncTx}
              onChange={(e) => setSyncTx(e.target.checked)}
              className="rounded accent-blue-600"
            />
            Tự động ghi nhận giao dịch {payingDebt?.direction === 'lend' ? 'Thu nhập' : 'Chi tiêu'} vào nguồn tiền
          </label>

          {syncTx && (
            <div>
              <label className="block text-xs font-semibold mb-1">Chọn nguồn tiền</label>
              <select
                value={payWalletId}
                onChange={(e) => setPayWalletId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" className="w-full app-btn-primary py-2.5 text-sm font-bold">
            Xác nhận thanh toán
          </button>
        </form>
      </Modal>
    </div>
  );
};
