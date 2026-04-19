import type { EarnedFlower } from "../domain/flowers";

export function bloomsThisWeek(earned: EarnedFlower[], weekStart: string, today: string): number {
  return earned.filter((f) => f.dayKey >= weekStart && f.dayKey <= today).length;
}
