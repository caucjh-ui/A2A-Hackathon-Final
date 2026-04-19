import { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BloomCelebrationOverlay } from "../../src/components/BloomCelebrationOverlay";
import { MiniPlantStrip } from "../../src/components/MiniPlantStrip";
import { PlantVisual } from "../../src/components/PlantVisual";
import { ToastBanner } from "../../src/components/ToastBanner";
import { WireframeHeader } from "../../src/components/WireframeHeader";
import { localDayKey } from "../../src/domain/date";
import { heroVisualStage } from "../../src/domain/plant";
import { playfulFontFamily } from "../../src/theme/fonts";
import { useGardenStore } from "../../src/store/gardenStore";
import { Brainstorm as B } from "../../src/theme/brainstorm";

const CARD_WIDTH_SHRINK = 400;
const CARD_MIN_WIDTH = 200;
/** Shared inset so the + control lines up with the task list’s horizontal padding. */
const TASK_CARD_PAD_H = B.spaceXl + B.spaceMd;

export default function TasksScreen() {
  const { width: windowW } = useWindowDimensions();
  const today = useMemo(() => localDayKey(), []);
  const [draft, setDraft] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [listEditMode, setListEditMode] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");

  const innerContentW = windowW - B.spaceLg * 2;
  const cardWidth = Math.max(CARD_MIN_WIDTH, innerContentW - CARD_WIDTH_SHRINK);

  const tasks = useGardenStore((s) => s.tasks);
  const earnedFlowers = useGardenStore((s) => s.earnedFlowers);
  const bloomsByDay = useGardenStore((s) => s.bloomsByDay);
  const streak = useGardenStore((s) => s.streak);
  const toast = useGardenStore((s) => s.toast);
  const bloomCelebration = useGardenStore((s) => s.bloomCelebration);
  const clearToast = useGardenStore((s) => s.clearToast);
  const clearBloomCelebration = useGardenStore((s) => s.clearBloomCelebration);
  const addTask = useGardenStore((s) => s.addTask);
  const updateTaskTitle = useGardenStore((s) => s.updateTaskTitle);
  const deleteTask = useGardenStore((s) => s.deleteTask);
  const toggleTask = useGardenStore((s) => s.toggleTask);
  const rollIncompleteToTomorrow = useGardenStore((s) => s.rollIncompleteToTomorrow);

  const list = tasks.filter((t) => t.dayKey === today);
  const done = list.filter((t) => t.done).length;
  const total = list.length;
  const bloomsToday = bloomsByDay[today] ?? 0;
  const allDone = total > 0 && done === total;
  const heroFullBloom = bloomsToday >= 2 || (bloomsToday === 1 && allDone);
  const heroStage = heroVisualStage(bloomsToday, done, total);

  const flower1Today = useMemo(
    () => earnedFlowers.find((f) => f.dayKey === today && f.roundIndex === 1),
    [earnedFlowers, today],
  );
  const flower2Today = useMemo(
    () => earnedFlowers.find((f) => f.dayKey === today && f.roundIndex === 2),
    [earnedFlowers, today],
  );

  const heroBloomFlower = useMemo(() => {
    if (!heroFullBloom) return null;
    if (bloomsToday >= 2 && flower2Today) return { typeId: flower2Today.typeId, emoji: flower2Today.emoji, name: flower2Today.name };
    if (flower1Today) return { typeId: flower1Today.typeId, emoji: flower1Today.emoji, name: flower1Today.name };
    return null;
  }, [heroFullBloom, bloomsToday, flower1Today, flower2Today]);

  const fontFamily = playfulFontFamily();

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    addTask(trimmed);
    setDraft("");
    setComposerOpen(false);
  };

  const startEditing = (id: string, title: string) => {
    setEditingTaskId(id);
    setEditingDraft(title);
  };

  const saveEditing = () => {
    if (!editingTaskId) return;
    updateTaskTitle(editingTaskId, editingDraft);
    setEditingTaskId(null);
    setEditingDraft("");
  };

  const exitEditMode = () => {
    setListEditMode(false);
    setEditingTaskId(null);
    setEditingDraft("");
  };

  const closeComposer = useCallback(() => {
    setComposerOpen(false);
    setDraft("");
  }, []);

  useEffect(() => {
    if (!composerOpen || Platform.OS !== "web") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeComposer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [composerOpen, closeComposer]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: B.canvas }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={{ flex: 1, paddingHorizontal: B.spaceLg, paddingTop: B.spaceMd }}>
          <WireframeHeader title="Daily To-Do" />

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, gap: B.spaceLg, paddingBottom: B.spaceXl }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View
              style={{
                alignSelf: "center",
                width: cardWidth,
                backgroundColor: B.surface,
                borderRadius: B.radiusXl,
                paddingVertical: B.spaceXl + B.spaceSm,
                paddingHorizontal: TASK_CARD_PAD_H,
                minHeight: 160,
                ...B.shadowCard,
              }}
            >
              <View
                style={{
                  position: "absolute",
                  top: B.spaceMd + 16,
                  right: TASK_CARD_PAD_H + 16,
                  zIndex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Pressable
                  onPress={() => {
                    if (listEditMode) exitEditMode();
                    else setListEditMode(true);
                  }}
                  hitSlop={8}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: B.radiusSm,
                    backgroundColor: listEditMode ? B.surfaceMuted : B.surfaceAccent,
                    borderWidth: 1,
                    borderColor: B.border,
                  }}
                >
                  <Text style={{ color: B.accent, fontSize: 12, fontWeight: "700", ...(fontFamily ? { fontFamily } : {}) }}>
                    {listEditMode ? "Done" : "Edit"}
                  </Text>
                </Pressable>

                <Pressable onPress={() => setComposerOpen((v) => !v)} hitSlop={12}>
                  <Text style={{ fontSize: 26, fontWeight: "700", color: B.accent }}>+</Text>
                </Pressable>
              </View>

              <View style={{ paddingTop: 44 }}>
              {composerOpen ? (
                <View style={{ marginBottom: B.spaceMd }}>
                  <TextInput
                    value={draft}
                    onChangeText={setDraft}
                    placeholder="New task…"
                    placeholderTextColor={B.textSubtle}
                    onKeyPress={({ nativeEvent }) => {
                      const k = nativeEvent.key;
                      if (k === "Escape" || k === "Esc") closeComposer();
                    }}
                    style={{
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
                    returnKeyType="done"
                    blurOnSubmit
                    onSubmitEditing={submitDraft}
                  />
                  <Pressable
                    onPress={submitDraft}
                    style={{
                      marginTop: B.spaceSm,
                      alignSelf: "flex-start",
                      backgroundColor: B.accent,
                      borderRadius: B.radiusMd,
                      paddingHorizontal: B.spaceLg,
                      paddingVertical: 10,
                    }}
                  >
                    <Text style={{ color: B.onAccent, fontWeight: "800" }}>Add</Text>
                  </Pressable>
                </View>
              ) : null}

              {listEditMode ? (
                <Text style={{ marginBottom: B.spaceSm, color: B.textSubtle, fontSize: 12, ...(fontFamily ? { fontFamily } : {}) }}>
                  Edit mode: tap a task to rename, or use Delete to remove it.
                </Text>
              ) : null}

              <View style={{ paddingBottom: B.spaceSm }}>
                {list.length === 0 ? (
                  <Text
                    style={{
                      marginTop: 8,
                      color: B.textSubtle,
                      fontSize: 16,
                      ...(fontFamily ? { fontFamily } : {}),
                    }}
                  >
                    Tap + to add a task for today.
                  </Text>
                ) : (
                  list.map((item) => (
                    <View key={item.id} style={{ marginBottom: B.spaceMd }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Pressable
                        onPress={() => toggleTask(item.id)}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 4,
                          borderWidth: 2,
                          borderColor: B.accent,
                          backgroundColor: item.done ? B.accent : "transparent",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {item.done ? <Text style={{ color: B.onAccent, fontSize: 12, fontWeight: "800" }}>✓</Text> : null}
                      </Pressable>

                      {editingTaskId === item.id ? (
                        <TextInput
                          value={editingDraft}
                          onChangeText={setEditingDraft}
                          autoFocus
                          placeholder="Edit task"
                          placeholderTextColor={B.textSubtle}
                          returnKeyType="done"
                          blurOnSubmit
                          onSubmitEditing={saveEditing}
                          style={{
                            flex: 1,
                            borderWidth: 1,
                            borderColor: B.border,
                            borderRadius: B.radiusSm,
                            paddingHorizontal: B.spaceSm,
                            paddingVertical: 7,
                            fontSize: 16,
                            color: B.text,
                            backgroundColor: B.surfaceMuted,
                            ...(fontFamily ? { fontFamily } : {}),
                          }}
                        />
                      ) : listEditMode ? (
                        <Pressable onPress={() => startEditing(item.id, item.title)} style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontSize: 17,
                              color: item.done ? B.textMuted : B.text,
                              textDecorationLine: item.done ? "line-through" : "none",
                              ...(fontFamily ? { fontFamily } : {}),
                            }}
                          >
                            {item.title}
                          </Text>
                        </Pressable>
                      ) : (
                        <Text
                          style={{
                            flex: 1,
                            fontSize: 17,
                            color: item.done ? B.textMuted : B.text,
                            textDecorationLine: item.done ? "line-through" : "none",
                            ...(fontFamily ? { fontFamily } : {}),
                          }}
                        >
                          {item.title}
                        </Text>
                      )}

                      {listEditMode ? (
                        <View style={{ flexDirection: "row", gap: 6 }}>
                          {editingTaskId === item.id ? (
                            <>
                              <Pressable
                                onPress={saveEditing}
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 4,
                                  borderRadius: B.radiusSm,
                                  backgroundColor: B.surfaceAccent,
                                }}
                              >
                                <Text style={{ color: B.accent, fontWeight: "700", fontSize: 12, ...(fontFamily ? { fontFamily } : {}) }}>Save</Text>
                              </Pressable>
                              <Pressable
                                onPress={() => {
                                  setEditingTaskId(null);
                                  setEditingDraft("");
                                }}
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 4,
                                  borderRadius: B.radiusSm,
                                  backgroundColor: B.surfaceMuted,
                                }}
                              >
                                <Text style={{ color: B.textMuted, fontWeight: "700", fontSize: 12, ...(fontFamily ? { fontFamily } : {}) }}>Cancel</Text>
                              </Pressable>
                            </>
                          ) : (
                            <Pressable
                              onPress={() => {
                                if (editingTaskId === item.id) {
                                  setEditingTaskId(null);
                                  setEditingDraft("");
                                }
                                deleteTask(item.id);
                              }}
                              style={{
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: B.radiusSm,
                                backgroundColor: "#FBE8E8",
                              }}
                            >
                              <Text style={{ color: B.danger, fontWeight: "700", fontSize: 12, ...(fontFamily ? { fontFamily } : {}) }}>Delete</Text>
                            </Pressable>
                          )}
                        </View>
                      ) : null}
                    </View>
                    {listEditMode && editingTaskId === item.id ? (
                      <View style={{ marginTop: 6, alignItems: "flex-start" }}>
                        <Text style={{ fontSize: 11, color: B.textSubtle, ...(fontFamily ? { fontFamily } : {}) }}>
                          Edit the text, then press Enter or tap Save.
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  ))
                )}
              </View>
              </View>
            </View>

            <View
              style={{
                alignSelf: "center",
                width: cardWidth,
                backgroundColor: B.surface,
                borderRadius: B.radiusXl,
                padding: B.spaceLg,
                ...B.shadowCard,
              }}
            >
              <View style={{ alignItems: "center" }}>
                <PlantVisual
                  stage={heroStage}
                  size="md"
                  fullBloom={heroFullBloom}
                  bloomFlower={heroBloomFlower}
                />
                <Text
                  style={{
                    marginTop: B.spaceSm,
                    color: B.textMuted,
                    fontSize: 14,
                    textAlign: "center",
                    maxWidth: 320,
                    ...(fontFamily ? { fontFamily } : {}),
                  }}
                >
                  {total === 0
                    ? "Add a task to wake the seed."
                    : bloomsToday >= 2
                      ? `${done}/${total} complete · two blooms earned today`
                      : `${done}/${total} complete · up to 2 blooms/day`}
                </Text>
                <Text style={{ marginTop: 4, fontSize: 13, fontWeight: "700", color: B.accent }}>
                  Streak · {streak} day{streak === 1 ? "" : "s"}
                </Text>
              </View>

              <View style={{ marginTop: B.spaceMd }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "800",
                    color: B.textMuted,
                    marginBottom: B.spaceSm,
                    textTransform: "uppercase",
                  }}
                >
                  Growing · compact
                </Text>
                <MiniPlantStrip done={done} total={total} bloomsToday={bloomsToday} allDone={allDone} />
              </View>

              <Pressable onPress={rollIncompleteToTomorrow} style={{ marginTop: B.spaceLg, alignItems: "center" }}>
                <Text style={{ color: B.accent, fontWeight: "700", fontSize: 14, ...(fontFamily ? { fontFamily } : {}) }}>
                  Roll incomplete tasks to tomorrow
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      <ToastBanner message={toast} onDismiss={clearToast} />
      <BloomCelebrationOverlay celebration={bloomCelebration} onDismiss={clearBloomCelebration} />
    </SafeAreaView>
  );
}
