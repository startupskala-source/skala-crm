"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import {
  DollarSign,
  Users,
  TrendingUp,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  RotateCcw,
  Calendar,
  BarChart3,
  RefreshCw,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatCurrency, getInitials } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────

interface DashboardTotals {
  contacts: number;
  leads: number;
  deals: number;
  revenue: number;
  conversionRate: number;
}

interface PipelineStageItem {
  id: string;
  name: string;
  color: string;
  order: number;
  pipeline: { id: string; name: string };
  _count: { leads: number; deals: number };
}

interface RevenueMonth {
  month: string;
  revenue: number;
}

interface TopDealItem {
  id: string;
  title: string;
  value: number;
  status: string;
  probability: number;
  expectedCloseDate: string | null;
  closedDate: string | null;
  contact: { id: string; name: string } | null;
  company: { id: string; name: string } | null;
  stage: { id: string; name: string; color: string };
  user: { id: string; name: string; avatar: string | null };
}

interface DashboardResponse {
  totals: DashboardTotals;
  leadsByStage: PipelineStageItem[];
  revenueByMonth: RevenueMonth[];
  recentActivities: unknown[];
  upcomingTasks: unknown[];
  topDeals: TopDealItem[];
}

interface LeadRecord {
  id: string;
  title: string;
  source: string | null;
  createdAt: string;
}

interface ActivityRecord {
  id: string;
  type: string;
  title: string;
  date: string;
  user: { id: string; name: string; avatar: string | null };
}

interface DealRecord {
  id: string;
  title: string;
  value: number;
  status: string;
  closedDate: string | null;
  contact: { id: string; name: string } | null;
  company: { id: string; name: string } | null;
}

interface SourceCount {
  name: string;
  value: number;
  color: string;
}

interface ActivityMonth {
  month: string;
  ligacoes: number;
  emails: number;
  reunioes: number;
  tarefas: number;
}

interface BestClient {
  name: string;
  contactName: string;
  companyName: string;
  deals: number;
  revenue: number;
}

type Period = "MES" | "TRIMESTRE" | "SEMESTRE" | "ANO";

// ─── Constants ────────────────────────────────────────────────────────

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "MES", label: "Mês" },
  { value: "TRIMESTRE", label: "Trimestre" },
  { value: "SEMESTRE", label: "Semestre" },
  { value: "ANO", label: "Ano" },
];

const LEAD_SOURCE_LABELS: Record<string, string> = {
  WEBSITE: "Website",
  REFERRAL: "Indicação",
  SOCIAL_MEDIA: "Redes Sociais",
  EMAIL_CAMPAIGN: "Campanha de Email",
  COLD_CALL: "Ligação Fria",
  ADVERTISEMENT: "Anúncio",
  PARTNER: "Parceiro",
  EVENT: "Evento",
  ORGANIC: "Orgânico",
  OTHER: "Outro",
};

const SOURCE_COLORS: Record<string, string> = {
  WEBSITE: "#3B82F6",
  REFERRAL: "#10B981",
  SOCIAL_MEDIA: "#8B5CF6",
  EMAIL_CAMPAIGN: "#F59E0B",
  COLD_CALL: "#EF4444",
  ADVERTISEMENT: "#EC4899",
  PARTNER: "#06B6D4",
  EVENT: "#84CC16",
  ORGANIC: "#F97316",
  OTHER: "#6B7280",
};

const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  CALL: "Ligações",
  EMAIL: "E-mails",
  MEETING: "Reuniões",
  TASK: "Tarefas",
  NOTE: "Notas",
  DEAL_CREATED: "Negócios Criados",
  DEAL_WON: "Negócios Ganhos",
  DEAL_LOST: "Negócios Perdidos",
  STAGE_CHANGED: "Mudanças de Estágio",
  CONTACT_CREATED: "Contatos Criados",
  LEAD_CREATED: "Leads Criados",
};

const STAGE_DEFAULT_COLORS = [
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#10B981",
  "#EF4444",
  "#EC4899",
  "#06B6D4",
  "#84CC16",
  "#F97316",
  "#6366F1",
];

const MONTH_NAMES = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

// ─── Mock fallback data ───────────────────────────────────────────────

