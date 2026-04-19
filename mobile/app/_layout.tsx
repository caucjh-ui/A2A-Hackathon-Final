import "react-native-gesture-handler";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { pullRemoteSnapshot, remoteEnabled } from "../src/services/remoteGarden";
import { useGardenStore } from "../src/store/gardenStore";

export default function RootLayout() {
  const recomputeWeeklyCosmetic = useGardenStore((s) => s.recomputeWeeklyCosmetic);

  useEffect(() => {
    recomputeWeeklyCosmetic();
  }, [recomputeWeeklyCosmetic]);

  useEffect(() => {
    if (!remoteEnabled()) return;
    void (async () => {
      const snap = await pullRemoteSnapshot();
      if (snap) {
        useGardenStore.setState((s) => ({
          ...s,
          ...snap,
          inviteCode: snap.inviteCode ?? s.inviteCode,
          username: snap.username ?? s.username,
          inviteSuffix: snap.inviteSuffix ?? s.inviteSuffix,
        }));
      }
      useGardenStore.getState().recomputeWeeklyCosmetic();
    })();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
