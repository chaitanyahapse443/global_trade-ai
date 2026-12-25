import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "@/src/theme/tokens";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Unavailable" }} />
      <View style={styles.container}>
        <Text style={styles.title}>Screen unavailable</Text>
        <Link href="/(tabs)" style={styles.link}>
          Return to Home
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: COLORS.background,
  },
  title: { fontSize: 18, fontWeight: "700", color: COLORS.textPrimary },
  link: { marginTop: 12, fontSize: 14, color: COLORS.blue, fontWeight: "600" },
});
