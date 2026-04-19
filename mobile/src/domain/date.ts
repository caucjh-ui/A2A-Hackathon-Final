export function localDayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysToKey(dayKey: string, delta: number): string {
  const [y, m, dd] = dayKey.split("-").map(Number);
  const d = new Date(y, m - 1, dd);
  d.setDate(d.getDate() + delta);
  return localDayKey(d);
}

export function startOfWeekMondayKey(dayKey: string): string {
  const [y, m, dd] = dayKey.split("-").map(Number);
  const d = new Date(y, m - 1, dd);
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  return localDayKey(d);
}

export function daysBetweenKeys(a: string, b: string): number {
  const [ya, ma, da] = a.split("-").map(Number);
  const [yb, mb, db] = b.split("-").map(Number);
  const ta = new Date(ya, ma - 1, da).getTime();
  const tb = new Date(yb, mb - 1, db).getTime();
  return Math.round((tb - ta) / (24 * 60 * 60 * 1000));
}
