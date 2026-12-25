import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchMobileShipmentById } from "@/src/api/modules";
import { useAuth } from "@/src/auth/auth-context";
import {
  Badge,
  Card,
  DemoBanner,
  ErrorView,
  LoadingView,
} from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";
import type { MobileShipment } from "@/src/types/platform";

export default function ShipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, apiMode } = useAuth();
  const [shipment, setShipment] = useState<MobileShipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !id) return;
    let active = true;
    fetchMobileShipmentById(id, session.activeOrganization)
      .then((res) => {
        if (active) setShipment(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Shipment unavailable.",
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
  if (errorMessage || !shipment) {
    return <ErrorView message={errorMessage ?? "Shipment not found."} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner
        mode={apiMode}
        text="Simulated carrier tracking — no live carrier API is connected."
      />

      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>{shipment.reference}</Text>
          <Badge label={shipment.provenance} tone="neutral" />
        </View>
        <Text style={styles.sub}>
          {shipment.origin} → {shipment.destination}
        </Text>
        <Text style={styles.muted}>
          Order {shipment.orderReference} • {shipment.statusLabel} • ETA{" "}
          {shipment.estimatedArrival}
        </Text>
        <Text style={styles.muted}>
          Carrier: {shipment.carrierName ?? "Pending assignment"}
        </Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Shipment event timeline</Text>
        {shipment.events.map((ev) => (
          <View key={ev.id} style={styles.eventRow}>
            <View style={styles.rowBetween}>
              <Text style={styles.evTitle}>{ev.title}</Text>
              <Badge
                label={ev.isActual ? "Actual" : "Simulated"}
                tone={ev.isActual ? "teal" : "neutral"}
              />
            </View>
            <Text style={styles.muted}>
              {ev.location} • {ev.timestampLabel} • {ev.source}
            </Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  card: { gap: 8 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 18, fontWeight: "700", color: COLORS.textPrimary },
  sub: { fontSize: 14, fontWeight: "600", color: COLORS.textPrimary },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  eventRow: {
    gap: 4,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  evTitle: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
});
