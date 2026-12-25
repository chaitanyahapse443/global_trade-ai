import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchMobileOrders, fetchMobileShipments } from "@/src/api/modules";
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
import type { MobileOrder, MobileShipment } from "@/src/types/platform";

export default function OrdersTabScreen() {
  const router = useRouter();
  const { session, apiMode } = useAuth();
  const [orders, setOrders] = useState<MobileOrder[]>([]);
  const [shipments, setShipments] = useState<MobileShipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const [ordRes, shpRes] = await Promise.all([
        fetchMobileOrders(session.activeOrganization),
        fetchMobileShipments(session.activeOrganization),
      ]);
      setOrders(ordRes);
      setShipments(shpRes);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to load orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner mode={apiMode} />

      {loading ? (
        <LoadingView />
      ) : errorMessage ? (
        <ErrorView message={errorMessage} onRetry={() => void load()} />
      ) : orders.length === 0 ? (
        <EmptyView
          title="No orders found"
          subtitle="Orders appear here once a quotation is accepted."
        />
      ) : (
        <>
          <Text style={styles.sectionHeader}>Orders</Text>
          {orders.map((ord) => (
            <Pressable
              key={ord.id}
              onPress={() => router.push(`/orders/${ord.id}` as never)}
            >
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.refText}>{ord.reference}</Text>
                  <Badge label={ord.status} tone="teal" />
                </View>
                <Text style={styles.title}>{ord.productName}</Text>
                <Text style={styles.muted}>
                  {ord.routeLabel} • {ord.agreedTotalFormatted}
                </Text>
              </Card>
            </Pressable>
          ))}

          <Text style={styles.sectionHeader}>Shipments</Text>
          {shipments.map((shp) => (
            <Pressable
              key={shp.id}
              onPress={() => router.push(`/shipments/${shp.id}` as never)}
            >
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.refText}>{shp.reference}</Text>
                  <Badge label={shp.provenance} tone="neutral" />
                </View>
                <Text style={styles.title}>
                  {shp.origin} → {shp.destination}
                </Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.muted}>
                    {shp.statusLabel} • ETA {shp.estimatedArrival}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.textSecondary}
                  />
                </View>
              </Card>
            </Pressable>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  sectionHeader: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  card: { gap: 6 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  refText: { fontSize: 13, fontWeight: "700", color: COLORS.blue },
  title: { fontSize: 14, fontWeight: "600", color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
});
