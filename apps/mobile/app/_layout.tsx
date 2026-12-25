import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/src/auth/auth-context";
import { COLORS } from "@/src/theme/tokens";

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const inLogin = segments[0] === "login";
    if (!session && !inLogin) {
      router.replace("/login");
    } else if (session && inLogin) {
      router.replace("/(tabs)");
    }
  }, [session, isLoading, segments, router]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: { fontWeight: "600" },
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="products/[id]" options={{ title: "Product detail" }} />
      <Stack.Screen name="orders/[id]" options={{ title: "Order detail" }} />
      <Stack.Screen
        name="shipments/[id]"
        options={{ title: "Shipment tracking" }}
      />
      <Stack.Screen name="ai/[id]" options={{ title: "Agent run detail" }} />
      <Stack.Screen
        name="secondary/[module]"
        options={{ title: "TradeSphere" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
