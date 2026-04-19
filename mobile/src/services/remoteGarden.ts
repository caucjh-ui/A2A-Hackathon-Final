import { normalizeRarity, resolvedFlowerRarity, type EarnedFlower } from "../domain/flowers";
import { getSupabase, isSupabaseConfigured } from "../lib/supabase";
import type { FriendProfile, Task } from "../store/gardenStore";

export type RemoteHydratePayload = {
  tasks?: Task[];
  earnedFlowers?: EarnedFlower[];
  bloomsByDay?: Record<string, number>;
  streak?: number;
  maxStreakEver?: number;
  displayName?: string;
  inviteCode?: string;
  username?: string;
  inviteSuffix?: string;
  friends?: FriendProfile[];
};

/** RPC / REST rows may expose `type_id` or `typeId` depending on client shape. */
function rowTypeId(r: { type_id?: string; typeId?: string }): string {
  return String(r.type_id ?? r.typeId ?? "");
}

function bloomsByDayFromFlowers(flowers: EarnedFlower[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const f of flowers) {
    m[f.dayKey] = (m[f.dayKey] ?? 0) + 1;
  }
  return m;
}

function mapFlowerRow(r: {
  id: string;
  day_key: string;
  round_index: number;
  type_id?: string;
  typeId?: string;
  name: string;
  emoji: string;
  rarity: string;
  earned_at: string;
}): EarnedFlower {
  const typeId = rowTypeId(r);
  return {
    id: r.id,
    dayKey: r.day_key,
    roundIndex: r.round_index === 2 ? 2 : 1,
    typeId,
    name: r.name,
    emoji: r.emoji,
    rarity: resolvedFlowerRarity(typeId, normalizeRarity(r.rarity)),
    earnedAt: r.earned_at,
  };
}

function mapTaskRow(r: {
  id: string;
  title: string;
  done: boolean;
  day_key: string;
  created_at: string;
}): Task {
  return {
    id: r.id,
    title: r.title,
    done: r.done,
    dayKey: r.day_key,
    createdAt: r.created_at,
  };
}

export async function ensureSignedIn(): Promise<{ userId: string } | null> {
  const sb = getSupabase();
  if (!sb) return null;

  const { data: sessionData } = await sb.auth.getSession();
  if (!sessionData.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) {
      console.warn("[remote] signInAnonymously", error.message);
      return null;
    }
  }

  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) {
    console.warn("[remote] getUser", error?.message);
    return null;
  }
  return { userId: data.user.id };
}

export async function pullRemoteSnapshot(): Promise<RemoteHydratePayload | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const auth = await ensureSignedIn();
  if (!auth) return null;
  const uid = auth.userId;

  const [{ data: profile, error: pErr }, { data: taskRows, error: tErr }, { data: flowerRows, error: fErr }, { data: links, error: lErr }] =
    await Promise.all([
      sb.from("profiles").select("display_name,invite_code,username,invite_suffix,streak,max_streak_ever").eq("id", uid).maybeSingle(),
      sb.from("tasks").select("id,title,done,day_key,created_at").eq("user_id", uid),
      sb.from("flowers").select("id,day_key,round_index,type_id,name,emoji,rarity,earned_at").eq("user_id", uid),
      sb.from("friendships").select("a,b"),
    ]);

  if (pErr) console.warn("[remote] profile", pErr.message);
  if (tErr) console.warn("[remote] tasks", tErr.message);
  if (fErr) console.warn("[remote] flowers", fErr.message);
  if (lErr) console.warn("[remote] friendships", lErr.message);

  const flowers = (flowerRows ?? []).map((r) =>
    mapFlowerRow(r as Parameters<typeof mapFlowerRow>[0]),
  );
  const tasks = (taskRows ?? []).map((r) => mapTaskRow(r as Parameters<typeof mapTaskRow>[0]));

  const friendIds = new Set<string>();
  for (const row of links ?? []) {
    const a = (row as { a: string }).a;
    const b = (row as { b: string }).b;
    if (a === uid) friendIds.add(b);
    else if (b === uid) friendIds.add(a);
  }

  let friends: FriendProfile[] = [];
  if (friendIds.size > 0) {
    const { data: profs, error: frErr } = await sb
      .from("profiles")
      .select("id,display_name,invite_code,username,streak,max_streak_ever")
      .in("id", [...friendIds]);
    if (frErr) console.warn("[remote] friend profiles", frErr.message);
    friends = (profs ?? []).map((p) => ({
      id: (p as { id: string }).id,
      displayName: (p as { display_name: string }).display_name,
      inviteCode: (p as { invite_code: string }).invite_code,
      username: (p as { username?: string }).username ?? "",
      streak: (p as { streak: number }).streak,
      bloomsThisWeek: 0,
      flowersPreview: [],
    }));
  }

  const bloomsByDay = bloomsByDayFromFlowers(flowers);

  return {
    tasks,
    earnedFlowers: flowers,
    bloomsByDay,
    streak: profile?.streak ?? 0,
    maxStreakEver: profile?.max_streak_ever ?? 0,
    displayName: profile?.display_name ?? "You",
    inviteCode: profile?.invite_code ?? undefined,
    username: (profile as { username?: string } | null)?.username,
    inviteSuffix: (profile as { invite_suffix?: string } | null)?.invite_suffix,
    friends,
  };
}

