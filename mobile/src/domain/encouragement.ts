/** Lines shown when growth visually steps back (uncheck, bloom revert, or list change). */
const PLANT_STEP_BACK_MESSAGES = [
  "Lists grow like gardens—one leaf at a time.",
  "New goal? Your sprout is just stretching.",
  "Room to grow: every big bloom started with a longer list.",
  "Tiny steps still count. You’ve got this.",
  "More petals to earn—your garden loves honest progress.",
  "That’s okay—progress isn’t always linear. Keep going!",
  "Every gardener adjusts the plan. You’re still doing great.",
  "Small setback, same you—one task at a time.",
  "Your plant took a breath; it’s still rooting for you.",
  "Take a breath and keep going—you’re building a habit, not a sprint.",
  "Growth wiggles sometimes. You’re still on the path.",
  "Honest edits beat perfect streaks. Keep tending your list.",
  "The garden remembers effort, not just the last checkbox.",
  "Step back, step forward—both are part of showing up.",
  "You’re allowed to change your mind. The sprout still believes in you.",
  "Rainy days count too. Your flower will perk back up.",
  "No guilt—just soil. Plant the next small win when you’re ready.",
  "Slow is still motion. Your streak of trying is the real win.",
  "Every bloom you’ve earned is still yours. This moment is new soil.",
  "You’re closer than on day zero. Keep the gentle pace.",
];

const LIMIT_MESSAGES = [
  "Two blooms today—you’re amazing! Rest is part of growing.",
  "You hit today’s growth limit. New tasks roll into tomorrow’s story.",
];

const THIRD_BLOOM_BLOCK = "Two blooms per day keeps things fair for everyone.";

let lastPlantStepBackMessage: string | null = null;

/** Random encouraging line when the plant drops a stage; avoids repeating the previous one. */
export function pickPlantStepBackMessage(): string {
  const pool = PLANT_STEP_BACK_MESSAGES;
  if (pool.length === 0) return "";
  if (pool.length === 1) return pool[0]!;

  let choice: string;
  let guard = 0;
  do {
    choice = pool[Math.floor(Math.random() * pool.length)]!;
    guard += 1;
  } while (choice === lastPlantStepBackMessage && guard < 32);

  lastPlantStepBackMessage = choice;
  return choice;
}

export function randomLimitMessage(): string {
  return LIMIT_MESSAGES[Math.floor(Math.random() * LIMIT_MESSAGES.length)]!;
}

export function thirdBloomBlockedMessage(): string {
  return THIRD_BLOOM_BLOCK;
}
