import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { DynamicIcon } from '../../components/ui/Icons';
import { useFinance } from '../../contexts/FinanceContext';
import { Transaction, TransactionType } from '../../types/finance.types';
import { formatDateTimeVN, toLocalDateTimeInput } from '../../lib/formatters';

interface TransactionFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTx: Transaction | null;
  defaultDateStr?: string; // YYYY-MM-DD when opened from Calendar
  onOpenCategoryManager: () => void;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  open,
  onClose,
  editingTx,
  defaultDateStr,
  onOpenCategoryManager,
}) => {
  const { categories, wallets, addTransaction, updateTransaction, deleteTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<number>(0);
  const [datetime, setDatetime] = useState<string>(toLocalDateTimeInput());
  const [categoryId, setCategoryId] = useState<string>('');
  const [walletId, setWalletId] = useState<string>('');
  const [note, setNote] = useState<string>('');

  const filteredCats = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setType(editingTx.type);
      setAmount(editingTx.amount);
      setDatetime(editingTx.datetime);
      setCategoryId(editingTx.categoryId);
      setWalletId(editingTx.walletId);
      setNote(editingTx.note);
    } else {
      setType('expense');
      setAmount(0);
      if (defaultDateStr) {
        const nowTime = toLocalDateTimeInput().split('T')[1] || '09:00';
        setDatetime(`${defaultDateStr}T${nowTime}`);
      } else {
        setDatetime(toLocalDateTimeInput());
      }
      const firstExp = categories.find((c) => c.type === 'expense');
      setCategoryId(firstExp?.id ?? '');
      setWalletId(wallets[0]?.id ?? '');
      setNote('');
    }
  }, [open, editingTx, defaultDateStr, categories, wallets]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const first = categories.find((c) => c.type === nextType);
    if (first) setCategoryId(first.id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !categoryId || !walletId) return;
    if (editingTx) {
      updateTransaction(editingTx.id, { type, amount, datetime, categoryId, walletId, note: note.trim() });
    } else {
      addTransaction({ type, amount, datetime, categoryId, walletId, note: note.trim() });
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingTx) return;
    if (window.confirm('Bạn có chắc muốn xóa giao dịch này?')) {
      deleteTransaction(editingTx.id);
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTx ? 'Chỉnh sửa giao dịch' : 'Ghi chép giao dịch mới'}
      subtitle={datetime ? `Thời gian: ${formatDateTimeVN(datetime)}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-app-sm bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`py-2 text-xs font-bold rounded-app-sm transition ${
              type === 'expense'
                ? 'bg-rose-500 text-white shadow'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Khoản Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`py-2 text-xs font-bold rounded-app-sm transition ${
              type === 'income'
                ? 'bg-emerald-500 text-white shadow'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Khoản Thu nhập
          </button>
        </div>

        {/* Amount */}
        <CurrencyInput
          label="Số tiền (VNĐ)"
          value={amount}
          onChange={setAmount}
          showQuickChips
          required
        />

        {/* Date & Time */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Ngày & Giờ giao dịch <span className="text-rose-500">*</span>
          </label>
          <input
            type="datetime-local"
            required
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
            className="w-full px-3 py-2.5 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
        </div>

        {/* Category Picker */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Danh mục <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={onOpenCategoryManager}
              className="text-[11px] font-semibold text-accent-600 hover:underline flex items-center gap-1"
            >
              <SlidersHorizontal size={12} /> Tùy chỉnh danh mục
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-40 overflow-y-auto p-0.5">
            {filteredCats.map((c) => {
              const selected = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(c.id)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-app-sm border text-center transition ${
                    selected
                      ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 ring-1 ring-accent-500'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white"
                    style={{ backgroundColor: c.color }}
                  >
                    <DynamicIcon name={c.icon} size={14} />
                  </span>
                  <span className="text-[11px] font-semibold leading-tight truncate w-full">
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wallet Picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Nguồn tiền <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {wallets.map((w) => {
              const selected = walletId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWalletId(w.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-app-sm border text-xs font-semibold transition ${
                    selected
                      ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <DynamicIcon name={w.icon} size={14} />
                  <span className="truncate">{w.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Note */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Ghi chú
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Ăn trưa cùng đồng nghiệp, đóng tiền điện..."
            className="w-full px-3 py-2.5 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          {editingTx && (
            <button
              type="button"
              onClick={handleDelete}
              className="px-3.5 py-2.5 rounded-app-sm bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-semibold text-xs flex items-center gap-1.5 hover:bg-rose-100 transition"
            >
              <Trash2 size={15} /> Xóa
            </button>
          )}
          <button
            type="submit"
            disabled={amount <= 0}
            className="flex-1 app-btn-primary py-2.5 text-sm font-bold disabled:opacity-50 transition"
          >
            {editingTx ? 'Lưu thay đổi' : 'Lưu giao dịch'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