const MOCK_LEADS_BY_SOURCE: SourceCount[] = [
  { name: "Website", value: 85, color: "#3B82F6" },
  { name: "Indicação", value: 64, color: "#10B981" },
  { name: "Redes Sociais", value: 48, color: "#8B5CF6" },
  { name: "Campanha de Email", value: 35, color: "#F59E0B" },
  { name: "Ligação Fria", value: 28, color: "#EF4444" },
  { name: "Anúncio", value: 22, color: "#EC4899" },
  { name: "Parceiro", value: 18, color: "#06B6D4" },
  { name: "Evento", value: 15, color: "#84CC16" },
  { name: "Orgânico", value: 12, color: "#F97316" },
  { name: "Outro", value: 8, color: "#6B7280" },
];

const MOCK_ACTIVITIES_BY_MONTH: ActivityMonth[] = [
  { month: "Jan", ligacoes: 45, emails: 62, reunioes: 12, tarefas: 28 },
  { month: "Fev", ligacoes: 52, emails: 58, reunioes: 15, tarefas: 32 },
  { month: "Mar", ligacoes: 48, emails: 71, reunioes: 18, tarefas: 25 },
  { month: "Abr", ligacoes: 61, emails: 65, reunioes: 14, tarefas: 35 },
  { month: "Mai", ligacoes: 55, emails: 78, reunioes: 20, tarefas: 30 },
  { month: "Jun", ligacoes: 58, emails: 82, reunioes: 22, tarefas: 38 },
];

const MOCK_BEST_CLIENTS: BestClient[] = [
  { name: "TechCorp Brasil", contactName: "João Mendes", companyName: "TechCorp Brasil", deals: 5, revenue: 285000 },
  { name: "MegaStore Ltda", contactName: "Lúcia Ferreira", companyName: "MegaStore Ltda", deals: 4, revenue: 198000 },
  { name: "CloudSys SA", contactName: "Patrícia Souza", companyName: "CloudSys SA", deals: 3, revenue: 175000 },
  { name: "DataFlow Inc", contactName: "Roberto Alves", companyName: "DataFlow Inc", deals: 4, revenue: 162000 },
  { name: "InnovateTech", contactName: "André Martins", companyName: "InnovateTech", deals: 2, revenue: 89000 },
];

// ─── Helpers ──────────────────────────────────────────────────────────

function getStageColor(stage: PipelineStageItem, index: number): string {
  return stage.color || STAGE_DEFAULT_COLORS[index % STAGE_DEFAULT_COLORS.length];
}

function filterRevenueByPeriod(
  data: RevenueMonth[],
  period: Period
): RevenueMonth[] {
  const now = new Date();
  const currentMonth = now.getMonth();

  switch (period) {
    case "MES":
      return data.length > 0 ? [data[currentMonth < data.length ? currentMonth : data.length - 1]] : [];
    case "TRIMESTRE": {
      const start = Math.max(0, currentMonth - 2);
      return data.slice(start, currentMonth + 1);
    }
    case "SEMESTRE": {
      const start = Math.max(0, currentMonth - 5);
      return data.slice(start, currentMonth + 1);
    }
    case "ANO":
    default:
      return data.slice(0, currentMonth + 1);
  }
}

function getMonthNumber(monthName: string): number {
  const idx = MONTH_NAMES.indexOf(monthName);
  return idx >= 0 ? idx : 0;
}

function aggregateActivitiesByMonth(
  activities: ActivityRecord[],
  monthsToShow: number = 6
): ActivityMonth[] {
  const now = new Date();
  const monthMap = new Map<string, ActivityMonth>();

  // Initialize last N months
  for (let i = monthsToShow - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = MONTH_NAMES[d.getMonth()];
    monthMap.set(label, { month: label, ligacoes: 0, emails: 0, reunioes: 0, tarefas: 0 });
  }

  for (const act of activities) {
    const d = new Date(act.date);
    const label = MONTH_NAMES[d.getMonth()];
    const entry = monthMap.get(label);
    if (!entry) continue;

    switch (act.type) {
      case "CALL":
        entry.ligacoes++;
        break;
      case "EMAIL":
        entry.emails++;
        break;
      case "MEETING":
        entry.reunioes++;
        break;
      case "TASK":
        entry.tarefas++;
        break;
      default:
        // Group other types loosely
        break;
    }
  }

  return Array.from(monthMap.values());
}

