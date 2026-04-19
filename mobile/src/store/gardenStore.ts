import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { addDaysToKey, localDayKey, startOfWeekMondayKey } from "../domain/date";
import { pickPlantStepBackMessage, thirdBloomBlockedMessage } from "../domain/encouragement";
import type { EarnedFlower, Rarity } from "../domain/flowers";
import { normalizeRarity, resolvedFlowerRarity, rollFlowerForBloom } from "../domain/flowers";
import { bloomsThisWeek as countBloomsInWeek } from "../lib/leaderboard";
import { heroVisualStage, stageFromRatio } from "../domain/plant";
import {
  addFriendRemote,
  removeFriendRemote,
  getRemoteUserId,
  pushFlowerDelete,
  pushFlowerInsert,
  pushProfilePatch,
  pushProfileUsername,
  pushTaskDelete,
  pushTaskUpsert,
  remoteEnabled,
} from "../services/remoteGarden";
import {
  friendCode,
  generateOfflineUsername,
  inferUsernameFromInviteCode,
  isValidFriendCodeShape,
  makeInviteSuffix,
  normalizeFriendCodeInput,
  normalizeUsername,
  validateUsername,
} from "../domain/friendCode";

export type Task = {
  id: string;
  title: string;
  done: boolean;
  dayKey: string;
  createdAt: string;
};

export type FriendProfile = {
  id: string;
  displayName: string;
  username: string;
  inviteCode: string;
  streak: number;
  bloomsThisWeek: number;
  flowersPreview: Pick<EarnedFlower, "emoji" | "rarity">[];
};

/** Shown once when the user earns a full bloom (all tasks done for round 1 or 2). Not persisted. */
export type BloomCelebration = {
  typeId: string;
  emoji: string;
  name: string;
  rarity: Rarity;
  roundIndex: 1 | 2;
};

export type GardenState = {
  tasks: Task[];
  earnedFlowers: EarnedFlower[];
  bloomsByDay: Record<string, number>;
  streak: number;
  maxStreakEver: number;
  displayName: string;
  /** Lowercase unique handle; full friend code is username + inviteSuffix (four digits). */
  username: string;
  /** Four-digit suffix; stable for the account. */
  inviteSuffix: string;
  inviteCode: string;
  friends: FriendProfile[];
  weeklyTopFriendId: string | null;
  equippedBadgeId: string | null;
  toast: string | null;
  bloomCelebration: BloomCelebration | null;
  lastStageByRound: { round1: number; round2: number };
  /** Streak before the first bloom of `localDayKey()` was earned; used to undo streak on bloom 1 revert. */
  streakBeforeFirstBloomToday: number | null;

  addTask: (title: string) => void;
  updateTaskTitle: (id: string, title: string) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  rollIncompleteToTomorrow: () => void;
  clearToast: () => void;
  clearBloomCelebration: () => void;
  setUsername: (raw: string) => Promise<{ ok: boolean; message: string }>;
  addFriendByCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeFriend: (friendId: string) => Promise<{ ok: boolean; message: string }>;
  recomputeWeeklyCosmetic: () => void;
};

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const defaultInviteSuffix = makeInviteSuffix();
const defaultUsername = generateOfflineUsername();

function todayTasks(tasks: Task[], today: string): Task[] {
  return tasks.filter((t) => t.dayKey === today);
}

