import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import { FriendGardenModal } from "../../src/components/FriendGardenModal";
import { WireframeHeader } from "../../src/components/WireframeHeader";
import { localDayKey, startOfWeekMondayKey } from "../../src/domain/date";
import type { EarnedFlower } from "../../src/domain/flowers";
import {
  displayNameForFlowerEmoji,
  flowerTypeFromEmoji,
  normalizeRarity,
  rarityScore,
  resolvedFlowerRarity,
} from "../../src/domain/flowers";
import { bloomsThisWeek as countWeekBlooms } from "../../src/lib/leaderboard";
import { fetchFriendGardenFlowers, remoteEnabled } from "../../src/services/remoteGarden";
import { playfulFontFamily } from "../../src/theme/fonts";
import { useGardenStore } from "../../src/store/gardenStore";
import { inferUsernameFromInviteCode, normalizeFriendCodeInput } from "../../src/domain/friendCode";
import { Brainstorm as B } from "../../src/theme/brainstorm";

/** Light desaturated red — distinct from `B.danger` / alerts. */
const TRASH_ICON_COLOR = "#B89898";

export default function FriendsScreen() {
  const [code, setCode] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [gardenViewer, setGardenViewer] = useState<
    null | { kind: "self" } | { kind: "friend"; id: string; name: string }
  >(null);
  const [friendGardenFlowers, setFriendGardenFlowers] = useState<EarnedFlower[]>([]);
  const [friendGardenLoading, setFriendGardenLoading] = useState(false);
  const [friendGardenPreviewNote, setFriendGardenPreviewNote] = useState<string | null>(null);
  /** Leaderboard: trash control toggles remove mode for friend rows. */
  const [leaderboardRemoveMode, setLeaderboardRemoveMode] = useState(false);
  const leaderboardCardRef = useRef<View>(null);

  const exitLeaderboardRemoveMode = useCallback(() => {
    setLeaderboardRemoveMode((open) => (open ? false : open));
  }, []);

  useEffect(() => {
    if (!leaderboardRemoveMode || Platform.OS !== "web" || typeof document === "undefined") return;
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      const card = leaderboardCardRef.current as unknown as HTMLElement | null | undefined;
      if (!t || !card || typeof card.contains !== "function") return;
      if (!card.contains(t)) exitLeaderboardRemoveMode();
    };
    document.addEventListener("mousedown", onMouseDown, true);
    return () => document.removeEventListener("mousedown", onMouseDown, true);
  }, [leaderboardRemoveMode, exitLeaderboardRemoveMode]);

  const username = useGardenStore((s) => s.username);
  const inviteSuffix = useGardenStore((s) => s.inviteSuffix);
  const inviteCode = useGardenStore((s) => s.inviteCode);
  const friends = useGardenStore((s) => s.friends);
  const streak = useGardenStore((s) => s.streak);
  const earnedFlowers = useGardenStore((s) => s.earnedFlowers);
  const setUsername = useGardenStore((s) => s.setUsername);
  const addFriendByCode = useGardenStore((s) => s.addFriendByCode);
  const removeFriend = useGardenStore((s) => s.removeFriend);

  const [usernameDraft, setUsernameDraft] = useState(username);
  useEffect(() => {
    setUsernameDraft(username);
  }, [username]);

  const today = useMemo(() => localDayKey(), []);
  const weekStart = useMemo(() => startOfWeekMondayKey(today), [today]);
  const fontFamily = playfulFontFamily();

  const leaderboard = useMemo(() => {
    const me = {
      id: "me",
      isSelf: true,
      name: username || "You",
      streak,
      bloomsThisWeek: countWeekBlooms(earnedFlowers, weekStart, today),
    };
    const rows = [
      me,
      ...friends.map((f) => {
        const codeUser = f.username || inferUsernameFromInviteCode(f.inviteCode);
        return {
          id: f.id,
          isSelf: false,
          name: codeUser || "—",
          streak: f.streak,
          bloomsThisWeek: f.bloomsThisWeek,
        };
      }),
    ].sort((a, b) => {
      if (b.streak !== a.streak) return b.streak - a.streak;
      return b.bloomsThisWeek - a.bloomsThisWeek;
    });
    return rows;
  }, [earnedFlowers, friends, streak, today, weekStart, username]);

  const selfGardenSorted = useMemo(
    () =>
      [...earnedFlowers].sort(
        (a, b) =>
          rarityScore(resolvedFlowerRarity(b.typeId, b.rarity)) -
            rarityScore(resolvedFlowerRarity(a.typeId, a.rarity)) || b.dayKey.localeCompare(a.dayKey),
      ),
    [earnedFlowers],
  );

  const closeGarden = () => {
    setGardenViewer(null);
    setFriendGardenFlowers([]);
    setFriendGardenLoading(false);
    setFriendGardenPreviewNote(null);
  };

  const openGarden = async (row: { id: string; isSelf: boolean; name: string }) => {
    if (row.isSelf) {
      setGardenViewer({ kind: "self" });
      return;
    }
    setGardenViewer({ kind: "friend", id: row.id, name: row.name });
    setFriendGardenLoading(true);
    setFriendGardenFlowers([]);
    setFriendGardenPreviewNote(null);

    const data = await fetchFriendGardenFlowers(row.id);
    setFriendGardenLoading(false);

    if (data !== null) {
      setFriendGardenFlowers(data);
      setFriendGardenPreviewNote(null);
      return;
    }

    const fObj = friends.find((f) => f.id === row.id);
    if (fObj?.flowersPreview?.length) {
      setFriendGardenFlowers(
        fObj.flowersPreview.map((p, i) => {
          const ft = flowerTypeFromEmoji(p.emoji);
          const typeId = ft?.id ?? "unknown";
          const norm = normalizeRarity(String(p.rarity));
          return {
            id: `preview-${row.id}-${i}`,
            dayKey: "preview",
            roundIndex: 1 as const,
            typeId,
            name: displayNameForFlowerEmoji(p.emoji),
            emoji: p.emoji,
            rarity: resolvedFlowerRarity(typeId, norm),
            earnedAt: new Date().toISOString(),
          };
        }),
      );
      setFriendGardenPreviewNote("Sample preview — connect to the cloud to see full synced gardens.");
    } else {
      setFriendGardenFlowers([]);
      setFriendGardenPreviewNote("Garden sync isn’t available in offline mode.");
    }
  };

  const handleRemoveFriend = async (friendId: string) => {
    const res = await removeFriend(friendId);
    if (!res.ok) setBanner(res.message);
    else setBanner(null);
  };

  const submitUsername = useCallback(() => {
    void (async () => {
      const res = await setUsername(usernameDraft);
      setBanner(res.message);
    })();
  }, [setUsername, usernameDraft]);

  const submitAddFriend = useCallback(() => {
    void (async () => {
      const res = await addFriendByCode(code);
      setBanner(res.message);
      if (res.ok) setCode("");
    })();
  }, [addFriendByCode, code]);

  const renderAboveLeaderboard = () => (
    <>
      <WireframeHeader title="Socials" />

      {!remoteEnabled() ? (
          <View
            style={{
              marginBottom: B.spaceMd,
              padding: B.spaceMd,
              borderRadius: B.radiusMd,
              backgroundColor: B.surfaceAccent,
              borderWidth: 1,
              borderColor: B.border,
            }}
          >
            <Text style={{ fontWeight: "800", color: B.text, fontSize: 14, ...(fontFamily ? { fontFamily } : {}) }}>
              Cloud sync is off
            </Text>
            <Text style={{ marginTop: B.spaceXs, fontSize: 13, color: B.textMuted, lineHeight: 18, ...(fontFamily ? { fontFamily } : {}) }}>
              To sync tasks, blooms, and full friend gardens, add a .env file in the mobile folder with EXPO_PUBLIC_SUPABASE_URL and
              EXPO_PUBLIC_SUPABASE_ANON_KEY from Supabase Project Settings → API (see .env.example). Run SQL migrations 001 and 002 in the
              Supabase SQL editor, then restart Expo. Run migration 004 for username-based friend codes.
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: B.spaceMd }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: B.textMuted, marginBottom: 4 }}>Username (unique)</Text>
          <Text style={{ fontSize: 12, color: B.textSubtle, marginBottom: B.spaceSm, ...(fontFamily ? { fontFamily } : {}) }}>
            Friend codes are @{username} plus your four-digit tag ({inviteSuffix}). Change your username anytime; your tag stays the same.
          </Text>
          <View style={{ flexDirection: "row", gap: B.spaceSm, alignItems: "stretch" }}>
            <TextInput
              value={usernameDraft}
              onChangeText={setUsernameDraft}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              multiline={false}
              placeholder="e.g. cool_gardener"
              placeholderTextColor={B.textSubtle}
              returnKeyType="done"
              enterKeyHint="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={submitUsername}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: B.border,
                borderRadius: B.radiusMd,
                paddingHorizontal: B.spaceMd,
                paddingVertical: 10,
                fontSize: 16,
                color: B.text,
                backgroundColor: B.surface,
                ...(fontFamily ? { fontFamily } : {}),
              }}
            />
            <Pressable
              onPress={submitUsername}
              style={{ backgroundColor: B.accent, borderRadius: B.radiusMd, paddingHorizontal: B.spaceLg, justifyContent: "center" }}
            >
              <Text style={{ color: B.onAccent, fontWeight: "800" }}>Save</Text>
            </Pressable>
          </View>
        </View>

        <View
          style={{
            marginTop: B.spaceMd,
            padding: B.spaceLg,
            borderRadius: B.radiusXl,
            backgroundColor: B.surface,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: B.spaceMd,
            ...B.shadowCard,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "700", color: B.text, ...(fontFamily ? { fontFamily } : {}) }}>Your friend code</Text>
            <Text style={{ fontSize: 12, color: B.textMuted, marginTop: 4, ...(fontFamily ? { fontFamily } : {}) }}>
              @{username} · {inviteSuffix}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 17,
              fontWeight: "800",
              color: B.text,
              letterSpacing: 0.3,
              ...(fontFamily ? { fontFamily } : {}),
            }}
          >
            {inviteCode}
          </Text>
        </View>

        <View style={{ marginTop: B.spaceMd }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: B.text, marginBottom: B.spaceSm, ...(fontFamily ? { fontFamily } : {}) }}>
            Add a Friend:
          </Text>
          <View
            style={{
              flexDirection: "row",
              gap: B.spaceSm,
              alignItems: "stretch",
              backgroundColor: B.surface,
              borderRadius: B.radiusXl,
              padding: B.spaceMd,
              ...B.shadowCard,
            }}
          >
            <TextInput
              value={code}
              onChangeText={(t) => setCode(normalizeFriendCodeInput(t))}
              placeholder="username1234"
              placeholderTextColor={B.textSubtle}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              multiline={false}
              returnKeyType="done"
              enterKeyHint="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={submitAddFriend}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: B.border,
                borderRadius: B.radiusMd,
                paddingHorizontal: B.spaceMd,
                paddingVertical: 10,
                fontSize: 16,
                color: B.text,
                backgroundColor: B.surfaceMuted,
                ...(fontFamily ? { fontFamily } : {}),
              }}
            />
            <Pressable
              onPress={submitAddFriend}
              style={{ backgroundColor: B.accent, borderRadius: B.radiusMd, paddingHorizontal: B.spaceLg, justifyContent: "center" }}
            >
              <Text style={{ color: B.onAccent, fontWeight: "800" }}>Add</Text>
            </Pressable>
          </View>
        </View>

      {banner ? (
        <Text style={{ marginTop: B.spaceSm, color: B.plant, fontWeight: "700", fontSize: 14 }}>{banner}</Text>
      ) : null}
    </>
  );

  const scrollContentStyle = {
    paddingHorizontal: B.spaceLg,
    paddingTop: B.spaceMd,
    paddingBottom: 40,
  } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: B.canvas }} edges={["top", "bottom"]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={scrollContentStyle}>
        {Platform.OS !== "web" && leaderboardRemoveMode ? (
          <Pressable
            onPress={exitLeaderboardRemoveMode}
            accessibilityRole="button"
            accessibilityLabel="Exit remove friends mode — tap outside leaderboard"
          >
            {renderAboveLeaderboard()}
          </Pressable>
        ) : (
          renderAboveLeaderboard()
        )}
        <View
          ref={leaderboardCardRef}
          style={{
            marginTop: B.spaceLg,
            padding: B.spaceLg,
            borderRadius: B.radiusXl,
            backgroundColor: leaderboardRemoveMode ? B.surfaceAccent : B.surface,
            borderWidth: leaderboardRemoveMode ? 2 : 0,
            borderColor: leaderboardRemoveMode ? B.borderStrong : "transparent",
            minHeight: 220,
            ...B.shadowCard,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: B.spaceSm,
              marginBottom: B.spaceMd,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: 17, fontWeight: "800", color: B.text, ...(fontFamily ? { fontFamily } : {}) }}>
                Leaderboard:
              </Text>
              <Text style={{ fontSize: 12, color: B.textSubtle, marginTop: 4, lineHeight: 17, ...(fontFamily ? { fontFamily } : {}) }}>
                {leaderboardRemoveMode
                  ? "Remove mode: use Remove beside a friend to unfriend them. Tap outside this card or the trash icon when you’re finished."
                  : "Tap a name to view that garden."}
              </Text>
            </View>
            <Pressable
              onPress={() => setLeaderboardRemoveMode((v) => !v)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={
                leaderboardRemoveMode ? "Exit remove friends mode" : "Remove friends — show remove buttons on the leaderboard"
              }
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: B.radiusSm,
                backgroundColor: leaderboardRemoveMode ? "#FBE8E8" : B.surfaceMuted,
                borderWidth: 1,
                borderColor: leaderboardRemoveMode ? B.danger : B.border,
              }}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={22} color={TRASH_ICON_COLOR} />
            </Pressable>
          </View>
          {leaderboard.map((item, index) => (
            <View
              key={item.id}
              style={{
                marginBottom: B.spaceSm,
                paddingVertical: B.spaceMd,
                paddingHorizontal: B.spaceSm,
                borderRadius: B.radiusMd,
                backgroundColor: item.isSelf ? B.surfaceAccent : leaderboardRemoveMode ? B.surface : "transparent",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: B.spaceSm,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: 12, color: B.textSubtle, fontWeight: "800" }}>#{index + 1}</Text>
                <Pressable
                  onPress={() => {
                    if (leaderboardRemoveMode && !item.isSelf) return;
                    void openGarden(item);
                  }}
                  hitSlop={6}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "800",
                      color: leaderboardRemoveMode && !item.isSelf ? B.textMuted : B.accent,
                      ...(fontFamily ? { fontFamily } : {}),
                    }}
                  >
                    {item.name}
                    {item.isSelf ? " (you)" : ""}
                  </Text>
                </Pressable>
              </View>
              {leaderboardRemoveMode && !item.isSelf ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name} from friends`}
                  onPress={() => void handleRemoveFriend(item.id)}
                  style={{
                    backgroundColor: B.danger,
                    borderRadius: B.radiusMd,
                    paddingHorizontal: B.spaceSm,
                    paddingVertical: 8,
                    flexShrink: 0,
                  }}
                >
                  <Text style={{ color: B.onAccent, fontWeight: "800", fontSize: 12 }}>Remove</Text>
                </Pressable>
              ) : null}
              <View style={{ alignItems: "flex-end", flexShrink: 0 }}>
                <Text style={{ fontSize: 12, color: B.textMuted, fontWeight: "700" }}>Streak</Text>
                <Text style={{ fontSize: 16, fontWeight: "800", color: B.accent }}>{item.streak}d</Text>
                <Text style={{ fontSize: 11, color: B.textMuted, marginTop: 2 }}>{item.bloomsThisWeek} blooms / week</Text>
              </View>
            </View>
          ))}
        </View>
        {Platform.OS !== "web" && leaderboardRemoveMode ? (
          <Pressable
            onPress={exitLeaderboardRemoveMode}
            accessibilityRole="button"
            accessibilityLabel="Exit remove friends mode — tap below leaderboard"
            style={{ minHeight: 120 }}
          >
            <View style={{ flex: 1, minHeight: 120 }} />
          </Pressable>
        ) : null}
      </ScrollView>

      <FriendGardenModal
        visible={gardenViewer !== null}
        title={
          gardenViewer?.kind === "self"
            ? username
              ? `${username}’s garden`
              : "Your garden"
            : gardenViewer?.kind === "friend"
              ? `${gardenViewer.name}’s garden`
              : ""
        }
        flowers={gardenViewer?.kind === "self" ? selfGardenSorted : friendGardenFlowers}
        loading={gardenViewer?.kind === "friend" ? friendGardenLoading : false}
        previewNote={gardenViewer?.kind === "friend" ? friendGardenPreviewNote : null}
        onClose={closeGarden}
      />
    </SafeAreaView>
  );
}
