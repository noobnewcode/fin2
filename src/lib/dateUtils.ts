export interface CalendarCell {
  dateStr: string; // YYYY-MM-DD
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function buildMonthCalendar(year: number, monthIndex: number): CalendarCell[] {
  // monthIndex: 0..11, week starts on Monday (Thứ 2)
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const startDate = new Date(year, monthIndex, 1 - startOffset);

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    cells.push({
      dateStr,
      dayNumber: d.getDate(),
      isCurrentMonth: d.getMonth() === monthIndex && d.getFullYear() === year,
      isToday: dateStr === todayStr,
    });
  }
  return cells;
}

export function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getYearKey(date = new Date()): string {
  return String(date.getFullYear());
}

export function monthsBetweenNowAnd(deadlineStr: string): number {
  const now = new Date();
  const target = new Date(deadlineStr + 'T23:59:59');
  const diffDays = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 0;
  return Math.max(1, Math.ceil(diffDays / 30));
}

export function daysBetweenNowAnd(deadlineStr: string): number {
  const now = new Date();
  const target = new Date(deadlineStr + 'T23:59:59');
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function daysSince(isoStr: string): number {
  const start = new Date(isoStr);
  const now = new Date();
  return Math.max(1, Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
}
