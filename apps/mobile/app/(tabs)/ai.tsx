import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchMobileAgentRuns } from "@/src/api/modules";
import { useAuth } from "@/src/auth/auth-context";
import {
  Badge,
  Card,
  DemoBanner,
  EmptyView,
  ErrorView,
  LoadingView,
} from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";
import type { MobileAgentRun } from "@/src/types/platform";

export default function AiTabScreen() {
  const router = useRouter();
  const { apiMode } = useAuth();
  const [runs, setRuns] = useState<MobileAgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchMobileAgentRuns();
      setRuns(res);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "AI Workspace unavailable.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner
        mode={apiMode}
        text="Recorded demo — No live LLM connected. Workflows show deterministic recorded examples."
      />

      {loading ? (
        <LoadingView />
      ) : errorMessage ? (
        <ErrorView message={errorMessage} onRetry={() => void load()} />
      ) : runs.length === 0 ? (
        <EmptyView
          title="No agent runs"
          subtitle="Agent workflow runs will appear here."
        />
      ) : (
        runs.map((run) => (
          <Pressable
            key={run.id}
            onPress={() => router.push(`/ai/${run.id}` as never)}
          >
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.ref}>{run.reference}</Text>
                <Badge
                  label={
                    run.status === "awaiting_approval"
                      ? "Awaiting review"
                      : run.status
                  }
                  tone={
                    run.status === "awaiting_approval" ? "warning" : "teal"
                  }
                />
              </View>
              <Text style={styles.title}>{run.workflowLabel}</Text>
              <Text style={styles.muted}>{run.contextLabel}</Text>
              <View style={styles.rowBetween}>
                <Badge label={run.provenance} tone="neutral" />
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={COLORS.textSecondary}
                />
              </View>
            </Card>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  card: { gap: 6 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ref: { fontSize: 13, fontWeight: "700", color: COLORS.blue },
  title: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
});
