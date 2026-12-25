import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchMobileProductById } from "@/src/api/modules";
import { useAuth } from "@/src/auth/auth-context";
import {
  Badge,
  Card,
  DemoBanner,
  ErrorView,
  LoadingView,
} from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";
import type { MobileProduct } from "@/src/types/platform";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, apiMode } = useAuth();
  const [product, setProduct] = useState<MobileProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !id) return;
    let active = true;
    fetchMobileProductById({
      id,
      viewerOrg: session.activeOrganization,
      token: session.accessToken,
    })
      .then((res) => {
        if (active) setProduct(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Product unavailable.",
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
  if (errorMessage || !product) {
    return <ErrorView message={errorMessage ?? "Product not found."} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner mode={apiMode} />

      <Card style={styles.card}>
        <View style={styles.row}>
          <Badge label={product.provenance} tone="neutral" />
          <Badge label={product.status} tone="teal" />
        </View>
        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.muted}>
          {product.supplierName} ({product.countryCode}) • SKU {product.sku}
        </Text>
        <Text style={styles.body}>{product.description}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Commercial terms</Text>
        <View style={styles.kvRow}>
          <Text style={styles.muted}>Indicative price</Text>
          <Text style={styles.val}>
            {product.currency} {product.indicativeUnitPrice} / {product.moqUnit}
          </Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.muted}>Minimum order (MOQ)</Text>
          <Text style={styles.val}>
            {product.moq.toLocaleString()} {product.moqUnit}
          </Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.muted}>HS-code candidate</Text>
          <Text style={styles.val}>
            {product.hsCodeCandidate ?? "Pending classification"}
          </Text>
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Specifications &amp; certificates</Text>
        {product.specifications.length === 0 ? (
          <Text style={styles.muted}>No specifications listed.</Text>
        ) : (
          product.specifications.map((s) => (
            <View key={s.label} style={styles.kvRow}>
              <Text style={styles.muted}>{s.label}</Text>
              <Text style={styles.val}>{s.value}</Text>
            </View>
          ))
        )}
        <Text style={[styles.muted, { marginTop: 6 }]}>
          Certificates:{" "}
          {product.certificates.length > 0
            ? product.certificates.join(", ")
            : "None attached"}
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  card: { gap: 8 },
  row: { flexDirection: "row", gap: 8 },
  title: { fontSize: 18, fontWeight: "700", color: COLORS.textPrimary },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  body: { fontSize: 13, color: COLORS.textPrimary, lineHeight: 19 },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  val: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
});
