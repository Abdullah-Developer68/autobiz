// Domain types for the Analytics and Presentation views.

export type AnalyticsRange = "24h" | "7d" | "30d";

export type AnalyticsKpiTone = "green" | "orange";

export type AnalyticsKpi = {
  id: string;
  label: string;
  value: string;
  delta: string;
  tone: AnalyticsKpiTone;
};

export type VisitorDayPoint = {
  id: string;
  dateLabel: string;
  axisLabel?: string;
  visitors: number;
  signups: number;
};

export type FunnelStep = {
  id: string;
  label: string;
  count: string;
  percentLabel: string;
  percent: number;
};

export type TopPageRow = {
  path: string;
  views: string;
  avgTime: string;
  bounce: string;
};

export type RuntimeErrorItem = {
  id: string;
  message: string;
  meta: string;
};

export type AnalyticsDataset = {
  range: AnalyticsRange;
  reportEyebrow: string;
  reportHeadline: string;
  kpis: ReadonlyArray<AnalyticsKpi>;
  chartMax: number;
  visitorsPerDay: ReadonlyArray<VisitorDayPoint>;
  funnelTitle: string;
  funnel: ReadonlyArray<FunnelStep>;
  topPages: ReadonlyArray<TopPageRow>;
  runtimeError: RuntimeErrorItem;
};
