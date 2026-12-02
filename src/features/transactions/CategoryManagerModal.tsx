import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { DynamicIcon, ICON_NAMES } from '../../components/ui/Icons';
import { useFinance } from '../../contexts/FinanceContext';
import { Category, TransactionType } from '../../types/finance.types';

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#10b981', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b',
];

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({ open, onClose }) => {
  const { categories, addCategory, updateCategory, deleteCategory } = useFinance();
  const [tab, setTab] = useState<TransactionType>('expense');
  const [editing, setEditing] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Utensils');
  const [color, setColor] = useState('#3b82f6');

  const resetForm = () => {
    setEditing(null);
    setName('');
    setIcon(tab === 'expense' ? 'ShoppingBag' : 'Briefcase');
    setColor('#3b82f6');
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setTab(cat.type);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateCategory(editing.id, { name: name.trim(), icon, color, type: tab });
    } else {
      addCategory({ name: name.trim(), icon, color, type: tab });
    }
    resetForm();
  };

  const list = categories.filter((c) => c.type === tab);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quản lý danh mục Thu / Chi"
      subtitle="Thêm mới, đổi biểu tượng, màu sắc hoặc xóa danh mục của riêng bạn"
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-app-sm bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab('expense');
              setEditing(null);
            }}
            className={`py-2 text-xs font-bold rounded-app-sm transition ${
              tab === 'expense'
                ? 'bg-white dark:bg-slate-700 text-rose-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Danh mục Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('income');
              setEditing(null);
            }}
            className={`py-2 text-xs font-bold rounded-app-sm transition ${
              tab === 'income'
                ? 'bg-white dark:bg-slate-700 text-emerald-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Danh mục Thu nhập
          </button>
        </div>

        {/* Form Add / Edit */}
        <form
          onSubmit={handleSave}
          className="p-4 rounded-app-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {editing ? `Đang sửa: ${editing.name}` : 'Thêm danh mục mới'}
            </span>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:underline"
              >
                Hủy sửa
              </button>
            )}
          </div>

          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên danh mục (VD: Cà phê, Thú cưng, Cổ tức...)"
            className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
          />

          <div>
            <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Chọn màu sắc</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full transition ${
                    color === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Chọn biểu tượng</p>
            <div className="grid grid-cols-8 sm:grid-cols-11 gap-1.5 max-h-28 overflow-y-auto p-1">
              {ICON_NAMES.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`p-2 rounded-app-sm flex items-center justify-center transition ${
                    icon === ic
                      ? 'bg-accent-600 text-white shadow'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <DynamicIcon name={ic} size={15} />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full app-btn-primary py-2 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Plus size={15} /> {editing ? 'Lưu thay đổi' : 'Thêm danh mục'}
          </button>
        </form>

        {/* Existing list */}
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {list.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between p-2.5 rounded-app-sm border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 rounded-app-sm flex items-center justify-center text-white"
                  style={{ backgroundColor: cat.color }}
                >
                  <DynamicIcon name={cat.icon} size={16} />
                </span>
                <div>
                  <p className="text-sm font-semibold">{cat.name}</p>
                  {cat.isDefault && <span className="text-[10px] text-slate-400">Mặc định</span>}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  className="p-1.5 text-slate-400 hover:text-accent-600 transition"
                  title="Sửa"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => deleteCategory(cat.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                  title="Xóa"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
