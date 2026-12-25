import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchMobileHome } from "@/src/api/modules";
import { useAuth } from "@/src/auth/auth-context";
import { Badge, Card, DemoBanner, LoadingView } from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";
import type { MobileHomeSummary } from "@/src/types/platform";

export default function HomeScreen() {
  const router = useRouter();
  const { session, apiMode } = useAuth();
  const [summary, setSummary] = useState<MobileHomeSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    let active = true;
    fetchMobileHome(session.activeOrganization)
      .then((res) => {
        if (active) setSummary(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session]);

  if (!session || loading || !summary) {
    return <LoadingView label="Loading workspace..." />;
  }

  const firstName = session.user.name.split(" ")[0] ?? session.user.name;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View>
        <Text style={styles.greeting}>Hello, {firstName}</Text>
        <Text style={styles.subtext}>
          {session.activeOrganization.name} • {session.activeOrganization.role}
        </Text>
      </View>

      <DemoBanner mode={apiMode} />

      {apiMode === "api" && (
        <Card style={styles.apiNotice}>
          <Text style={styles.apiNoticeTitle}>
            Dashboard aggregation unavailable
          </Text>
          <Text style={styles.apiNoticeText}>
            Live KPIs, orders, and AI workflows require backend services from
            Trade Operations and Intelligence. Product Catalog (Discover) and
            Organization profile are connected.
          </Text>
        </Card>
      )}

      {/* 2x2 KPI Grid */}
      <View style={styles.kpiGrid}>
        {[
          {
            label: "Active orders",
            value: summary.activeOrdersCount,
            icon: "cube-outline" as const,
            route: "/(tabs)/orders",
          },
          {
            label: "Open RFQs",
            value: summary.openRfqsCount,
            icon: "document-text-outline" as const,
            route: "/secondary/rfqs",
          },
          {
            label: "Shipments",
            value: summary.shipmentsCount,
            icon: "boat-outline" as const,
            route: "/(tabs)/orders",
          },
          {
            label: "Approvals",
            value: summary.pendingApprovalsCount,
            icon: "checkmark-circle-outline" as const,
            route: "/(tabs)/ai",
          },
        ].map((kpi) => (
          <Pressable
            key={kpi.label}
            style={styles.kpiCard}
            onPress={() => router.push(kpi.route as never)}
          >
            <View style={styles.kpiTop}>
              <Ionicons name={kpi.icon} size={18} color={COLORS.blue} />
              <Text style={styles.kpiLabel}>{kpi.label}</Text>
            </View>
            <Text style={styles.kpiValue}>
              {kpi.value !== null ? String(kpi.value) : "Unavailable"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Priority Tasks */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Priority tasks</Text>
        {summary.priorityTasks.length === 0 ? (
          <Text style={styles.muted}>No active tasks in this mode.</Text>
        ) : (
          summary.priorityTasks.map((t) => (
            <Pressable
              key={t.id}
              style={styles.listRow}
              onPress={() => router.push(t.route as never)}
            >
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{t.title}</Text>
                <Text style={styles.muted}>{t.subtitle}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={COLORS.textSecondary}
              />
            </Pressable>
          ))
        )}
      </Card>

      {/* Recent Order */}
      <Card style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Recent order</Text>
          {summary.recentOrder && (
            <Badge label={summary.recentOrder.statusLabel} tone="teal" />
          )}
        </View>
        {!summary.recentOrder ? (
          <Text style={styles.muted}>
            No order data available in API mode yet.
          </Text>
        ) : (
          <Pressable
            style={styles.listRow}
            onPress={() =>
              router.push(`/orders/${summary.recentOrder?.id}` as never)
            }
          >
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>
                {summary.recentOrder.reference}
              </Text>
              <Text style={styles.muted}>
                {summary.recentOrder.routeLabel} •{" "}
                {summary.recentOrder.amountFormatted}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={COLORS.textSecondary}
            />
          </Pressable>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  flex: { flex: 1 },
  greeting: { fontSize: 22, fontWeight: "700", color: COLORS.textPrimary },
  subtext: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  apiNotice: { gap: 4, backgroundColor: COLORS.infoBg, borderColor: "#BFDBFE" },
  apiNoticeTitle: { fontSize: 13, fontWeight: "600", color: COLORS.navy },
  apiNoticeText: { fontSize: 12, color: COLORS.textSecondary },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  kpiCard: {
    width: "48.5%",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: 6,
  },
  kpiTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  kpiLabel: { fontSize: 12, fontWeight: "500", color: COLORS.textSecondary },
  kpiValue: { fontSize: 20, fontWeight: "700", color: COLORS.textPrimary },
  section: { gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  rowTitle: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
});