function completionRatio(tasks: Task[]): { done: number; total: number; ratio: number } {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

function hadBloomOnDay(earned: EarnedFlower[], dayKey: string): boolean {
  return earned.some((f) => f.dayKey === dayKey);
}

export const useGardenStore = create<GardenState>()(
  persist(
    (set, get) => ({
      tasks: [],
      earnedFlowers: [],
      bloomsByDay: {},
      streak: 0,
      maxStreakEver: 0,
      displayName: "You",
      username: defaultUsername,
      inviteSuffix: defaultInviteSuffix,
      inviteCode: friendCode(defaultUsername, defaultInviteSuffix),
      friends: [],
      weeklyTopFriendId: null,
      equippedBadgeId: null,
      toast: null,
      bloomCelebration: null,
      lastStageByRound: { round1: 0, round2: 0 },
      streakBeforeFirstBloomToday: null,

      clearToast: () => set({ toast: null }),
      clearBloomCelebration: () => set({ bloomCelebration: null }),

      setUsername: async (raw: string) => {
        const normalized = normalizeUsername(raw);
        const err = validateUsername(normalized);
        if (err) return { ok: false, message: err };
        const state = get();
        if (normalized === state.username) {
          return { ok: true, message: "That’s already your username." };
        }
        if (remoteEnabled()) {
          const res = await pushProfileUsername(normalized);
          if (!res.ok) return res;
        }
        const inviteCode = friendCode(normalized, state.inviteSuffix);
        set({ username: normalized, inviteCode });
        return { ok: true, message: "Username updated." };
      },

      addTask: (title: string) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        const today = localDayKey();
        const state = get();
        const before = todayTasks(state.tasks, today);
        const { done, total } = completionRatio(before);
        const beforeStage = stageFromRatio(done, total);

        const task: Task = {
          id: uid(),
          title: trimmed,
          done: false,
          dayKey: today,
          createdAt: new Date().toISOString(),
        };

        const nextTasks = [...state.tasks, task];
        const after = todayTasks(nextTasks, today);
        const c2 = completionRatio(after);
        const afterStage = stageFromRatio(c2.done, c2.total);

        const bloomsToday = state.bloomsByDay[today] ?? 0;
        let toast: string | null = null;
        if (afterStage < beforeStage && before.length > 0) {
          toast = pickPlantStepBackMessage();
        }
        if (bloomsToday >= 2) {
          toast = thirdBloomBlockedMessage();
        }

        const lastStageByRound = { ...state.lastStageByRound };
        if (bloomsToday === 0) lastStageByRound.round1 = afterStage;
        else if (bloomsToday === 1) lastStageByRound.round2 = afterStage;

        set({ tasks: nextTasks, toast, lastStageByRound });

        if (remoteEnabled()) {
          void (async () => {
            const uid = await getRemoteUserId();
            if (!uid) return;
            await pushTaskUpsert(task, uid);
          })();
        }
      },

      updateTaskTitle: (id: string, title: string) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        const today = localDayKey();
        const state = get();
        const current = state.tasks.find((t) => t.id === id);
        if (!current || current.dayKey !== today) return;
        if (current.title === trimmed) return;

        const nextTasks = state.tasks.map((t) => (t.id === id ? { ...t, title: trimmed } : t));
        set({ tasks: nextTasks });

        if (remoteEnabled()) {
          void (async () => {
            const uid = await getRemoteUserId();
            if (!uid) return;
            const updated = get().tasks.find((t) => t.id === id);
            if (updated) await pushTaskUpsert(updated, uid);
          })();
        }
      },

      deleteTask: (id: string) => {
        const today = localDayKey();
        const state = get();
        const target = state.tasks.find((t) => t.id === id);
        if (!target || target.dayKey !== today) return;

        const nextTasks = state.tasks.filter((t) => t.id !== id);
        set({ tasks: nextTasks });

        if (remoteEnabled()) {
          void (async () => {
            const uid = await getRemoteUserId();
            if (!uid) return;
            await pushTaskDelete(id, uid);
          })();
        }
      },

      toggleTask: (id: string) => {
        const today = localDayKey();
        const state = get();
        const target = state.tasks.find((t) => t.id === id);
        if (!target || target.dayKey !== today) return;

        const streakAtOpen = state.streak;
        const hasBloom1FlowerToday = state.earnedFlowers.some((f) => f.dayKey === today && f.roundIndex === 1);
        let streakBeforeFirstBloomToday = hasBloom1FlowerToday ? (state.streakBeforeFirstBloomToday ?? null) : null;

        const beforeList = todayTasks(state.tasks, today);
        const beforeDone = beforeList.filter((t) => t.done).length;
        const beforeTotal = beforeList.length;
        const beforeAllDone = beforeTotal > 0 && beforeDone === beforeTotal;
        const togglingOff = target.done;

        const nextTasks = state.tasks.map((t) =>
          t.id === id ? { ...t, done: !t.done } : t,
        );

        const afterList = todayTasks(nextTasks, today);
        const afterDone = afterList.filter((t) => t.done).length;
        const afterTotal = afterList.length;
        const afterAllDone = afterTotal > 0 && afterDone === afterTotal;

        const bloomsToday = state.bloomsByDay[today] ?? 0;

        let toast: string | null = null;
        const bloomsByDay = { ...state.bloomsByDay };
        let earnedFlowers = state.earnedFlowers;
        let streak = state.streak;
        let maxStreakEver = state.maxStreakEver;
        let flowerToPush: EarnedFlower | null = null;
        let flowerToDelete: string | null = null;
        let revertedBloom1 = false;
        let revertedBloom2 = false;

        if (togglingOff && beforeAllDone && !afterAllDone) {
          if (bloomsToday >= 2) {
            const flower = earnedFlowers.find((f) => f.dayKey === today && f.roundIndex === 2);
            if (flower) {
              earnedFlowers = earnedFlowers.filter((f) => f.id !== flower.id);
              bloomsByDay[today] = 1;
              flowerToDelete = flower.id;
              revertedBloom2 = true;
            }
          } else if (bloomsToday === 1) {
            const flower = earnedFlowers.find((f) => f.dayKey === today && f.roundIndex === 1);
            if (flower) {
              earnedFlowers = earnedFlowers.filter((f) => f.id !== flower.id);
              bloomsByDay[today] = 0;
              flowerToDelete = flower.id;
              revertedBloom1 = true;
              if (streakBeforeFirstBloomToday != null) {
                streak = streakBeforeFirstBloomToday;
                streakBeforeFirstBloomToday = null;
              }
            }
          }
        }

        const bloomsAfterRevert = bloomsByDay[today] ?? 0;
        if (!beforeAllDone && afterAllDone && bloomsAfterRevert < 2) {
          const nextBloomCount = bloomsAfterRevert + 1;
          bloomsByDay[today] = nextBloomCount;

          const roundIndex = (nextBloomCount === 1 ? 1 : 2) as 1 | 2;
          const roll = rollFlowerForBloom(Math.max(maxStreakEver, streak));
          const flower: EarnedFlower = {
            id: uid(),
            dayKey: today,
            roundIndex,
            typeId: roll.typeId,
            name: roll.name,
            emoji: roll.emoji,
            rarity: roll.rarity,
            earnedAt: new Date().toISOString(),
          };
          earnedFlowers = [...earnedFlowers, flower];
          flowerToPush = flower;

          if (nextBloomCount === 1) {
            streakBeforeFirstBloomToday = streakAtOpen;
            const yesterday = addDaysToKey(today, -1);
            const bloomedYesterday = hadBloomOnDay(earnedFlowers, yesterday);
            streak = bloomedYesterday ? streak + 1 : 1;
            maxStreakEver = Math.max(maxStreakEver, streak);
          }
        } else if (!beforeAllDone && afterAllDone && bloomsAfterRevert >= 2) {
          toast = thirdBloomBlockedMessage();
        }

        const lastStageByRound = { ...state.lastStageByRound };
        const stageNow = stageFromRatio(afterDone, afterTotal);
        const finalBlooms = bloomsByDay[today] ?? 0;
        const heroBefore = heroVisualStage(bloomsToday, beforeDone, beforeTotal);
        const heroAfter = heroVisualStage(finalBlooms, afterDone, afterTotal);

        if (togglingOff && heroAfter < heroBefore) {
          const body = pickPlantStepBackMessage();
          toast = `Keep up the good work\n\n${body}`;
        }

        let bloomCelebration: BloomCelebration | null = state.bloomCelebration;
        if (flowerToPush) {
          bloomCelebration = {
            typeId: flowerToPush.typeId,
            emoji: flowerToPush.emoji,
            name: flowerToPush.name,
            rarity: flowerToPush.rarity,
            roundIndex: flowerToPush.roundIndex,
          };
        } else if (revertedBloom1 || revertedBloom2) {
          bloomCelebration = null;
        }

        if (revertedBloom2) {
          lastStageByRound.round2 = stageNow;
        } else if (revertedBloom1) {
          lastStageByRound.round1 = stageNow;
          lastStageByRound.round2 = 0;
        } else {
          if (bloomsToday === 0) lastStageByRound.round1 = stageNow;
          if (bloomsToday === 1) lastStageByRound.round2 = stageNow;
        }

        set({
          tasks: nextTasks,
          bloomsByDay,
          earnedFlowers,
          streak,
          maxStreakEver,
          toast,
          bloomCelebration,
          lastStageByRound,
          streakBeforeFirstBloomToday,
        });

        get().recomputeWeeklyCosmetic();

        if (remoteEnabled()) {
          void (async () => {
            const uid = await getRemoteUserId();
            if (!uid) return;
            const updated = get().tasks.find((t) => t.id === id);
            if (updated) await pushTaskUpsert(updated, uid);
            if (flowerToPush) {
              await pushFlowerInsert(flowerToPush, uid);
              await pushProfilePatch({ streak: get().streak, max_streak_ever: get().maxStreakEver });
            }
            if (flowerToDelete) {
              await pushFlowerDelete(flowerToDelete, uid);
              await pushProfilePatch({ streak: get().streak, max_streak_ever: get().maxStreakEver });
            }
          })();
        }
      },

      rollIncompleteToTomorrow: () => {
        const today = localDayKey();
        const tomorrow = addDaysToKey(today, 1);
        const state = get();
        const rolled: Task[] = [];
        const next = state.tasks.map((t) => {
          if (t.dayKey === today && !t.done) {
            const nt = { ...t, dayKey: tomorrow };
            rolled.push(nt);
            return nt;
          }
          return t;
        });
        set({ tasks: next });

        if (remoteEnabled() && rolled.length > 0) {
          void (async () => {
            const uid = await getRemoteUserId();
            if (!uid) return;
            for (const t of rolled) {
              await pushTaskUpsert(t, uid);
            }
          })();
        }
      },

      addFriendByCode: async (code: string) => {
        const normalized = normalizeFriendCodeInput(code);
        if (!isValidFriendCodeShape(normalized)) {
          return {
            ok: false,
            message: "Friend codes are your username plus four digits (e.g. gardener0421).",
          };
        }
        const state = get();
        if (normalized === normalizeFriendCodeInput(state.inviteCode)) {
          return { ok: false, message: "That’s your own code—share it outward!" };
        }
        if (state.friends.some((f) => normalizeFriendCodeInput(f.inviteCode) === normalized)) {
          return { ok: false, message: "You’re already growing beside this friend." };
        }

        if (remoteEnabled()) {
          const res = await addFriendRemote(normalized);
          if (!res.ok) {
            return { ok: false, message: res.message };
          }
          if (res.friend) {
            set((s) => ({
              friends: s.friends.some((f) => f.id === res.friend!.id) ? s.friends : [...s.friends, res.friend!],
            }));
            get().recomputeWeeklyCosmetic();
            return { ok: true, message: res.message };
          }
          return { ok: false, message: "Unexpected response from server." };
        }

        const friend: FriendProfile = {
          id: uid(),
          displayName: normalized.slice(0, -4),
          username: normalized.slice(0, -4),
          inviteCode: normalized,
          streak: 3 + Math.floor(Math.random() * 8),
          bloomsThisWeek: Math.floor(Math.random() * 5),
          flowersPreview: [
            { emoji: "🌼", rarity: "common" },
            { emoji: "🌷", rarity: "uncommon" },
            { emoji: "🌻", rarity: "rare" },
          ],
        };
        set({ friends: [...state.friends, friend] });
        get().recomputeWeeklyCosmetic();
        return { ok: true, message: "Friend added (offline demo)." };
      },

      removeFriend: async (friendId: string) => {
        const state = get();
        if (!state.friends.some((f) => f.id === friendId)) {
          return { ok: false, message: "That friend isn’t in your list." };
        }
        if (remoteEnabled()) {
          const res = await removeFriendRemote(friendId);
          if (!res.ok) return res;
        }
        set({ friends: state.friends.filter((f) => f.id !== friendId) });
        get().recomputeWeeklyCosmetic();
        return { ok: true, message: "Friend removed." };
      },

      recomputeWeeklyCosmetic: () => {
        const today = localDayKey();
        const state = get();
        if (state.friends.length === 0) {
          set({ weeklyTopFriendId: null, equippedBadgeId: null });
          return;
        }
        const me = {
          id: "me" as const,
          streak: state.streak,
          bloomsThisWeek: countBloomsInWeek(state.earnedFlowers, startOfWeekMondayKey(today), today),
        };
        const rows = [
          me,
          ...state.friends.map((f) => ({
            id: f.id,
            streak: f.streak,
            bloomsThisWeek: f.bloomsThisWeek,
          })),
        ].sort((a, b) => {
          if (b.streak !== a.streak) return b.streak - a.streak;
          return b.bloomsThisWeek - a.bloomsThisWeek;
        });
        const top = rows[0];
        if (!top || top.id === "me") {
          set({ weeklyTopFriendId: null, equippedBadgeId: "weekly_gardener" });
        } else {
          set({ weeklyTopFriendId: top.id, equippedBadgeId: null });
        }
      },
    }),
    {
      name: "bloom-garden-storage",
      storage: createJSONStorage(() => AsyncStorage),
      version: 3,
      migrate: (persistedState, oldVersion) => {
        const v = oldVersion ?? 0;
        let p = persistedState as Partial<GardenState>;

        if (v === 0) {
          const friendsMigrated = (p.friends ?? []).map((f) => ({
            ...f,
            username: f.username ?? inferUsernameFromInviteCode(f.inviteCode),
          }));
          if (p.username && p.inviteSuffix) {
            p = { ...p, friends: friendsMigrated };
          } else {
            const ic = p.inviteCode;
            if (ic && typeof ic === "string" && /^[a-z0-9_]{3,20}\d{4}$/i.test(ic)) {
              const low = ic.toLowerCase();
              p = {
                ...p,
                username: low.slice(0, -4),
                inviteSuffix: low.slice(-4),
                inviteCode: low,
                friends: friendsMigrated,
              };
            } else {
              const u = generateOfflineUsername();
              const suf = makeInviteSuffix();
              p = {
                ...p,
                username: u,
                inviteSuffix: suf,
                inviteCode: friendCode(u, suf),
                friends: friendsMigrated,
              };
            }
          }
        }

        if (v < 2) {
          p = {
            ...p,
            earnedFlowers: (p.earnedFlowers ?? []).map((f) => ({
              ...f,
              rarity: normalizeRarity(String(f.rarity)),
            })),
          };
        }

        if (v < 3) {
          p = {
            ...p,
            earnedFlowers: (p.earnedFlowers ?? []).map((f) => ({
              ...f,
              rarity: resolvedFlowerRarity(String(f.typeId), normalizeRarity(String(f.rarity))),
            })),
          };
        }

        return p as GardenState;
      },
      partialize: (s) => ({
        tasks: s.tasks,
        earnedFlowers: s.earnedFlowers,
        bloomsByDay: s.bloomsByDay,
        streak: s.streak,
        maxStreakEver: s.maxStreakEver,
        displayName: s.displayName,
        username: s.username,
        inviteSuffix: s.inviteSuffix,
        inviteCode: s.inviteCode,
        friends: s.friends,
        weeklyTopFriendId: s.weeklyTopFriendId,
        equippedBadgeId: s.equippedBadgeId,
        lastStageByRound: s.lastStageByRound,
        streakBeforeFirstBloomToday: s.streakBeforeFirstBloomToday,
      }),
    },
  ),
);
