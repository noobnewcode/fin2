import React from 'react';
import { formatNumberWithDots, parseNumberString } from '../../lib/formatters';

interface CurrencyInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  showQuickChips?: boolean;
  label?: string;
  required?: boolean;
}

const QUICK_AMOUNTS = [20000, 50000, 100000, 200000, 500000, 1000000];

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onChange,
  placeholder = '0',
  showQuickChips = false,
  label,
  required,
}) => {
  const display = value > 0 ? formatNumberWithDots(value) : '';

  return (
    <div>
      {label && (
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          value={display}
          onChange={(e) => onChange(parseNumberString(e.target.value))}
          placeholder={placeholder}
          required={required}
          className="w-full pl-3.5 pr-12 py-2.5 text-base font-bold rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent-500"
        />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
          ₫
        </span>
      </div>
      {showQuickChips && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onChange(value + amt)}
              className="px-2 py-1 text-xs font-medium rounded-app-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-accent-50 hover:text-accent-600 dark:hover:bg-slate-700 transition"
            >
              +{amt >= 1000000 ? `${amt / 1000000}tr` : `${amt / 1000}k`}
            </button>
          ))}
          {value > 0 && (
            <button
              type="button"
              onClick={() => onChange(0)}
              className="px-2 py-1 text-xs font-medium rounded-app-sm bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition"
            >
              Xóa
            </button>
          )}
        </div>
      )}
    </div>
  );
};
