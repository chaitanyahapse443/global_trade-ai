import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { COLORS } from "@/src/theme/tokens";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: "#FFFFFF",
        headerTitle: "TradeSphere",
        headerTitleStyle: { fontWeight: "700", fontSize: 17 },
        tabBarActiveTintColor: COLORS.blue,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
        },
        sceneStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="home-outline"
              size={size}
              color={focused ? COLORS.blue : COLORS.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: "Discover",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="search-outline"
              size={size}
              color={focused ? COLORS.blue : COLORS.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="cube-outline"
              size={size}
              color={focused ? COLORS.blue : COLORS.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: "AI",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="sparkles-outline"
              size={size}
              color={focused ? COLORS.blue : COLORS.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="ellipsis-horizontal"
              size={size}
              color={focused ? COLORS.blue : COLORS.textSecondary}
            />
          ),
        }}
      />
    </Tabs>
  );
}
