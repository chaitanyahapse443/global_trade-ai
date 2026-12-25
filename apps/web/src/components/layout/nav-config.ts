import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bot,
  Building2,
  Compass,
  FileText,
  Landmark,
  LayoutDashboard,
  Package,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Ship,
} from "lucide-react";
import type { UserRole } from "@/lib/types/platform";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  available: boolean;
  allowedRoles?: UserRole[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/**
 * Reserved workspace navigation aligned with the TradeSphere handbook.
 * Phase 02 enables Overview, Discover (Product Catalog), and Organization Profile.
 */
export const PRIMARY_NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        id: "overview-home",
        label: "Overview",
        href: "/",
        icon: LayoutDashboard,
        available: true,
      },
    ],
  },
  {
    id: "trade-workspaces",
    label: "Workspaces",
    items: [
      {
        id: "discover",
        label: "Discover",
        href: "/discover",
        icon: Compass,
        available: true,
      },
      {
        id: "market-intelligence",
        label: "Market Intelligence",
        href: "/market-intelligence",
        icon: BarChart3,
        available: true,
      },
      {
        id: "rfqs-quotes",
        label: "RFQs & Quotes",
        href: "/rfqs",
        icon: FileText,
        available: true,
      },
      {
        id: "orders",
        label: "Orders",
        href: "/orders",
        icon: Package,
        available: true,
      },
      {
        id: "compliance",
        label: "Compliance",
        href: "/compliance",
        icon: ShieldCheck,
        available: true,
      },
      {
        id: "logistics",
        label: "Logistics",
        href: "/logistics",
        icon: Ship,
        available: true,
      },
      {
        id: "finance",
        label: "Finance",
        href: "/finance",
        icon: Landmark,
        available: true,
      },
      {
        id: "ai-workspace",
        label: "AI Workspace",
        href: "/ai-workspace",
        icon: Bot,
        available: true,
      },
    ],
  },
];

export const SECONDARY_NAV_ITEMS: NavItem[] = [
  {
    id: "organization",
    label: "Organization",
    href: "/organization",
    icon: Building2,
    available: true,
  },
  {
    id: "administration",
    label: "Administration",
    href: "/administration",
    icon: ShieldAlert,
    available: true,
    allowedRoles: ["admin"],
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    icon: Settings,
    available: false,
  },
];
