import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { COLORS, SPACING } from "@/src/theme/tokens";

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type BadgeTone = "neutral" | "info" | "teal" | "warning" | "danger" | "success";

const TONE_MAP: Record<BadgeTone, { bg: string; text: string }> = {
  neutral: { bg: "#F1F5F9", text: "#475569" },
  info: { bg: COLORS.infoBg, text: COLORS.infoText },
  teal: { bg: "#E6F4F4", text: COLORS.teal },
  warning: { bg: COLORS.warningBg, text: COLORS.warningText },
  danger: { bg: COLORS.dangerBg, text: COLORS.dangerText },
  success: { bg: COLORS.successBg, text: COLORS.successText },
};

export function Badge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const palette = TONE_MAP[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function DemoBanner({
  mode,
  text,
}: {
  mode: "mock" | "api";
  text?: string;
}) {
  if (mode !== "mock") return null;
  return (
    <View style={styles.demoBanner}>
      <Ionicons name="flask-outline" size={16} color={COLORS.warningText} />
      <Text style={styles.demoBannerText}>
        {text ??
          "Demo mode — Local demonstration fixtures only. Not synced with live transactions."}
      </Text>
      <Badge label="DEMO" tone="warning" />
    </View>
  );
}

export function LoadingView({ label = "Loading..." }: { label?: string }) {
  return (
    <View style={styles.centerBox}>
      <ActivityIndicator size="small" color={COLORS.blue} />
      <Text style={styles.mutedText}>{label}</Text>
    </View>
  );
}

export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card style={styles.centerCard}>
      <Ionicons name="alert-circle-outline" size={28} color={COLORS.dangerText} />
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && (
        <Pressable style={styles.retryBtn} onPress={onRetry}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </Pressable>
      )}
    </Card>
  );
}

export function EmptyView({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <Card style={styles.centerCard}>
      <Ionicons name="cube-outline" size={28} color={COLORS.textSecondary} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.mutedText}>{subtitle}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  demoBannerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.warningText,
  },
  centerBox: {
    paddingVertical: 36,
    alignItems: "center",
    gap: 10,
  },
  centerCard: {
    alignItems: "center",
    paddingVertical: 28,
    gap: 8,
  },
  mutedText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  errorText: {
    fontSize: 13,
    color: COLORS.dangerText,
    textAlign: "center",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  retryBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
});
