import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth/auth-context";
import { Badge, Card } from "@/src/components/ui";
import { MOCK_PERSONAS } from "@/src/fixtures/demo-data";
import { COLORS, SPACING } from "@/src/theme/tokens";

export default function LoginScreen() {
  const { apiMode, signInWithMockPersona, signInWithGateway } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPersonaId, setSelectedPersonaId] = useState(
    MOCK_PERSONAS[0]?.id ?? "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleGatewayLogin() {
    setErrorMessage(null);
    if (apiMode !== "api") {
      setErrorMessage(
        "Gateway login requires EXPO_PUBLIC_API_MODE=api. Use the Development Mock Session below.",
      );
      return;
    }
    if (!email.trim() || !password) {
      setErrorMessage("Enter both your work email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await signInWithGateway(email.trim(), password);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Authentication failed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand */}
          <View style={styles.brandBox}>
            <View style={styles.logoBox}>
              <Ionicons name="globe-outline" size={26} color="#38BDF8" />
            </View>
            <Text style={styles.brandTitle}>TradeSphere</Text>
            <Text style={styles.brandSubtitle}>
              International B2B Trade Operating System
            </Text>
          </View>

          {/* Gateway sign-in */}
          <Card style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Sign in to workspace</Text>
              <Badge
                label={apiMode === "api" ? "API Mode" : "Mock Mode"}
                tone={apiMode === "api" ? "teal" : "neutral"}
              />
            </View>

            <Text style={styles.label}>Work email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="name@company.com"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />

            {errorMessage && (
              <Text style={styles.errorText}>{errorMessage}</Text>
            )}

            <Pressable
              style={[styles.secondaryBtn, submitting && styles.disabledBtn]}
              disabled={submitting}
              onPress={() => void handleGatewayLogin()}
            >
              <Text style={styles.btnText}>
                {submitting ? "Signing in..." : "Sign in via API Gateway"}
              </Text>
            </Pressable>
          </Card>

          {/* Development Mock Session */}
          {apiMode === "mock" && (
            <Card style={styles.mockCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Development mock session</Text>
                <Badge label="Dev Only" tone="warning" />
              </View>
              <Text style={styles.mockHelp}>
                Select a demonstration persona. Not for production
                authentication.
              </Text>

              {MOCK_PERSONAS.map((p) => {
                const selected = selectedPersonaId === p.id;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setSelectedPersonaId(p.id)}
                    style={[
                      styles.personaRow,
                      selected && styles.personaSelected,
                    ]}
                  >
                    <Ionicons
                      name={
                        selected ? "radio-button-on" : "radio-button-off"
                      }
                      size={18}
                      color={selected ? COLORS.blue : COLORS.textSecondary}
                    />
                    <View style={styles.flex}>
                      <Text style={styles.personaLabel}>{p.label}</Text>
                      <Text style={styles.personaDesc}>{p.description}</Text>
                    </View>
                  </Pressable>
                );
              })}

              <Pressable
                style={styles.primaryBtn}
                onPress={() => signInWithMockPersona(selectedPersonaId)}
              >
                <Text style={styles.btnText}>Continue with mock session</Text>
              </Pressable>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scroll: { padding: SPACING.lg, gap: SPACING.lg },
  brandBox: { alignItems: "center", paddingTop: SPACING.md },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  brandSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  section: { gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontSize: 16, fontWeight: "600", color: COLORS.textPrimary },
  label: { fontSize: 12, fontWeight: "500", color: "#334155", marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
  },
  errorText: { fontSize: 12, color: COLORS.dangerText },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.blue,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  disabledBtn: { opacity: 0.6 },
  btnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  mockCard: {
    gap: 10,
    backgroundColor: "#FFFDF5",
    borderColor: "#FDE68A",
  },
  mockHelp: { fontSize: 12, color: COLORS.textSecondary },
  personaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  personaSelected: { borderColor: COLORS.blue, backgroundColor: COLORS.infoBg },
  personaLabel: { fontSize: 13, fontWeight: "600", color: COLORS.textPrimary },
  personaDesc: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
});
