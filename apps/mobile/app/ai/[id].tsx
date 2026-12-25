import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  decideMobileDemoApproval,
  fetchMobileAgentRunById,
} from "@/src/api/modules";
import { useAuth } from "@/src/auth/auth-context";
import {
  Badge,
  Card,
  DemoBanner,
  ErrorView,
  LoadingView,
} from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";
import type { MobileAgentRun } from "@/src/types/platform";

export default function AgentRunDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apiMode } = useAuth();
  const [run, setRun] = useState<MobileAgentRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    fetchMobileAgentRunById(id)
      .then((res) => {
        if (active) setRun(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Agent run unavailable.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDecision(
    decision: "approved" | "rejected" | "changes_requested",
  ) {
    if (!run) return;
    try {
      const updated = await decideMobileDemoApproval(run.id, decision);
      setRun(updated);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Action failed.");
    }
  }

  if (loading) return <LoadingView />;
  if (errorMessage || !run) {
    return <ErrorView message={errorMessage ?? "Agent run not found."} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner
        mode={apiMode}
        text="Recorded demo — No live LLM output. Approving a draft does not grant legal clearance or release funds."
      />

      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>{run.reference}</Text>
          <Badge label={run.provenance} tone="danger" />
        </View>
        <Text style={styles.sub}>{run.workflowLabel}</Text>
        <Text style={styles.muted}>
          {run.contextLabel} • Status: {run.status}
        </Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Tool execution timeline</Text>
        {run.steps.map((s) => (
          <View key={s.id} style={styles.stepRow}>
            <Ionicons
              name={s.status === "completed" ? "checkmark-circle" : "time"}
              size={18}
              color={s.status === "completed" ? COLORS.teal : COLORS.warningText}
            />
            <View style={styles.flex}>
              <Text style={styles.stepTitle}>{s.label}</Text>
              <Text style={styles.muted}>{s.detail}</Text>
            </View>
          </View>
        ))}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Evidence &amp; limitations</Text>
        {run.evidenceSummary.map((ev) => (
          <Text key={ev} style={styles.body}>
            • {ev}
          </Text>
        ))}
        {run.limitations.map((lim) => (
          <Text key={lim} style={styles.warnText}>
            ! {lim}
          </Text>
        ))}
      </Card>

      {run.approvalDecision && (
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Human review (Demo)</Text>
            <Badge
              label={run.approvalDecision}
              tone={
                run.approvalDecision === "approved"
                  ? "teal"
                  : run.approvalDecision === "pending"
                    ? "warning"
                    : "danger"
              }
            />
          </View>
          {run.draftNote && <Text style={styles.body}>{run.draftNote}</Text>}

          {run.approvalDecision === "pending" && apiMode === "mock" && (
            <View style={styles.btnRow}>
              <Pressable
                style={[styles.btn, styles.btnOutline]}
                onPress={() => void handleDecision("rejected")}
              >
                <Text style={styles.btnOutlineText}>Reject</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, styles.btnPrimary]}
                onPress={() => void handleDecision("approved")}
              >
                <Text style={styles.btnPrimaryText}>Approve draft</Text>
              </Pressable>
            </View>
          )}
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  flex: { flex: 1 },
  card: { gap: 8 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 18, fontWeight: "700", color: COLORS.textPrimary },
  sub: { fontSize: 14, fontWeight: "600", color: COLORS.textPrimary },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  body: { fontSize: 13, color: COLORS.textPrimary, lineHeight: 18 },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  warnText: { fontSize: 12, color: COLORS.warningText },
  stepRow: { flexDirection: "row", gap: 10, paddingVertical: 4 },
  stepTitle: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  btn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: "center" },
  btnPrimary: { backgroundColor: COLORS.blue },
  btnPrimaryText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  btnOutline: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  btnOutlineText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "600" },
});