export async function pushTaskUpsert(task: Task, userId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("tasks").upsert(
    {
      id: task.id,
      user_id: userId,
      title: task.title,
      done: task.done,
      day_key: task.dayKey,
      created_at: task.createdAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) console.warn("[remote] upsert task", error.message);
}

export async function pushTaskDelete(taskId: string, userId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("tasks").delete().eq("id", taskId).eq("user_id", userId);
  if (error) console.warn("[remote] delete task", error.message);
}

export async function pushProfilePatch(patch: {
  display_name?: string;
  username?: string;
  streak?: number;
  max_streak_ever?: number;
}): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const auth = await ensureSignedIn();
  if (!auth) return;
  const { error } = await sb.from("profiles").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", auth.userId);
  if (error) console.warn("[remote] profile update", error.message);
}

/** Updates username; DB trigger syncs `invite_code` from username + invite_suffix. */
export async function pushProfileUsername(username: string): Promise<{ ok: boolean; message: string }> {
  const sb = getSupabase();
  if (!sb) return { ok: false, message: "Cloud isn’t configured yet." };
  const auth = await ensureSignedIn();
  if (!auth) return { ok: false, message: "Couldn’t sign in to the cloud." };

  const { error } = await sb
    .from("profiles")
    .update({ username, updated_at: new Date().toISOString() })
    .eq("id", auth.userId);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "That username is already taken." };
    }
    console.warn("[remote] username update", error.message);
    return { ok: false, message: "Couldn’t update username." };
  }
  return { ok: true, message: "Username updated." };
}

export async function pushFlowerInsert(flower: EarnedFlower, userId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("flowers").insert({
    id: flower.id,
    user_id: userId,
    day_key: flower.dayKey,
    round_index: flower.roundIndex,
    type_id: flower.typeId,
    name: flower.name,
    emoji: flower.emoji,
    rarity: flower.rarity,
    earned_at: flower.earnedAt,
  });
  if (error) console.warn("[remote] insert flower", error.message);
}

export async function pushFlowerDelete(flowerId: string, userId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("flowers").delete().eq("id", flowerId).eq("user_id", userId);
  if (error) console.warn("[remote] delete flower", error.message);
}

export async function addFriendRemote(code: string): Promise<{ ok: boolean; message: string; friend?: FriendProfile }> {
  const sb = getSupabase();
  if (!sb) return { ok: false, message: "Cloud isn’t configured yet." };
  const auth = await ensureSignedIn();
  if (!auth) return { ok: false, message: "Couldn’t sign in to the cloud." };

  const { data, error } = await sb.rpc("add_friend_by_invite", { target_invite: code.trim().toLowerCase() });
  if (error) {
    const msg =
      error.message.includes("invite_not_found") || error.code === "P0001"
        ? "No profile matches that invite code."
        : error.message.includes("cannot_friend_self")
          ? "That’s your own code."
          : error.message;
    return { ok: false, message: msg };
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { ok: false, message: "Friend not found." };

  const r = row as Record<string, unknown>;
  const friend: FriendProfile = {
    id: String(r.friend_id ?? r.Friend_id ?? ""),
    displayName: String(r.friend_display_name ?? r.Friend_display_name ?? "Friend"),
    inviteCode: String(r.friend_invite_code ?? r.Friend_invite_code ?? ""),
    username: String(r.friend_username ?? r.Friend_username ?? ""),
    streak: Number(r.friend_streak ?? r.Friend_streak ?? 0),
    bloomsThisWeek: 0,
    flowersPreview: [],
  };
  return { ok: true, message: "Friend added.", friend };
}

export async function removeFriendRemote(friendId: string): Promise<{ ok: boolean; message: string }> {
  const sb = getSupabase();
  if (!sb) return { ok: false, message: "Cloud isn’t configured yet." };
  const auth = await ensureSignedIn();
  if (!auth) return { ok: false, message: "Couldn’t sign in to the cloud." };

  const uid = auth.userId;
  const lo = uid < friendId ? uid : friendId;
  const hi = uid < friendId ? friendId : uid;

  const { error } = await sb.from("friendships").delete().eq("a", lo).eq("b", hi);
  if (error) {
    console.warn("[remote] delete friendship", error.message);
    return { ok: false, message: "Couldn’t remove friend right now." };
  }
  return { ok: true, message: "Friend removed." };
}

export function remoteEnabled(): boolean {
  return isSupabaseConfigured();
}

export async function getRemoteUserId(): Promise<string | null> {
  const s = await ensureSignedIn();
  return s?.userId ?? null;
}

/** Flowers for you or a friend (requires friendship). Uses `get_friend_flowers` RPC. */
export async function fetchFriendGardenFlowers(friendId: string): Promise<EarnedFlower[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const auth = await ensureSignedIn();
  if (!auth) return null;

  const { data, error } = await sb.rpc("get_friend_flowers", { p_friend_id: friendId });
  if (error) {
    console.warn("[remote] get_friend_flowers", error.message);
    return null;
  }

  const rows = (data ?? []) as Array<{
    id: string;
    day_key: string;
    round_index: number;
    type_id?: string;
    typeId?: string;
    name: string;
    emoji: string;
    rarity: string;
    earned_at: string;
  }>;

  return rows.map((r) => {
    const typeId = rowTypeId(r);
    return {
      id: r.id,
      dayKey: r.day_key,
      roundIndex: r.round_index === 2 ? 2 : 1,
      typeId,
      name: r.name,
      emoji: r.emoji,
      rarity: resolvedFlowerRarity(typeId, normalizeRarity(r.rarity)),
      earnedAt: r.earned_at,
    };
  });
}
