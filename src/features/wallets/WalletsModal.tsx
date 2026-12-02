import React, { useState } from 'react';
import { ArrowRightLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { DynamicIcon } from '../../components/ui/Icons';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { formatDateTimeVN } from '../../lib/formatters';
import { Wallet, WalletType } from '../../types/finance.types';

const WALLET_ICONS = ['Banknote', 'Landmark', 'Smartphone', 'CreditCard', 'PiggyBank', 'Wallet'];
const WALLET_COLORS = ['#10b981', '#2563eb', '#ec4899', '#8b5cf6', '#f97316', '#06b6d4', '#0f172a'];

interface WalletsModalProps {
  open: boolean;
  onClose: () => void;
}

export const WalletsModal: React.FC<WalletsModalProps> = ({ open, onClose }) => {
  const {
    wallets,
    transfers,
    walletBalances,
    addWallet,
    updateWallet,
    deleteWallet,
    transferBetweenWallets,
  } = useFinance();
  const { formatCurrency } = useTheme();

  const [tab, setTab] = useState<'manage' | 'transfer'>('manage');
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [initialBalance, setInitialBalance] = useState(0);
  const [icon, setIcon] = useState('Landmark');
  const [color, setColor] = useState('#2563eb');

  // Transfer state
  const [fromId, setFromId] = useState(wallets[0]?.id || '');
  const [toId, setToId] = useState(wallets[1]?.id || wallets[0]?.id || '');
  const [trAmount, setTrAmount] = useState(0);
  const [trNote, setTrNote] = useState('');

  const resetForm = () => {
    setEditing(null);
    setName('');
    setType('bank');
    setInitialBalance(0);
    setIcon('Landmark');
    setColor('#2563eb');
  };

  const startEdit = (w: Wallet) => {
    setEditing(w);
    setName(w.name);
    setType(w.type);
    setInitialBalance(w.initialBalance);
    setIcon(w.icon);
    setColor(w.color);
  };

  const handleSaveWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateWallet(editing.id, { name: name.trim(), type, initialBalance, icon, color });
    } else {
      addWallet({ name: name.trim(), type, initialBalance, icon, color });
    }
    resetForm();
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromId || !toId || fromId === toId || trAmount <= 0) return;
    transferBetweenWallets(fromId, toId, trAmount, trNote);
    setTrAmount(0);
    setTrNote('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nguồn tiền & Chuyển khoản nội bộ"
      subtitle="Thêm ví mới, sửa số dư ban đầu hoặc chuyển tiền giữa các ví không ảnh hưởng báo cáo Thu/Chi"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-app-sm bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('manage')}
            className={`py-2 text-xs font-bold rounded-app-sm transition ${
              tab === 'manage'
                ? 'bg-white dark:bg-slate-700 text-accent-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Danh sách Ví ({wallets.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('transfer');
              if (!fromId && wallets[0]) setFromId(wallets[0].id);
              if ((!toId || toId === fromId) && wallets[1]) setToId(wallets[1].id);
            }}
            className={`py-2 text-xs font-bold rounded-app-sm transition flex items-center justify-center gap-1.5 ${
              tab === 'transfer'
                ? 'bg-white dark:bg-slate-700 text-accent-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <ArrowRightLeft size={14} /> Chuyển tiền giữa ví
          </button>
        </div>

        {tab === 'manage' ? (
          <>
            <form
              onSubmit={handleSaveWallet}
              className="p-4 rounded-app-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  {editing ? `Chỉnh sửa: ${editing.name}` : 'Thêm nguồn tiền mới'}
                </span>
                {editing && (
                  <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">
                    Hủy sửa
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Vietcombank, MoMo, Thẻ tín dụng..."
                  className="px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as WalletType)}
                  className="px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="cash">Tiền mặt</option>
                  <option value="bank">Tài khoản ngân hàng</option>
                  <option value="ewallet">Ví điện tử</option>
                  <option value="credit">Thẻ tín dụng</option>
                  <option value="savings">Sổ tiết kiệm</option>
                </select>
              </div>

              <CurrencyInput
                label="Số dư ban đầu (VNĐ)"
                value={initialBalance}
                onChange={setInitialBalance}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1.5">
                  {WALLET_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      className={`p-2 rounded-app-sm ${
                        icon === ic ? 'bg-accent-600 text-white' : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      <DynamicIcon name={ic} size={15} />
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {WALLET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-6 h-6 rounded-full ${
                        color === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button type="submit" className="w-full app-btn-primary py-2 text-xs font-bold flex items-center justify-center gap-1.5">
                <Plus size={15} /> {editing ? 'Lưu thay đổi' : 'Thêm nguồn tiền'}
              </button>
            </form>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {wallets.map((w) => (
                <div
                  key={w.id}
                  className="p-3 rounded-app-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-9 h-9 rounded-app-sm flex items-center justify-center text-white"
                      style={{ backgroundColor: w.color }}
                    >
                      <DynamicIcon name={w.icon} size={17} />
                    </span>
                    <div>
                      <p className="text-sm font-bold">{w.name}</p>
                      <p className="text-xs text-slate-400">
                        Số dư hiện tại: <strong className="text-slate-700 dark:text-slate-200">{formatCurrency(walletBalances[w.id] ?? 0)}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => startEdit(w)} className="p-1.5 text-slate-400 hover:text-accent-600">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => deleteWallet(w.id)} className="p-1.5 text-slate-400 hover:text-rose-500">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleTransfer} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Từ nguồn tiền</label>
                  <select
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatCurrency(walletBalances[w.id] ?? 0, true)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Sang nguồn tiền</label>
                  <select
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatCurrency(walletBalances[w.id] ?? 0, true)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <CurrencyInput
                label="Số tiền chuyển"
                value={trAmount}
                onChange={setTrAmount}
                showQuickChips
                required
              />

              <input
                type="text"
                value={trNote}
                onChange={(e) => setTrNote(e.target.value)}
                placeholder="Ghi chú (VD: Rút tiền mặt ATM, nạp ví MoMo...)"
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />

              {fromId === toId && (
                <p className="text-xs text-rose-500">Vui lòng chọn 2 nguồn tiền khác nhau.</p>
              )}

              <button
                type="submit"
                disabled={fromId === toId || trAmount <= 0}
                className="w-full app-btn-primary py-2.5 text-xs font-bold disabled:opacity-50"
              >
                Xác nhận chuyển tiền nội bộ
              </button>
            </form>

            {transfers.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-44 overflow-y-auto">
                <p className="text-xs font-bold text-slate-500">Lịch sử chuyển khoản gần đây</p>
                {transfers.slice(0, 8).map((tr) => {
                  const f = wallets.find((w) => w.id === tr.fromWalletId)?.name || 'Ví cũ';
                  const t = wallets.find((w) => w.id === tr.toWalletId)?.name || 'Ví cũ';
                  return (
                    <div key={tr.id} className="flex items-center justify-between text-xs p-2 rounded-app-sm bg-slate-50 dark:bg-slate-800/60">
                      <div>
                        <p className="font-semibold">{f} → {t}</p>
                        <p className="text-[11px] text-slate-400">{tr.note} · {formatDateTimeVN(tr.datetime)}</p>
                      </div>
                      <span className="font-bold text-accent-600">{formatCurrency(tr.amount)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
