import type {
  NotificationItem,
  OverviewDashboardData,
} from "@/lib/types/platform";

/**
 * Centralized Phase 01 sample fixtures for the Overview dashboard.
 * Replaced via `src/lib/api/overview.ts` once Member 1/2/3 endpoints are integrated.
 */
export const OVERVIEW_FIXTURE: OverviewDashboardData = {
  periodLabel: "Last 30 days",
  provenance: "DEMO DATA",
  lastUpdatedIso: "2026-12-23T06:30:00Z",
  kpis: [
    {
      id: "active_orders",
      label: "Active orders",
      value: "284",
      deltaLabel: "+7.2% vs. prior 30 days",
      deltaDirection: "up",
      deltaTone: "positive",
      provenance: "DEMO DATA",
    },
    {
      id: "open_rfqs",
      label: "Open RFQs",
      value: "37",
      deltaLabel: "+12.1% vs. prior 30 days",
      deltaDirection: "up",
      deltaTone: "positive",
      provenance: "DEMO DATA",
    },
    {
      id: "trade_value",
      label: "Trade value",
      value: "US$ 12.48M",
      deltaLabel: "+9.6% vs. prior 30 days",
      deltaDirection: "up",
      deltaTone: "positive",
      provenance: "DEMO DATA",
    },
    {
      id: "shipment_exceptions",
      label: "Shipment exceptions",
      value: "6",
      deltaLabel: "-40.0% vs. prior 30 days",
      deltaDirection: "down",
      deltaTone: "warning",
      provenance: "DEMO DATA",
    },
  ],
  trendSeries: [
    { dateLabel: "Nov 24", currentPeriodUsd: 320000, priorPeriodUsd: 210000 },
    { dateLabel: "Nov 27", currentPeriodUsd: 385000, priorPeriodUsd: 255000 },
    { dateLabel: "Nov 30", currentPeriodUsd: 430000, priorPeriodUsd: 300000 },
    { dateLabel: "Dec 03", currentPeriodUsd: 410000, priorPeriodUsd: 285000 },
    { dateLabel: "Dec 06", currentPeriodUsd: 495000, priorPeriodUsd: 345000 },
    { dateLabel: "Dec 09", currentPeriodUsd: 540000, priorPeriodUsd: 390000 },
    { dateLabel: "Dec 12", currentPeriodUsd: 590000, priorPeriodUsd: 440000 },
    { dateLabel: "Dec 15", currentPeriodUsd: 625000, priorPeriodUsd: 475000 },
    { dateLabel: "Dec 18", currentPeriodUsd: 710000, priorPeriodUsd: 520000 },
    { dateLabel: "Dec 20", currentPeriodUsd: 795000, priorPeriodUsd: 595000 },
    { dateLabel: "Dec 23", currentPeriodUsd: 910000, priorPeriodUsd: 685000 },
  ],
  priorityQueue: [
    {
      id: "pq-1",
      title: "Review shipment exception",
      reference: "PO-104827",
      context: "Port delay (ETA +3 days)",
      actionLabel: "Resolve",
      category: "exception",
      availableInPhase: false,
    },
    {
      id: "pq-2",
      title: "Respond to RFQ",
      reference: "RFQ-77931",
      context: "Cotton T-shirts (HS 6109) • Due in 6 hours",
      actionLabel: "Quote",
      category: "rfq",
      availableInPhase: false,
    },
    {
      id: "pq-3",
      title: "Complete export documentation",
      reference: "SO-900214",
      context: "Commercial invoice & packing list",
      actionLabel: "Complete",
      category: "documentation",
      availableInPhase: false,
    },
    {
      id: "pq-4",
      title: "Validate trade compliance",
      reference: "SO-900221",
      context: "Sanctions & export controls check",
      actionLabel: "Validate",
      category: "compliance",
      availableInPhase: false,
    },
    {
      id: "pq-5",
      title: "Confirm shipment booking",
      reference: "SO-900207",
      context: "Mumbai → Hamburg • Ready to book",
      actionLabel: "Book",
      category: "logistics",
      availableInPhase: false,
    },
  ],
  recentOrders: [
    {
      orderId: "SO-900221",
      partner: "Gulf Industrial Supplies FZCO",
      amountFormatted: "US$ 482,500",
      stage: "In production",
    },
    {
      orderId: "SO-900220",
      partner: "Al Noor Trading LLC",
      amountFormatted: "US$ 318,750",
      stage: "Booked",
    },
    {
      orderId: "SO-900219",
      partner: "Mediterranean Metals S.p.A.",
      amountFormatted: "US$ 1,125,000",
      stage: "In transit",
    },
    {
      orderId: "SO-900218",
      partner: "East Africa Projects Ltd.",
      amountFormatted: "US$ 276,400",
      stage: "Customs clearance",
    },
    {
      orderId: "SO-900217",
      partner: "Atlas Equipment SARL",
      amountFormatted: "US$ 96,300",
      stage: "Delivered",
    },
  ],
  aiInsight: {
    title: "Rising demand for cotton apparel in EU corridors",
    summary:
      "Sample corridor signal: RFQ volume for HS 6109 shipments from India to Germany is up 18% over the prior 30-day window. Live agentic analysis will connect in the AI Workspace phase.",
    actionLabel: "AI Workspace coming soon",
    provenance: "DEMO DATA",
    availableInPhase: false,
  },
};

export const NOTIFICATIONS_FIXTURE: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Demo Workspace Active",
    detail: "Overview dashboard is running on centralized demo fixtures.",
    timestamp: "Just now",
    unread: true,
    category: "system",
  },
  {
    id: "notif-2",
    title: "Shipment delay flagged (Sample)",
    detail: "PO-104827 transshipment ETA shifted +3 days.",
    timestamp: "2h ago",
    unread: true,
    category: "order",
  },
  {
    id: "notif-3",
    title: "RFQ response window closing (Sample)",
    detail: "RFQ-77931 closes in 6 hours.",
    timestamp: "5h ago",
    unread: false,
    category: "rfq",
  },
];
