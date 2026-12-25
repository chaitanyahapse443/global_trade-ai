import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { fetchMobilePartners, fetchMobileProducts } from "@/src/api/modules";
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
import type { MobilePartner, MobileProduct } from "@/src/types/platform";

type DiscoverTab = "products" | "suppliers" | "buyers";

export default function DiscoverScreen() {
  const router = useRouter();
  const { session, apiMode } = useAuth();
  const [tab, setTab] = useState<DiscoverTab>("products");
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<MobileProduct[]>([]);
  const [partners, setPartners] = useState<MobilePartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      if (tab === "products") {
        const res = await fetchMobileProducts({
          search,
          viewerOrg: session.activeOrganization,
          token: session.accessToken,
        });
        setProducts(res);
      } else {
        const res = await fetchMobilePartners(
          tab === "suppliers" ? "supplier" : "buyer",
        );
        setPartners(res);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to load discovery data.",
      );
    } finally {
      setLoading(false);
    }
  }, [session, tab, search]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner mode={apiMode} />

      {/* Category tabs */}
      <View style={styles.tabRow}>
        {(
          [
            { id: "products", label: "Products" },
            { id: "suppliers", label: "Suppliers" },
            { id: "buyers", label: "Buyers" },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === "products" && (
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={16}
            color={COLORS.textSecondary}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search products, SKU, or HS code..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>
      )}

      {loading ? (
        <LoadingView />
      ) : errorMessage ? (
        <ErrorView message={errorMessage} onRetry={() => void load()} />
      ) : tab === "products" ? (
        products.length === 0 ? (
          <EmptyView
            title="No products found"
            subtitle="Adjust your search or check back when suppliers publish listings."
          />
        ) : (
          products.map((prod) => (
            <Card key={prod.id} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <Badge label={prod.provenance} tone="neutral" />
                <Badge
                  label={prod.status}
                  tone={prod.status === "active" ? "teal" : "warning"}
                />
              </View>
              <View style={styles.imgPlaceholder}>
                <Ionicons
                  name="cube-outline"
                  size={24}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.muted}>No product image</Text>
              </View>
              <Text style={styles.itemTitle}>{prod.name}</Text>
              <Text style={styles.muted}>
                {prod.supplierName} • {prod.countryCode} • {prod.sku}
              </Text>
              <View style={styles.metricsRow}>
                <View>
                  <Text style={styles.metricLabel}>MOQ</Text>
                  <Text style={styles.metricVal}>
                    {prod.moq.toLocaleString()} {prod.moqUnit}
                  </Text>
                </View>
                <View>
                  <Text style={styles.metricLabel}>Indicative price</Text>
                  <Text style={styles.metricVal}>
                    {prod.currency} {prod.indicativeUnitPrice} / {prod.moqUnit}
                  </Text>
                </View>
              </View>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => router.push(`/products/${prod.id}` as never)}
              >
                <Text style={styles.primaryBtnText}>View details</Text>
              </Pressable>
            </Card>
          ))
        )
      ) : partners.length === 0 ? (
        <EmptyView
          title="No partners found"
          subtitle="No matching records available."
        />
      ) : (
        partners.map((p) => (
          <Card key={p.id} style={styles.itemCard}>
            <View style={styles.rowBetween}>
              <Badge label={p.provenance} tone="neutral" />
              {p.suitabilityScore !== undefined && (
                <Badge
                  label={`Suitability ${p.suitabilityScore}/100 (Sample)`}
                  tone="info"
                />
              )}
            </View>
            <Text style={styles.itemTitle}>{p.companyName}</Text>
            <Text style={styles.muted}>
              {p.location} • {p.businessType}
            </Text>
            <Text style={styles.bodyText}>{p.summary}</Text>
            <Text style={styles.muted}>Evidence: {p.evidenceNote}</Text>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: "center" },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: COLORS.blue },
  tabText: { fontSize: 14, fontWeight: "500", color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.blue, fontWeight: "600" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  itemCard: { gap: 8 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  imgPlaceholder: {
    height: 92,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  itemTitle: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  bodyText: { fontSize: 13, color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  metricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  metricLabel: { fontSize: 11, color: COLORS.textSecondary },
  metricVal: { fontSize: 14, fontWeight: "600", color: COLORS.textPrimary },
  primaryBtn: {
    backgroundColor: COLORS.blue,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
});