function aggregateLeadsBySource(leads: LeadRecord[]): SourceCount[] {
  const sourceMap = new Map<string, number>();

  for (const lead of leads) {
    const source = lead.source || "OTHER";
    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
  }

  const entries = Array.from(sourceMap.entries())
    .map(([key, value]) => ({
      name: LEAD_SOURCE_LABELS[key] || key,
      value,
      color: SOURCE_COLORS[key] || "#6B7280",
    }))
    .sort((a, b) => b.value - a.value);

  return entries.length > 0 ? entries : MOCK_LEADS_BY_SOURCE;
}

function aggregateBestClients(deals: DealRecord[]): BestClient[] {
  const clientMap = new Map<string, { contactName: string; companyName: string; deals: number; revenue: number }>();

  for (const deal of deals) {
    const key = deal.contact?.id || deal.company?.id || deal.id;
    const existing = clientMap.get(key);
    const displayName = deal.contact?.name || deal.company?.name || deal.title;

    if (existing) {
      existing.deals++;
      existing.revenue += deal.value;
    } else {
      clientMap.set(key, {
        contactName: deal.contact?.name || "-",
        companyName: deal.company?.name || "-",
        deals: 1,
        revenue: deal.value,
      });
    }
  }

  return Array.from(clientMap.entries())
    .map(([key, val]) => ({
      name: val.contactName !== "-" ? val.contactName : val.companyName,
      ...val,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
}

// ─── Skeleton sub-components ──────────────────────────────────────────

function KPISkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-3">
              <div className="h-4 w-24 rounded bg-muted" />
              <div className="h-8 w-28 rounded bg-muted" />
              <div className="h-3 w-20 rounded bg-muted" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ChartSkeleton({ height = 300 }: { height?: number }) {
  return (
    <Card>
      <CardHeader>
        <div className="animate-pulse space-y-2">
          <div className="h-5 w-40 rounded bg-muted" />
          <div className="h-3 w-56 rounded bg-muted" />
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="animate-pulse rounded bg-muted/50"
          style={{ height, width: "100%" }}
        />
      </CardContent>
    </Card>
  );
}

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Card>
      <CardHeader>
        <div className="animate-pulse space-y-2">
          <div className="h-5 w-48 rounded bg-muted" />
          <div className="h-3 w-36 rounded bg-muted" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="animate-pulse space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-2">
                <div className="h-4 w-36 rounded bg-muted" />
                <div className="h-3 w-24 rounded bg-muted" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-5 w-20 rounded-full bg-muted" />
                <div className="h-4 w-20 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="animate-pulse flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-36 rounded bg-muted" />
          <div className="h-4 w-64 rounded bg-muted" />
        </div>
        <div className="h-10 w-40 rounded bg-muted" />
      </div>
      <KPISkeleton />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <TableSkeleton />
        <TableSkeleton />
      </div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────

function ReportsEmptyState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
        <BarChart3 className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Nenhum dado disponível</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">
        Ainda não há dados suficientes para gerar relatórios.
        Cadastre contatos, leads e negócios para começar.
      </p>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCw className="mr-2 h-4 w-4" />
        Atualizar
      </Button>
    </div>
  );
}

function ReportsErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-10 w-10 text-destructive" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Erro ao carregar relatórios</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        <RotateCcw className="mr-2 h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

// ─── Main Reports Page ────────────────────────────────────────────────

export default function ReportsPage() {
  // ── Data state ──
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [leadsBySource, setLeadsBySource] = useState<SourceCount[]>([]);
  const [activitiesByMonth, setActivitiesByMonth] = useState<ActivityMonth[]>([]);
  const [bestClients, setBestClients] = useState<BestClient[]>([]);
  const [wonDealsCount, setWonDealsCount] = useState(0);

  // ── UI state ──
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("ANO");

  // ── Fetch all data ──
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [dashboardRes, leadsRes, activitiesRes, wonDealsRes] = await Promise.allSettled([
        fetch("/api/dashboard"),
        fetch("/api/leads?limit=1000"),
        fetch("/api/activities?limit=1000"),
        fetch("/api/deals?status=WON&limit=500"),
      ]);

      // Process dashboard data
      if (dashboardRes.status === "fulfilled" && dashboardRes.value.ok) {
        const data: DashboardResponse = await dashboardRes.value.json();
        setDashboardData(data);
      } else {
        setDashboardData(null);
      }

      // Process leads for source distribution
      if (leadsRes.status === "fulfilled" && leadsRes.value.ok) {
        const json = await leadsRes.value.json();
        const leads: LeadRecord[] = json.data || json;
        const sources = aggregateLeadsBySource(leads);
        setLeadsBySource(sources);
      } else {
        setLeadsBySource(MOCK_LEADS_BY_SOURCE);
      }

      // Process activities for team chart
      if (activitiesRes.status === "fulfilled" && activitiesRes.value.ok) {
        const json = await activitiesRes.value.json();
        const activities: ActivityRecord[] = json.data || json;
        const aggregated = aggregateActivitiesByMonth(activities);
        setActivitiesByMonth(aggregated.length > 0 ? aggregated : MOCK_ACTIVITIES_BY_MONTH);
      } else {
        setActivitiesByMonth(MOCK_ACTIVITIES_BY_MONTH);
      }

      // Process won deals for best clients + ticket medio
      if (wonDealsRes.status === "fulfilled" && wonDealsRes.value.ok) {
        const json = await wonDealsRes.value.json();
        const deals: DealRecord[] = json.data || json;
        const count = json.pagination?.total || deals.length;
        setWonDealsCount(count);
        const clients = aggregateBestClients(deals);
        setBestClients(clients.length > 0 ? clients : MOCK_BEST_CLIENTS);
      } else {
        setWonDealsCount(0);
        setBestClients(MOCK_BEST_CLIENTS);
      }

      // Check if we have at least some data
      const hasData =
        (dashboardRes.status === "fulfilled" && dashboardRes.value.ok) ||
        leadsRes.status === "fulfilled" ||
        activitiesRes.status === "fulfilled" ||
        wonDealsRes.status === "fulfilled";

      if (!hasData) {
        setError("Não foi possível conectar ao servidor. Verifique a conexão.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado ao carregar dados";
      setError(message);

      // Ensure mock data is available in error fallback
      setLeadsBySource((prev) => (prev.length === 0 ? MOCK_LEADS_BY_SOURCE : prev));
      setActivitiesByMonth((prev) => (prev.length === 0 ? MOCK_ACTIVITIES_BY_MONTH : prev));
      setBestClients((prev) => (prev.length === 0 ? MOCK_BEST_CLIENTS : prev));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Memoized derived data ──

  const filteredRevenue = useMemo(() => {
    if (!dashboardData?.revenueByMonth) return [];
    const filtered = filterRevenueByPeriod(dashboardData.revenueByMonth, period);
    return filtered;
  }, [dashboardData?.revenueByMonth, period]);

  const totalFilteredRevenue = useMemo(() => {
    return filteredRevenue.reduce((sum, m) => sum + m.revenue, 0);
  }, [filteredRevenue]);

  const pipelineData = useMemo(() => {
    if (!dashboardData?.leadsByStage || dashboardData.leadsByStage.length === 0) return [];
    return dashboardData.leadsByStage.map((stage, idx) => ({
      name: stage.name,
      value: stage._count.deals || stage._count.leads || 0,
      color: getStageColor(stage, idx),
    })).filter((s) => s.value > 0);
  }, [dashboardData?.leadsByStage]);

  const totalLeads = dashboardData?.totals?.leads ?? 0;
  const totalRevenue = dashboardData?.totals?.revenue ?? 0;
  const conversionRate = dashboardData?.totals?.conversionRate ?? 0;
  const ticketMedio = wonDealsCount > 0 ? totalRevenue / wonDealsCount : 0;

  const stageColorMap: Record<string, string> = useMemo(() => {
    if (!dashboardData?.leadsByStage) return {};
    const map: Record<string, string> = {};
    dashboardData.leadsByStage.forEach((s, i) => {
      map[s.name] = getStageColor(s, i);
    });
    return map;
  }, [dashboardData?.leadsByStage]);

  // ── KPI data ──

  const kpis = useMemo(
    () => [
      {
        title: "Receita Total",
        value: formatCurrency(totalFilteredRevenue),
        subtitle: period === "ANO" ? "Últimos 12 meses" : period === "MES" ? "Mês atual" : `Período selecionado`,
        icon: DollarSign,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        trend: totalRevenue > 0 ? "up" : "neutral",
        change: totalRevenue > 0 ? "+" : "",
      },
      {
        title: "Leads Gerados",
        value: totalLeads.toLocaleString("pt-BR"),
        subtitle: "Total no período",
        icon: Users,
        color: "text-blue-600",
        bg: "bg-blue-50",
        trend: totalLeads > 0 ? "up" : "neutral",
        change: totalLeads > 0 ? "+" : "",
      },
      {
        title: "Taxa de Conversão",
        value: `${conversionRate}%`,
        subtitle: "Negócios fechados / total",
        icon: TrendingUp,
        color: "text-purple-600",
        bg: "bg-purple-50",
        trend: conversionRate >= 20 ? "up" : conversionRate > 0 ? "down" : "neutral",
        change: conversionRate >= 20 ? "+" : conversionRate > 0 ? "-" : "",
      },
      {
        title: "Ticket Médio",
        value: formatCurrency(ticketMedio),
        subtitle: "Valor médio por negócio fechado",
        icon: Target,
        color: "text-orange-600",
        bg: "bg-orange-50",
        trend: ticketMedio > 0 ? "up" : "neutral",
        change: ticketMedio > 0 ? "+" : "",
      },
    ],
    [totalFilteredRevenue, totalLeads, conversionRate, ticketMedio, period]
  );

  // ── Header ──

  const header = (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Relat&oacute;rios</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          An&aacute;lise de desempenho e m&eacute;tricas do CRM
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Select value={period} onValueChange={(v: Period) => setPeriod(v)}>
          <SelectTrigger className="w-[160px]">
            <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
            <SelectValue placeholder="Per&iacute;odo" />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" onClick={fetchData} title="Atualizar dados">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );

  // ── Loading ──
  if (loading) {
    return (
      <div className="space-y-6">
        {header}
        <PageSkeleton />
      </div>
    );
  }

  // ── Error state ──
  if (error && !dashboardData) {
    return (
      <div className="space-y-6">
        {header}
        <ReportsErrorState message={error} onRetry={fetchData} />
      </div>
    );
  }

  // ── Empty state ──
  const isEmpty =
    !dashboardData &&
    leadsBySource.length === 0 &&
    activitiesByMonth.length === 0 &&
    bestClients.length === 0;

  if (isEmpty) {
    return (
      <div className="space-y-6">
        {header}
        <ReportsEmptyState onRetry={fetchData} />
      </div>
    );
  }

  // ─── KPI Cards ───────────────────────────────────────────────────────

  const kpiSection = (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, i) => (
        <Card key={i} className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-muted-foreground truncate">
                  {kpi.title}
                </p>
                <p className="mt-1 text-2xl font-bold truncate">{kpi.value}</p>
                <div className="mt-1 flex items-center gap-1">
                  {kpi.trend === "up" ? (
                    <ArrowUpRight className="h-4 w-4 text-green-500 shrink-0" />
                  ) : kpi.trend === "down" ? (
                    <ArrowDownRight className="h-4 w-4 text-red-500 shrink-0" />
                  ) : null}
                  <span className="text-xs text-muted-foreground truncate">
                    {kpi.subtitle}
                  </span>
                </div>
              </div>
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${kpi.bg}`}
              >
                <kpi.icon className={`h-6 w-6 ${kpi.color}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  // ─── Chart Row 1: Revenue + Pipeline ───────────────────────────────

  const revenueChart = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Receita por Per&iacute;odo</CardTitle>
        <CardDescription>
          {period === "MES"
            ? "Receita do mês atual"
            : period === "TRIMESTRE"
            ? "Últimos 3 meses"
            : period === "SEMESTRE"
            ? "Últimos 6 meses"
            : "Receita mensal do ano"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {filteredRevenue.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            Nenhum dado de receita dispon&iacute;vel para o per&iacute;odo.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={filteredRevenue}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis
                tick={{ fontSize: 12 }}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                }
              />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                labelFormatter={(label: string) => `Mês: ${label}`}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#3B82F6"
                strokeWidth={2}
                fill="url(#colorRevenue)"
                name="Receita"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );

  const pipelineChart = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Pipeline</CardTitle>
        <CardDescription>Distribui&ccedil;&atilde;o por est&aacute;gio</CardDescription>
      </CardHeader>
      <CardContent>
        {pipelineData.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            Nenhum dado de pipeline dispon&iacute;vel.
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pipelineData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pipelineData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [value, name]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 w-full space-y-1.5">
              {pipelineData.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="font-medium">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  // ─── Chart Row 2: Leads by Source + Activities ─────────────────────

  const leadsSourceChart = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Leads por Origem</CardTitle>
        <CardDescription>Distribui&ccedil;&atilde;o da origem dos leads</CardDescription>
      </CardHeader>
      <CardContent>
        {leadsBySource.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            Nenhum dado de origem dispon&iacute;vel.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(200, leadsBySource.length * 32)}>
            <BarChart
              data={leadsBySource}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis
                dataKey="name"
                type="category"
                width={130}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number, _name: string) => [value, "Leads"]}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {leadsBySource.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );

  const activitiesChart = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Atividades da Equipe</CardTitle>
        <CardDescription>Liga&ccedil;&otilde;es, e-mails, reuni&otilde;es e tarefas</CardDescription>
      </CardHeader>
      <CardContent>
        {activitiesByMonth.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            Nenhum dado de atividades dispon&iacute;vel.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={activitiesByMonth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend
                formatter={(value: string) => {
                  const labels: Record<string, string> = {
                    ligacoes: "Ligações",
                    emails: "E-mails",
                    reunioes: "Reuniões",
                    tarefas: "Tarefas",
                  };
                  return labels[value] || value;
                }}
              />
              <Bar
                dataKey="ligacoes"
                fill="#3B82F6"
                radius={[4, 4, 0, 0]}
                name="ligacoes"
              />
              <Bar
                dataKey="emails"
                fill="#10B981"
                radius={[4, 4, 0, 0]}
                name="emails"
              />
              <Bar
                dataKey="reunioes"
                fill="#8B5CF6"
                radius={[4, 4, 0, 0]}
                name="reunioes"
              />
              <Bar
                dataKey="tarefas"
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
                name="tarefas"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );

  // ─── Table Row: Top Deals + Best Clients ───────────────────────────

  const topDeals = dashboardData?.topDeals ?? [];

  const topDealsTable = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Top Neg&oacute;cios</CardTitle>
        <CardDescription>Maiores oportunidades em andamento</CardDescription>
      </CardHeader>
      <CardContent>
        {topDeals.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
            Nenhum neg&oacute;cio em andamento.
          </div>
        ) : (
          <div className="space-y-3">
            {topDeals.slice(0, 5).map((deal, i) => (
              <div
                key={deal.id || i}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{deal.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {deal.contact?.name || deal.company?.name || "Sem contato"}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Badge
                    variant="outline"
                    className="text-xs"
                    style={{
                      borderColor: deal.stage?.color || undefined,
                      color: deal.stage?.color || undefined,
                    }}
                  >
                    {deal.stage?.name || "Sem estágio"}
                  </Badge>
                  <div className="text-right">
                    <p className="text-sm font-bold text-green-600">
                      {formatCurrency(deal.value)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {deal.probability}% prob.
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  const bestClientsTable = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Melhores Clientes</CardTitle>
        <CardDescription>Contatos com mais neg&oacute;cios fechados</CardDescription>
      </CardHeader>
      <CardContent>
        {bestClients.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
            Nenhum cliente com neg&oacute;cio fechado.
          </div>
        ) : (
          <div className="space-y-3">
            {bestClients.slice(0, 5).map((client, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarFallback className="text-xs">
                      {getInitials(client.contactName !== "-" ? client.contactName : client.companyName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{client.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {client.deals} neg&oacute;cio{client.deals !== 1 ? "s" : ""} fechado{client.deals !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <p className="text-sm font-bold text-emerald-600">
                    {formatCurrency(client.revenue)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {client.deals} neg&oacute;cio{client.deals !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  // ─── Render ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {header}
      {kpiSection}

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {revenueChart}
        {pipelineChart}
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {leadsSourceChart}
        {activitiesChart}
      </div>

      {/* Tables Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {topDealsTable}
        {bestClientsTable}
      </div>
    </div>
  );
}
