"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FlaskConical, Globe2, Lock, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { MOCK_PERSONAS } from "@/lib/auth/mock-session";

export default function LoginPage() {
  const router = useRouter();
  const {
    session,
    isLoading,
    apiMode,
    signInWithMockPersona,
    signInWithGateway,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPersonaId, setSelectedPersonaId] = useState(
    MOCK_PERSONAS[0]?.id ?? "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const reason = new URLSearchParams(window.location.search).get("reason");
    return reason === "session_expired"
      ? "Your session expired or was unauthorized. Please sign in again."
      : null;
  });

  useEffect(() => {
    if (!isLoading && session) {
      router.replace("/");
    }
  }, [isLoading, session, router]);

  async function handleGatewaySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (apiMode !== "api") {
      setErrorMessage(
        "Credential sign-in requires the live API gateway (NEXT_PUBLIC_API_MODE=api). Use the Development Mock Session below for local preview.",
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMessage("Enter both your work email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await signInWithGateway({ email: email.trim(), password });
      router.replace("/");
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? `${err.message} (${err.code})`
          : err instanceof Error
            ? err.message
            : "Authentication failed.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleMockSignIn() {
    setErrorMessage(null);
    signInWithMockPersona(selectedPersonaId);
    router.replace("/");
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F8FAFC] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-5">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142942] text-[#38BDF8] shadow-xs">
            <Globe2 className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
            TradeSphere
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            International B2B Trade Operating System
          </p>
        </div>

        {/* Gateway login card */}
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#142942]" />
              <h2 className="text-base font-semibold text-slate-900">
                Sign in to workspace
              </h2>
            </div>
            <Badge variant={apiMode === "api" ? "teal" : "neutral"}>
              {apiMode === "api" ? "API Gateway" : "Mock Mode"}
            </Badge>
          </CardHeader>

          <CardContent className="pt-5">
            <form onSubmit={handleGatewaySubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Work email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-2 focus:outline-offset-0 focus:outline-[#2563EB]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-2 focus:outline-offset-0 focus:outline-[#2563EB]/25"
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  {errorMessage}
                </div>
              )}

              <Button
                type="submit"
                variant="secondary"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? "Signing in..." : "Sign in via API Gateway"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Isolated Development-Only Mock Session */}
        {apiMode === "mock" && (
          <Card className="border-amber-200/90 bg-amber-50/40">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-amber-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Development-only mock session
                </h2>
              </div>
              <Badge variant="warning">Dev Only</Badge>
            </CardHeader>

            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-slate-600">
                The live authentication gateway is not active in this
                environment. Select a sample persona to preview role and
                organization context. Not for production authentication.
              </p>

              <fieldset className="space-y-2">
                <legend className="sr-only">Select development persona</legend>
                {MOCK_PERSONAS.map((persona) => {
                  const checked = selectedPersonaId === persona.id;
                  return (
                    <label
                      key={persona.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
                        checked
                          ? "border-[#2563EB] bg-white shadow-2xs"
                          : "border-slate-200 bg-white/70 hover:bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="mock-persona"
                        value={persona.id}
                        checked={checked}
                        onChange={() => setSelectedPersonaId(persona.id)}
                        className="mt-0.5 accent-[#2563EB]"
                      />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-900">
                          {persona.label}
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          {persona.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              <Button
                type="button"
                variant="primary"
                onClick={handleMockSignIn}
                className="w-full"
              >
                <UserCheck className="h-4 w-4" />
                Continue with mock session
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
