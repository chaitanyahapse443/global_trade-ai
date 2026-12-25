import type { OrganizationProfile } from "@/lib/types/platform";

/**
 * Centralized Phase 02 sample organization profiles.
 * Registration identifiers are explicitly synthetic placeholders.
 */
export const ORGANIZATION_PROFILES_FIXTURE: Record<string, OrganizationProfile> =
  {
    "mock-org-nbk-trading": {
      id: "mock-org-nbk-trading",
      name: "NBK Trading Co. Ltd.",
      legalName: "NBK Trading Company Limited (Demo)",
      role: "buyer",
      verificationStatus: "verified",
      countryCode: "AE",
      countryName: "United Arab Emirates",
      businessType: "Importer",
      contactEmail: "procurement@nbktrading.example",
      contactPhone: "+971 4 000 0100",
      website: "https://nbktrading.example",
      address: "Jebel Ali Free Zone, Plot S-104 (Sample), Dubai, UAE",
      registrationIdentifiers: [
        {
          scheme: "Trade License (Demo)",
          value: "DEMO-JAFZA-00482",
          isDemoPlaceholder: true,
        },
        {
          scheme: "LEI Reference",
          value: "Not linked",
          isDemoPlaceholder: true,
        },
      ],
      verificationDocuments: [
        {
          id: "doc-nbk-1",
          name: "Certificate of Incorporation (Sample)",
          category: "Business / KYB",
          status: "submitted_demo",
          updatedAt: "2026-12-20",
        },
        {
          id: "doc-nbk-2",
          name: "Authorized Signatory Mandate (Sample)",
          category: "Signatory",
          status: "submitted_demo",
          updatedAt: "2026-12-20",
        },
      ],
      provenance: "DEMO DATA",
    },
    "mock-org-nbk-eu": {
      id: "mock-org-nbk-eu",
      name: "NBK Europe GmbH",
      legalName: "NBK Europe Import GmbH (Demo)",
      role: "buyer",
      verificationStatus: "pending_review",
      countryCode: "DE",
      countryName: "Germany",
      businessType: "Importer",
      contactEmail: "eu-desk@nbktrading.example",
      contactPhone: "+49 40 0000 0200",
      website: "https://nbkeurope.example",
      address: "Am Sandtorkai 44 (Sample), 20457 Hamburg, Germany",
      registrationIdentifiers: [
        {
          scheme: "EORI (Demo)",
          value: "DEMO-DE-991024",
          isDemoPlaceholder: true,
        },
      ],
      verificationDocuments: [
        {
          id: "doc-eu-1",
          name: "Commercial Register Extract (Sample)",
          category: "Business / KYB",
          status: "submitted_demo",
          updatedAt: "2026-12-22",
        },
        {
          id: "doc-eu-2",
          name: "VAT / EORI Confirmation",
          category: "Tax & Customs",
          status: "required",
        },
      ],
      provenance: "DEMO DATA",
    },
    "mock-org-deccan-textiles": {
      id: "mock-org-deccan-textiles",
      name: "Deccan Textiles Pvt. Ltd.",
      legalName: "Deccan Textiles Private Limited (Demo)",
      role: "supplier",
      verificationStatus: "verified",
      countryCode: "IN",
      countryName: "India",
      businessType: "Manufacturer",
      contactEmail: "exports@deccantextiles.example",
      contactPhone: "+91 421 000 0300",
      website: "https://deccantextiles.example",
      address: "Avinashi Road Industrial Estate (Sample), Tiruppur, Tamil Nadu, India",
      registrationIdentifiers: [
        {
          scheme: "IEC (Demo)",
          value: "DEMO-IEC-330019",
          isDemoPlaceholder: true,
        },
        {
          scheme: "GSTIN (Demo)",
          value: "DEMO-33AAACD0000A1Z5",
          isDemoPlaceholder: true,
        },
      ],
      verificationDocuments: [
        {
          id: "doc-dec-1",
          name: "Importer-Exporter Code (Sample)",
          category: "Export Licensing",
          status: "submitted_demo",
          updatedAt: "2026-12-19",
        },
        {
          id: "doc-dec-2",
          name: "OEKO-TEX / Mill Quality Certificate (Sample)",
          category: "Product Compliance",
          status: "submitted_demo",
          updatedAt: "2026-12-19",
        },
      ],
      provenance: "DEMO DATA",
    },
    "mock-org-nbk-ops": {
      id: "mock-org-nbk-ops",
      name: "NBK Platform Operations",
      legalName: "TradeSphere Operations Sandbox (Demo)",
      role: "admin",
      verificationStatus: "verified",
      countryCode: "IN",
      countryName: "India",
      businessType: "Service Provider",
      contactEmail: "ops@tradesphere.example",
      contactPhone: "+91 80 0000 0400",
      website: "https://tradesphere.example",
      address: "Bengaluru Platform Hub (Sample), Karnataka, India",
      registrationIdentifiers: [
        {
          scheme: "Internal Tenant ID",
          value: "PLATFORM-ADMIN-DEMO",
          isDemoPlaceholder: true,
        },
      ],
      verificationDocuments: [],
      provenance: "DEMO DATA",
    },
  };
