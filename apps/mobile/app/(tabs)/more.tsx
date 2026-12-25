import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/src/auth/auth-context";
import { Badge, Card } from "@/src/components/ui";
import { COLORS, SPACING } from "@/src/theme/tokens";

const SECONDARY_MODULES = [
  {
    id: "organization",
    label: "Organization & memberships",
    icon: "business-outline" as const,
  },
  {
    id: "rfqs",
    label: "RFQs & Quotations (Read-only)",
    icon: "document-text-outline" as const,
  },
  {
    id: "market-intelligence",
    label: "Market Intelligence (Read-only)",
    icon: "bar-chart-outline" as const,
  },
  {
    id: "compliance",
    label: "Compliance & Documents (Read-only)",
    icon: "shield-checkmark-outline" as const,
  },
  {
    id: "finance",
    label: "Finance & Sandbox Settlement",
    icon: "wallet-outline" as const,
  },
];

export default function MoreScreen() {
  const router = useRouter();
  const { session, apiMode, switchOrganization, signOut } = useAuth();

  if (!session) return null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* User & Org Switcher */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.name}>{session.user.name}</Text>
            <Text style={styles.muted}>{session.user.email}</Text>
          </View>
          <Badge
            label={apiMode === "api" ? "API Mode" : "Mock Mode"}
            tone={apiMode === "api" ? "teal" : "warning"}
          />
        </View>

        <Text style={styles.subHeader}>Active organization</Text>
        {session.organizations.map((org) => {
          const active = org.id === session.activeOrganization.id;
          return (
            <Pressable
              key={org.id}
              onPress={() => switchOrganization(org.id)}
              style={[styles.orgRow, active && styles.orgActive]}
            >
              <View style={styles.flex}>
                <Text style={styles.orgName}>{org.name}</Text>
                <Text style={styles.muted}>
                  {org.role} • {org.countryCode}
                </Text>
              </View>
              {active && <Badge label="Active" tone="info" />}
            </Pressable>
          );
        })}
      </Card>

      {/* Secondary Modules */}
      <Card style={styles.card}>
        <Text style={styles.subHeader}>Workspaces</Text>
        {SECONDARY_MODULES.map((m) => (
          <Pressable
            key={m.id}
            style={styles.menuRow}
            onPress={() => router.push(`/secondary/${m.id}` as never)}
          >
            <Ionicons name={m.icon} size={18} color={COLORS.navy} />
            <Text style={styles.menuLabel}>{m.label}</Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={COLORS.textSecondary}
            />
          </Pressable>
        ))}
      </Card>

      <Pressable style={styles.logoutBtn} onPress={() => void signOut()}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.dangerText} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md },
  flex: { flex: 1 },
  card: { gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  name: { fontSize: 16, fontWeight: "700", color: COLORS.textPrimary },
  subHeader: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    marginTop: 4,
  },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  orgRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orgActive: { borderColor: COLORS.blue, backgroundColor: COLORS.infoBg },
  orgName: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  menuLabel: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: COLORS.dangerBg,
  },
  logoutText: { fontSize: 14, fontWeight: "600", color: COLORS.dangerText },
});
