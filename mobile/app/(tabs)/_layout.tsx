import { Tabs } from "expo-router";
import type { ComponentType } from "react";

import { TabIconGarden, TabIconSocials, TabIconTasks } from "../../src/components/TabBarIcons";
import { Brainstorm as B } from "../../src/theme/brainstorm";

type TabIconComponent = ComponentType<{ color: string; size?: number }>;

/** Scale up custom SVGs; React Navigation still passes ~25pt as `size`. */
const TAB_ICON_SCALE = 2.1;

function tabOptions(label: string, Icon: TabIconComponent) {
  return {
    title: label,
    tabBarIcon: ({ color, size }: { color: string; size: number }) => (
      <Icon color={color} size={Math.round(size * TAB_ICON_SCALE)} />
    ),
  };
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: "below-icon",
        tabBarShowLabel: true,
        tabBarIconStyle: {
          width: 64,
          height: 58,
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: B.tabBar,
          borderTopColor: B.borderStrong,
          /** Total bar height; bottom safe area uses library default padding (don’t override `paddingBottom` here or labels clip). */
          height: 116,
          paddingTop: 10,
        },
        tabBarActiveTintColor: B.tabActive,
        tabBarInactiveTintColor: B.tabInactive,
        tabBarLabelStyle: { fontWeight: "700", fontSize: 11, marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ ...tabOptions("To-Do", TabIconTasks), tabBarLabel: "To-Do" }} />
      <Tabs.Screen name="garden" options={{ ...tabOptions("Garden", TabIconGarden), tabBarLabel: "Garden" }} />
      <Tabs.Screen name="friends" options={{ ...tabOptions("Socials", TabIconSocials), tabBarLabel: "Socials" }} />
    </Tabs>
  );
}
