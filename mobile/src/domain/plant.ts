export type PlantStage = 0 | 1 | 2 | 3 | 4 | 5;

export function stageFromRatio(done: number, total: number): PlantStage {
  if (total <= 0) return 0;
  const r = done / total;
  if (r >= 1) return 5;
  if (r >= 0.75) return 4;
  if (r >= 0.5) return 3;
  if (r >= 0.25) return 2;
  if (r > 0) return 1;
  return 0;
}

/** Stage shown for the main plant (matches To-Do / Garden hero). */
export function heroVisualStage(bloomsToday: number, done: number, total: number): PlantStage {
  if (total <= 0) return 0;
  const allDone = done === total;
  const heroFullBloom = bloomsToday >= 2 || (bloomsToday === 1 && allDone);
  return heroFullBloom ? 5 : stageFromRatio(done, total);
}

export const STAGE_LABELS: Record<PlantStage, string> = {
  0: "Seed",
  1: "Sprout",
  2: "Stem",
  3: "Leaves",
  4: "Bud",
  5: "Bloom",
};
