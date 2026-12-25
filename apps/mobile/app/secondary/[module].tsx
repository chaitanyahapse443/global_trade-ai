import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import {
  fetchMobileOrganizationDetail,
  fetchMobileSecondaryData,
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
import type {
  MobileSecondaryData,
  OrganizationSummary,
} from "@/src/types/platform";

type OrganizationDetail = OrganizationSummary & { businessType?: string };

export default function SecondaryModuleScreen() {
  const { module } = useLocalSearchParams<{ module: string }>();
  const { session, apiMode } = useAuth();
  const [data, setData] = useState<MobileSecondaryData | null>(null);
  const [orgDetail, setOrgDetail] = useState<OrganizationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);

    if (module === "organization") {
      if (!session) {
        setLoading(false);
        return;
      }
      fetchMobileOrganizationDetail(
        session.activeOrganization,
        session.accessToken,
      )
        .then((res) => {
          if (active) setOrgDetail(res);
        })
        .catch((err) => {
          if (active) {
            setErrorMessage(
              err instanceof Error ? err.message : "Organization unavailable.",
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    fetchMobileSecondaryData()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Module unavailable.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [module, session]);

  if (loading) return <LoadingView />;
  if (errorMessage) {
    return <ErrorView message={errorMessage} />;
  }

  if (module === "organization" && session) {
    const org: OrganizationDetail = orgDetail ?? session.activeOrganization;
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <DemoBanner mode={apiMode} />
        <Card style={styles.card}>
          <Text style={styles.title}>{org.name}</Text>
          <Text style={styles.muted}>
            Role: {org.role} • Country: {org.countryCode}
            {org.businessType ? ` • ${org.businessType}` : ""}
          </Text>
          <Badge
            label={
              session.isMockSession
                ? `Demo ${org.verificationStatus}`
                : org.verificationStatus
            }
            tone="teal"
          />
        </Card>
      </ScrollView>
    );
  }

  if (!data) {
    return <ErrorView message="Module unavailable." />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DemoBanner mode={apiMode} />

      {module === "rfqs" && (
        <Card style={styles.card}>
          <Text style={styles.title}>RFQs &amp; Quotations (Read-only)</Text>
          {data.rfqs.map((r) => (
            <View key={r.id} style={styles.row}>
              <Text style={styles.itemTitle}>
                {r.reference} — {r.productName}
              </Text>
              <Text style={styles.muted}>
                {r.quantityLabel} • {r.status} • {r.quoteCount} quotes
              </Text>
            </View>
          ))}
        </Card>
      )}

      {module === "market-intelligence" && (
        <Card style={styles.card}>
          <Text style={styles.title}>Market Intelligence (Simulated)</Text>
          {data.marketMarkets.map((m) => (
            <View key={m.rank} style={styles.row}>
              <Text style={styles.itemTitle}>
                #{m.rank} {m.country}
              </Text>
              <Text style={styles.muted}>
                Value: {m.valueFormatted} • Growth: {m.growth} • Tariff:{" "}
                {m.tariff}
              </Text>
            </View>
          ))}
        </Card>
      )}

      {module === "compliance" && (
        <Card style={styles.card}>
          <Text style={styles.title}>Compliance &amp; Documents (Read-only)</Text>
          {data.complianceDocs.map((d) => (
            <View key={d.id} style={styles.rowBetween}>
              <Text style={styles.itemTitle}>
                {d.documentType} {d.version > 0 ? `(v${d.version})` : ""}
              </Text>
              <Badge
                label={d.status}
                tone={
                  d.status === "Accepted"
                    ? "teal"
                    : d.status === "Missing"
                      ? "danger"
                      : "info"
                }
              />
            </View>
          ))}
        </Card>
      )}

      {module === "finance" && (
        <Card style={styles.card}>
          <Text style={styles.title}>
            Sandbox Settlement ({data.settlement.orderRef})
          </Text>
          <Text style={styles.warnText}>
            Sandbox demonstration only — no real money or operational escrow.
          </Text>
          <Text style={styles.muted}>
            Agreed: {data.settlement.agreedFormatted} • Funded (sim):{" "}
            {data.settlement.fundedFormatted}
          </Text>
          <Text style={styles.muted}>
            Released (sim): {data.settlement.releasedFormatted} • Remaining:{" "}
            {data.settlement.remainingFormatted}
          </Text>
          {data.settlement.milestones.map((ms) => (
            <View key={ms.sequence} style={styles.row}>
              <Text style={styles.itemTitle}>
                {ms.sequence}. {ms.title} — {ms.amountFormatted}
              </Text>
              <Text style={styles.muted}>{ms.status}</Text>
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  card: { gap: 10 },
  title: { fontSize: 17, fontWeight: "700", color: COLORS.textPrimary },
  itemTitle: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  warnText: { fontSize: 12, color: COLORS.warningText },
  row: {
    gap: 2,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
});
