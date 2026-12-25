import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchMobileOrderById } from "@/src/api/modules";
import { useAuth } from "@/src/auth/auth-context";
import {
  Badge,
  Card,
  DemoBanner,
  ErrorView,
  LoadingView,
} from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";
import type { MobileOrder } from "@/src/types/platform";

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session, apiMode } = useAuth();
  const [order, setOrder] = useState<MobileOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !id) return;
    let active = true;
    fetchMobileOrderById(id, session.activeOrganization)
      .then((res) => {
        if (active) setOrder(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Order unavailable.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session, id]);

  if (loading) return <LoadingView />;
  if (errorMessage || !order) {
    return <ErrorView message={errorMessage ?? "Order not found."} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner mode={apiMode} />

      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>{order.reference}</Text>
          <Badge label={order.status} tone="teal" />
        </View>
        <Text style={styles.subTitle}>{order.productName}</Text>
        <Text style={styles.muted}>
          {order.routeLabel} • {order.quantity.toLocaleString()} {order.unit}
        </Text>
        <Text style={styles.muted}>
          {order.agreedTotalFormatted} • {order.incoterm} {order.namedPlace}
        </Text>
        <Text style={styles.muted}>{order.acceptedQuoteRef}</Text>
      </Card>

      {/* Vertical Lifecycle */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Order lifecycle</Text>
        {order.timeline.map((step) => (
          <View key={step.id} style={styles.stepRow}>
            <Ionicons
              name={
                step.state === "completed"
                  ? "checkmark-circle"
                  : step.state === "active"
                    ? "radio-button-on"
                    : "ellipse-outline"
              }
              size={18}
              color={
                step.state === "completed"
                  ? COLORS.teal
                  : step.state === "active"
                    ? COLORS.blue
                    : "#94A3B8"
              }
            />
            <View style={styles.flex}>
              <Text style={styles.stepLabel}>{step.label}</Text>
              <Text style={styles.muted}>
                {step.timestampLabel} • {step.detail}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      {/* Linked Modules */}
      <Card style={styles.card}>
        <Pressable
          style={styles.linkRow}
          onPress={() => router.push(`/shipments/${order.shipmentId}` as never)}
        >
          <Text style={styles.linkLabel}>Track shipment</Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={COLORS.textSecondary}
          />
        </Pressable>
        <Pressable
          style={styles.linkRow}
          onPress={() => router.push("/secondary/compliance" as never)}
        >
          <Text style={styles.linkLabel}>
            Documents &amp; compliance ({order.documentsCount})
          </Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={COLORS.textSecondary}
          />
        </Pressable>
        <Pressable
          style={styles.linkRow}
          onPress={() => router.push("/secondary/finance" as never)}
        >
          <Text style={styles.linkLabel}>Settlement summary (Sandbox)</Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={COLORS.textSecondary}
          />
        </Pressable>
      </Card>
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
  subTitle: { fontSize: 14, fontWeight: "600", color: COLORS.textPrimary },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 4 },
  stepLabel: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  linkLabel: { fontSize: 14, fontWeight: "500", color: COLORS.blue },
});
