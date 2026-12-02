import { CurrencyCode } from '../types/theme.types';

export function formatNumberWithDots(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseNumberString(input: string): number {
  const digits = input.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10);
}

export function formatMoney(
  amountVnd: number,
  currency: CurrencyCode = 'VND',
  usdRate = 25400,
  compact = false
): string {
  const isNeg = amountVnd < 0;
  const absVal = Math.abs(amountVnd);
  const sign = isNeg ? '-' : '';

  if (currency === 'USD') {
    const usd = absVal / (usdRate || 25400);
    if (compact) {
      if (usd >= 1000) return `${sign}$${(usd / 1000).toFixed(1)}k`;
      return `${sign}$${usd.toFixed(0)}`;
    }
    return `${sign}$${usd.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  if (compact) {
    if (absVal >= 1_000_000_000) return `${sign}${(absVal / 1_000_000_000).toFixed(1)}tỷ`;
    if (absVal >= 1_000_000) {
      const m = absVal / 1_000_000;
      return `${sign}${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}tr`;
    }
    if (absVal >= 1_000) return `${sign}${Math.round(absVal / 1_000)}k`;
    return `${sign}${absVal}`;
  }

  return `${sign}${formatNumberWithDots(absVal)} ₫`;
}

export function formatDateTimeVN(isoLocal: string): string {
  if (!isoLocal) return '';
  const [datePart, timePart = '00:00'] = isoLocal.split('T');
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return isoLocal;
  return `${d}/${m}/${y} ${timePart.slice(0, 5)}`;
}

export function formatDateVN(isoDate: string): string {
  if (!isoDate) return '';
  const datePart = isoDate.split('T')[0];
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatTimeVN(isoLocal: string): string {
  if (!isoLocal) return '';
  const [, timePart = '00:00'] = isoLocal.split('T');
  return timePart.slice(0, 5);
}

export function toLocalDateTimeInput(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function toLocalDateInput(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
