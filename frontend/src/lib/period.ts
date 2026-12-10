export interface Period {
  from: string;
  to: string;
}

export function toDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function startOfDay(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function periodToInstants(period: Period): { from: string; to: string } {
  const from = startOfDay(period.from);
  const to = startOfDay(period.to);
  to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function lastDays(days: number, today: Date = new Date()): Period {
  const from = new Date(today);
  from.setDate(from.getDate() - (days - 1));
  return { from: toDateInput(from), to: toDateInput(today) };
}

export function currentMonth(today: Date = new Date()): Period {
  return { from: toDateInput(new Date(today.getFullYear(), today.getMonth(), 1)), to: toDateInput(today) };
}

export function isValidPeriod(period: Period): boolean {
  if (!period.from || !period.to) return false;
  return startOfDay(period.from).getTime() <= startOfDay(period.to).getTime();
}
