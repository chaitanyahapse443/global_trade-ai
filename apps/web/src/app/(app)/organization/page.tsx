"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileCheck2,
  Pencil,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import {
  fetchOrganizationProfile,
  updateOrganizationProfile,
} from "@/lib/api/organization";
import { useAuth } from "@/lib/auth/auth-context";
import type {
  BusinessType,
  OrganizationProfile,
  OrganizationUpdateInput,
} from "@/lib/types/platform";

const BUSINESS_TYPES: BusinessType[] = [
  "Importer",
  "Exporter",
  "Manufacturer",
  "Trading Company",
  "Service Provider",
];

export default function OrganizationPage() {
  const { session, apiMode, signOut } = useAuth();
  const orgId = session?.activeOrganization.id ?? "";

  const [profile, setProfile] = useState<OrganizationProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<OrganizationUpdateInput>({
    legalName: "",
    countryCode: "",
    countryName: "",
    businessType: "Importer",
    contactEmail: "",
    contactPhone: "",
    website: "",
    address: "",
  });

  useEffect(() => {
    if (!session || !orgId) return;
    const controller = new AbortController();

    fetchOrganizationProfile({
      organizationId: orgId,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setProfile(result);
        setForm({
          legalName: result.legalName,
          countryCode: result.countryCode,
          countryName: result.countryName,
          businessType: result.businessType,
          contactEmail: result.contactEmail,
          contactPhone: result.contactPhone,
          website: result.website,
          address: result.address,
        });
        setErrorMessage(null);
        setIsEditing(false);
        setSaveSuccess(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("expired");
          return;
        }
        setErrorMessage(
          err instanceof ApiClientError
            ? `${err.message} (${err.code})`
            : err instanceof Error
              ? err.message
              : "Unable to load organization profile.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, orgId, signOut]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !profile) return;

    setFormError(null);
    setSaveSuccess(null);

    if (!form.legalName.trim()) {
      setFormError("Legal business name is required.");
      return;
    }
    if (!form.countryName.trim() || form.countryCode.trim().length !== 2) {
      setFormError("Provide a country name and 2-letter ISO country code.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      setFormError("Enter a valid business contact email address.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateOrganizationProfile({
        organizationId: profile.id,
        input: {
          ...form,
          legalName: form.legalName.trim(),
          countryCode: form.countryCode.trim().toUpperCase(),
          countryName: form.countryName.trim(),
          contactEmail: form.contactEmail.trim(),
          contactPhone: form.contactPhone.trim(),
          website: form.website.trim(),
          address: form.address.trim(),
        },
        token: session.accessToken,
      });
      setProfile(updated);
      setIsEditing(false);
      setSaveSuccess(
        apiMode === "mock"
          ? "Profile updated in local mock session store."
          : "Organization profile saved.",
      );
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        signOut("expired");
        return;
      }
      setFormError(
        err instanceof ApiClientError
          ? `${err.message} (${err.code})`
          : err instanceof Error
            ? err.message
            : "Unable to save organization profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (errorMessage || !profile) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Unable to load organization profile
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {errorMessage ?? "No profile available."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const verificationLabel = session?.isMockSession
    ? profile.verificationStatus === "verified"
      ? "Demo verified (Simulated)"
      : "Demo pending review"
    : profile.verificationStatus === "verified"
      ? "Verified"
      : "Pending review";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Organization profile
            </h1>
            <Badge variant="neutral">{profile.provenance}</Badge>
            <Badge
              variant={
                profile.verificationStatus === "verified" ? "teal" : "warning"
              }
            >
              {verificationLabel}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Business identity, contact details, and verification readiness for{" "}
            {profile.name}.
          </p>
        </div>

        {!isEditing && (
          <Button
            variant="outline"
            onClick={() => {
              setIsEditing(true);
              setSaveSuccess(null);
              setFormError(null);
            }}
          >
            <Pencil className="h-4 w-4" />
            Edit profile
          </Button>
        )}
      </div>

      {saveSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Core profile or edit form */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#142942]" />
                <h2 className="text-base font-semibold text-slate-900">
                  {isEditing ? "Edit business details" : "Business details"}
                </h2>
              </div>
              <Badge variant="info">{profile.role}</Badge>
            </CardHeader>

            <CardContent className="pt-5">
              {isEditing ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="org-legal-name"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Legal business name *
                      </label>
                      <input
                        id="org-legal-name"
                        type="text"
                        required
                        value={form.legalName}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, legalName: e.target.value }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-country-name"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Country *
                      </label>
                      <input
                        id="org-country-name"
                        type="text"
                        required
                        value={form.countryName}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            countryName: e.target.value,
                          }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-country-code"
                        className="block text-xs font-medium text-slate-700"
                      >
                        ISO Country Code (2-letter) *
                      </label>
                      <input
                        id="org-country-code"
                        type="text"
                        maxLength={2}
                        required
                        value={form.countryCode}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            countryCode: e.target.value.toUpperCase(),
                          }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm uppercase text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-business-type"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Business type *
                      </label>
                      <select
                        id="org-business-type"
                        value={form.businessType}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            businessType: e.target.value as BusinessType,
                          }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      >
                        {BUSINESS_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="org-email"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Contact email *
                      </label>
                      <input
                        id="org-email"
                        type="email"
                        required
                        value={form.contactEmail}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            contactEmail: e.target.value,
                          }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-phone"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Contact phone
                      </label>
                      <input
                        id="org-phone"
                        type="text"
                        value={form.contactPhone}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            contactPhone: e.target.value,
                          }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-website"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Website
                      </label>
                      <input
                        id="org-website"
                        type="url"
                        value={form.website}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, website: e.target.value }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="org-address"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Registered address
                      </label>
                      <textarea
                        id="org-address"
                        rows={2}
                        value={form.address}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, address: e.target.value }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                      />
                    </div>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsEditing(false);
                        setFormError(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={saving}>
                      {saving ? "Saving..." : "Save changes"}
                    </Button>
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-[#64748B]">
                      Legal business name
                    </dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {profile.legalName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#64748B]">
                      Country
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.countryName} ({profile.countryCode})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#64748B]">
                      Business type
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.businessType}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#64748B]">
                      Contact email
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.contactEmail}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#64748B]">
                      Contact phone
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.contactPhone || "Not provided"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-[#64748B]">
                      Website
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.website || "Not provided"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-[#64748B]">
                      Registered address
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.address || "Not provided"}
                    </dd>
                  </div>
                </dl>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Registration identifiers + Verification documents */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Registration identifiers
              </h2>
              <Badge variant="neutral">Read-only</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              {profile.registrationIdentifiers.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No registration identifiers recorded.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {profile.registrationIdentifiers.map((item) => (
                    <li
                      key={item.scheme}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <span className="text-xs font-medium text-[#64748B]">
                        {item.scheme}
                      </span>
                      <span className="font-mono text-xs text-slate-900">
                        {item.value}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#087F83]" />
                <h2 className="text-base font-semibold text-slate-900">
                  Verification documents
                </h2>
              </div>
              <Badge variant="warning">Verification service</Badge>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {profile.verificationDocuments.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No verification documents required for this sandbox role.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {profile.verificationDocuments.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {doc.category}
                          {doc.updatedAt ? ` • ${doc.updatedAt}` : ""}
                        </p>
                      </div>
                      <Badge
                        variant={
                          doc.status === "submitted_demo" ? "teal" : "warning"
                        }
                      >
                        {doc.status === "submitted_demo"
                          ? "Demo submitted"
                          : "Required"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-[#64748B]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>
                  Document uploads and KYB verification checks are enforced by
                  the platform backend.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
