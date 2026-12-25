"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Building2,
  ChevronDown,
  FlaskConical,
  Globe2,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import {
  PRIMARY_NAV_GROUPS,
  SECONDARY_NAV_ITEMS,
  type NavItem,
} from "@/components/layout/nav-config";
import { Badge } from "@/components/ui/badge";
import { fetchNotifications } from "@/lib/api/overview";
import { useAuth } from "@/lib/auth/auth-context";
import type { NotificationItem, UserRole } from "@/lib/types/platform";

const ROLE_LABELS: Record<UserRole, string> = {
  buyer: "Buyer",
  supplier: "Supplier",
  admin: "Admin",
};

function SidebarNavItem({
  item,
  collapsed,
  isActive,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  isActive: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  if (!item.available) {
    return (
      <div
        aria-disabled="true"
        title={
          collapsed
            ? `${item.label} (Available in a later phase)`
            : "Available in a later phase"
        }
        className={`flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-400/75 select-none cursor-not-allowed ${
          collapsed ? "justify-center px-2" : ""
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="h-4 w-4 shrink-0 text-slate-400/70" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </span>
        {!collapsed && (
          <Lock
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-slate-400/60"
          />
        )}
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
        collapsed ? "justify-center px-2" : ""
      } ${
        isActive
          ? "bg-[#2563EB] text-white shadow-xs"
          : "text-slate-200 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, apiMode, switchOrganization, signOut } = useAuth();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    fetchNotifications({
      token: session.accessToken,
      signal: controller.signal,
    })
      .then(setNotifications)
      .catch(() => {
        // Non-blocking in Phase 01 shell.
      });
    return () => controller.abort();
  }, [session]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOrgMenuOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setOrgMenuOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (!session) {
    return null;
  }

  const activeOrg = session.activeOrganization;
  const visibleSecondaryItems = SECONDARY_NAV_ITEMS.filter(
    (item) => !item.allowedRoles || item.allowedRoles.includes(activeOrg.role),
  );
  const unreadCount = notifications.filter((n) => n.unread).length;

  function handleSignOut() {
    signOut();
    router.replace("/login");
  }

  const sidebarContent = (collapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col bg-[#142942] text-white">
      {/* Brand header */}
      <div
        className={`flex h-16 items-center border-b border-white/10 px-4 ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        <Link
          href="/"
          onClick={() => isMobile && setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 rounded-md"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/20 text-[#38BDF8] ring-1 ring-white/15">
            <Globe2 className="h-4 w-4" />
          </span>
          {!collapsed && (
            <span className="truncate text-sm font-semibold tracking-tight text-white">
              TradeSphere
            </span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed on desktop */}
      {!isMobile && collapsed && (
        <div className="flex justify-center border-b border-white/10 py-2">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary & secondary navigation */}
      <nav
        aria-label="Primary workspace navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {PRIMARY_NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <SidebarNavItem
                  key={item.id}
                  item={item}
                  collapsed={collapsed}
                  isActive={
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href)
                  }
                  onNavigate={() => isMobile && setMobileMenuOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}

        {visibleSecondaryItems.length > 0 && (
          <div className="border-t border-white/10 pt-4">
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                System
              </p>
            )}
            <div className="space-y-0.5">
              {visibleSecondaryItems.map((item) => (
                <SidebarNavItem
                  key={item.id}
                  item={item}
                  collapsed={collapsed}
                  isActive={pathname.startsWith(item.href)}
                  onNavigate={() => isMobile && setMobileMenuOpen(false)}
                />
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Sidebar footer mode indicator */}
      <div className="border-t border-white/10 p-3">
        <div
          className={`flex items-center gap-2.5 rounded-lg bg-white/5 px-3 py-2.5 ${
            collapsed ? "justify-center px-2" : ""
          }`}
        >
          <FlaskConical className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-xs font-medium text-white">
                {apiMode === "mock" ? "Mock / Demo mode" : "Gateway connected"}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {apiMode === "mock"
                  ? "Demo fixtures • Non-live"
                  : "Authorized API gateway"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 border-r border-slate-200 ${
          sidebarCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">
          {sidebarContent(sidebarCollapsed)}
        </div>
      </aside>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent(false, true)}
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top header */}
        <header
          ref={headerRef}
          className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6"
        >
          {/* Left: mobile menu trigger + organization context */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#2563EB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => {
                  setOrgMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-expanded={orgMenuOpen}
                aria-haspopup="listbox"
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <Building2 className="h-4 w-4 shrink-0 text-[#142942]" />
                <span className="hidden sm:inline text-xs text-[#64748B]">
                  Organization
                </span>
                <span className="max-w-[140px] sm:max-w-[220px] truncate font-medium text-slate-900">
                  {activeOrg.name}
                </span>
                <Badge
                  variant={
                    activeOrg.verificationStatus === "verified"
                      ? "teal"
                      : "warning"
                  }
                  className="hidden md:inline-flex"
                >
                  {session.isMockSession
                    ? activeOrg.verificationStatus === "verified"
                      ? "Demo verified"
                      : "Demo pending"
                    : activeOrg.verificationStatus === "verified"
                      ? "Verified"
                      : "Pending"}
                </Badge>
                {session.organizations.length > 1 && (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                )}
              </button>

              {orgMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Organizations"
                  className="absolute left-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                    Organization context
                  </p>
                  {session.organizations.map((org) => {
                    const selected = org.id === activeOrg.id;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          switchOrganization(org.id);
                          setOrgMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                          selected
                            ? "bg-blue-50 text-[#2563EB] font-medium"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate">{org.name}</span>
                          <span className="block text-xs text-[#64748B]">
                            {ROLE_LABELS[org.role]} • {org.countryCode}
                          </span>
                        </span>
                        <Badge
                          variant={
                            org.verificationStatus === "verified"
                              ? "teal"
                              : "warning"
                          }
                        >
                          {session.isMockSession
                            ? org.verificationStatus === "verified"
                              ? "Demo verified"
                              : "Demo pending"
                            : org.verificationStatus === "verified"
                              ? "Verified"
                              : "Pending"}
                        </Badge>
                      </button>
                    );
                  })}
                  <div className="mt-1 border-t border-slate-100 pt-1">
                    <Link
                      href="/organization"
                      onClick={() => setOrgMenuOpen(false)}
                      className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#2563EB] hover:bg-blue-50"
                    >
                      Manage organization profile →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: notifications + user account */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setOrgMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#2563EB]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">
                      Notifications
                    </span>
                    <Badge variant="neutral">
                      {apiMode === "mock" ? "Sample" : "Live"}
                    </Badge>
                  </div>
                  <div className="mt-1 max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="px-2.5 py-4 text-center text-xs text-[#64748B]">
                        No notifications.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <div key={item.id} className="px-2.5 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-900">
                              {item.title}
                            </p>
                            <span className="text-[11px] text-[#64748B] shrink-0">
                              {item.timestamp}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            {item.detail}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User account menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((prev) => !prev);
                  setOrgMenuOpen(false);
                  setNotifOpen(false);
                }}
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#087F83] text-xs font-semibold text-white">
                  {session.user.initials}
                </span>
                <span className="hidden sm:block text-left leading-tight">
                  <span className="block text-xs font-medium text-slate-900">
                    {session.user.name}
                  </span>
                  <span className="block text-[11px] text-[#64748B]">
                    {ROLE_LABELS[activeOrg.role]}
                  </span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-2.5 py-2">
                    <p className="text-xs font-semibold text-slate-900">
                      {session.user.name}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {session.user.email}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge variant="info">{ROLE_LABELS[activeOrg.role]}</Badge>
                      {session.isMockSession && (
                        <Badge variant="warning">Mock session</Badge>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Compact data-mode banner */}
        {(apiMode === "mock" || session.isMockSession) && (
          <div className="border-b border-amber-200/80 bg-amber-50/70 px-4 py-1.5 sm:px-6">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 text-xs text-amber-900">
              <p className="flex items-center gap-2 truncate">
                <FlaskConical className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span className="truncate">
                  <strong className="font-semibold">Demo mode:</strong>{" "}
                  Simulated companies, verification statuses, and trade records
                  for local evaluation.
                </span>
              </p>
              <Badge variant="warning" className="shrink-0">
                Demo Data
              </Badge>
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
