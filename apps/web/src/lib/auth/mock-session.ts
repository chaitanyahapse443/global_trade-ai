import type { UserSession } from "@/lib/types/platform";

export interface MockPersonaOption {
  id: string;
  label: string;
  description: string;
  session: UserSession;
}

/**
 * Isolated development-only mock personas.
 * Never used when NEXT_PUBLIC_API_MODE=api; does not represent real authentication.
 */
export const MOCK_PERSONAS: MockPersonaOption[] = [
  {
    id: "buyer-aisha",
    label: "Aisha Salim — Importer / Buyer",
    description: "NBK Trading Co. Ltd. (Verified buyer & multi-org member)",
    session: {
      user: {
        id: "mock-user-buyer-01",
        name: "Aisha Salim",
        email: "aisha.salim@nbktrading.example",
        initials: "AS",
      },
      activeOrganization: {
        id: "mock-org-nbk-trading",
        name: "NBK Trading Co. Ltd.",
        role: "buyer",
        verificationStatus: "verified",
        countryCode: "AE",
      },
      organizations: [
        {
          id: "mock-org-nbk-trading",
          name: "NBK Trading Co. Ltd.",
          role: "buyer",
          verificationStatus: "verified",
          countryCode: "AE",
        },
        {
          id: "mock-org-nbk-eu",
          name: "NBK Europe GmbH",
          role: "buyer",
          verificationStatus: "pending_review",
          countryCode: "DE",
        },
      ],
      isMockSession: true,
    },
  },
  {
    id: "supplier-rajesh",
    label: "Rajesh Nair — Exporter / Supplier",
    description: "Deccan Textiles Pvt. Ltd. (Verified India exporter)",
    session: {
      user: {
        id: "mock-user-supplier-01",
        name: "Rajesh Nair",
        email: "rajesh.nair@deccantextiles.example",
        initials: "RN",
      },
      activeOrganization: {
        id: "mock-org-deccan-textiles",
        name: "Deccan Textiles Pvt. Ltd.",
        role: "supplier",
        verificationStatus: "verified",
        countryCode: "IN",
      },
      organizations: [
        {
          id: "mock-org-deccan-textiles",
          name: "Deccan Textiles Pvt. Ltd.",
          role: "supplier",
          verificationStatus: "verified",
          countryCode: "IN",
        },
      ],
      isMockSession: true,
    },
  },
  {
    id: "admin-vikram",
    label: "Vikram Mehta — Platform Admin",
    description: "NBK Platform Operations (Admin & verification reviewer)",
    session: {
      user: {
        id: "mock-user-admin-01",
        name: "Vikram Mehta",
        email: "vikram.mehta@nbkglobaltrade.example",
        initials: "VM",
      },
      activeOrganization: {
        id: "mock-org-nbk-ops",
        name: "NBK Platform Operations",
        role: "admin",
        verificationStatus: "verified",
        countryCode: "IN",
      },
      organizations: [
        {
          id: "mock-org-nbk-ops",
          name: "NBK Platform Operations",
          role: "admin",
          verificationStatus: "verified",
          countryCode: "IN",
        },
      ],
      isMockSession: true,
    },
  },
];

export function getMockPersonaById(personaId: string): MockPersonaOption | undefined {
  return MOCK_PERSONAS.find((persona) => persona.id === personaId);
}
