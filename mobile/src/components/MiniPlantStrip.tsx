import { useMemo } from "react";
import { Text, View } from "react-native";

import { localDayKey } from "../domain/date";
import { stageFromRatio } from "../domain/plant";
import { useGardenStore } from "../store/gardenStore";
import { Brainstorm as B } from "../theme/brainstorm";
import { PlantVisual } from "./PlantVisual";

type Props = {
  done: number;
  total: number;
  bloomsToday: number;
  allDone: boolean;
};

export function MiniPlantStrip({ done, total, bloomsToday, allDone }: Props) {
  const earnedFlowers = useGardenStore((s) => s.earnedFlowers);
  const today = useMemo(() => localDayKey(), []);
  const flower1 = useMemo(
    () => earnedFlowers.find((f) => f.dayKey === today && f.roundIndex === 1),
    [earnedFlowers, today],
  );
  const flower2 = useMemo(
    () => earnedFlowers.find((f) => f.dayKey === today && f.roundIndex === 2),
    [earnedFlowers, today],
  );

  const stage1 = bloomsToday >= 1 ? 5 : stageFromRatio(done, total);

  const showSecond = true;
  const secondGrowing = bloomsToday === 1 && !allDone;
  const secondFull = bloomsToday >= 2;

  let stage2 = 0 as ReturnType<typeof stageFromRatio>;
  let pot2FullBloom = false;
  if (secondFull) {
    pot2FullBloom = true;
    stage2 = 5;
  } else if (secondGrowing) {
    stage2 = stageFromRatio(done, Math.max(total, 1));
  } else {
    stage2 = 0;
  }

  const pot2Hint =
    bloomsToday === 1 && allDone
      ? "Add tasks for bloom #2"
      : bloomsToday === 0
        ? "2nd bloom unlocks after #1"
        : bloomsToday >= 2
          ? "Two blooms—nice!"
          : "Growing bloom #2";

  /** Fixed height for both plant slots so Plant 1 and Plant 2 cards match. (Taller to fit +40dp phase art.) */
  const PLANT_SLOT_HEIGHT = 176;

  return (
    <View
      style={{
        flexDirection: "row",
        gap: 10,
        alignItems: "flex-start",
        justifyContent: "space-between",
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 12, color: B.plant, marginBottom: 6, fontWeight: "600" }}>Today · Plant 1</Text>
        <PlantVisual
          stage={stage1}
          size="sm"
          stripSlotHeight={PLANT_SLOT_HEIGHT}
          fullBloom={bloomsToday >= 1}
          bloomFlower={bloomsToday >= 1 && flower1 ? { typeId: flower1.typeId, emoji: flower1.emoji, name: flower1.name } : null}
        />
      </View>
      {showSecond ? (
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: B.plant, marginBottom: 6, fontWeight: "600" }}>Today · Plant 2</Text>
          {secondFull || secondGrowing ? (
            <PlantVisual
              stage={stage2}
              size="sm"
              stripSlotHeight={PLANT_SLOT_HEIGHT}
              fullBloom={pot2FullBloom}
              bloomFlower={pot2FullBloom && flower2 ? { typeId: flower2.typeId, emoji: flower2.emoji, name: flower2.name } : null}
            />
          ) : (
            <View
              style={{
                height: PLANT_SLOT_HEIGHT,
                width: "100%",
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 10,
                paddingHorizontal: 8,
                borderRadius: B.radiusLg,
                backgroundColor: B.surfaceMuted,
                borderWidth: 1,
                borderColor: B.border,
                opacity: 0.95,
              }}
            >
              <Text style={{ fontSize: 28 }}>🫘</Text>
              <Text style={{ marginTop: 6, fontSize: 12, color: B.textMuted, textAlign: "center", fontWeight: "600" }}>
                {pot2Hint}
              </Text>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}
