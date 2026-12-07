export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Half Day', 'On Leave'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Today's date in the local time zone, as yyyy-MM-dd
export function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Current month as yyyy-MM
export function currentMonthString(): string {
  return todayString().slice(0, 7);
}

// Inclusive number of days between two yyyy-MM-dd dates (0 if invalid)
export function daysBetween(from: string, to: string): number {
  if (!from || !to) {
    return 0;
  }
  const start = new Date(from + 'T00:00:00');
  const end = new Date(to + 'T00:00:00');
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
    return 0;
  }
  return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
}

// First and last day of a yyyy-MM month (null if invalid)
export function monthRange(month: string): { start: string; end: string } | null {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return null;
  }
  const [year, mon] = month.split('-').map(Number);
  const last = new Date(year, mon, 0).getDate();
  return { start: `${month}-01`, end: `${month}-${pad(last)}` };
}