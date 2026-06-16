"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Users,
  Target,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Phone,
  Mail,
  Calendar,
  CheckSquare,
  Loader2,
  Zap,
  LayoutDashboard,
  Kanban,
  BarChart3,
  Plus,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AreaChart,
  Area,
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
  Line,
} from "recharts";

// Quick action cards for the top
const quickActions = [
  { label: "Novo Contato", href: "#", icon: Users, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950" },
  { label: "Novo Lead", href: "#", icon: Target, color: "text-green-500", bg: "bg-green-50 dark:bg-green-950" },
  { label: "Nova Tarefa", href: "#", icon: CheckSquare, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-950" },
  { label: "Ver Pipeline", href: "/pipeline", icon: Kanban, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950" },
];

interface DashboardData {
  totals: {
    contacts: number;
    leads: number;
    deals: number;
    revenue: number;
    conversionRate: number;
  };
  leadsByStage: { id: string; name: string; color: string; _count: { leads: number; deals: number } }[];
  revenueByMonth: { month: string; revenue: number }[];
  recentActivities: any[];
  upcomingTasks: any[];
  topDeals: any[];
}

export default function DashboardContent() {
  const { data: session } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Erro ao carregar dashboard");
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || "Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <TrendingUp className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">Erro ao carregar dados</h2>
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button onClick={fetchDashboard} variant="outline">Tentar novamente</Button>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-4 w-24 bg-muted rounded mb-3" />
                <div className="h-8 w-28 bg-muted rounded mb-2" />
                <div className="h-3 w-20 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-[300px] bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const { totals, revenueByMonth, leadsByStage, topDeals, upcomingTasks } = data;
  const isEmpty = totals.contacts === 0 && totals.leads === 0;

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-950 dark:to-blue-950 flex items-center justify-center mb-6">
          <LayoutDashboard className="h-10 w-10 text-indigo-500" />
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Bem-vindo ao SKALA CRM</h2>
        <p className="text-muted-foreground mb-8 max-w-md">
          Seu sistema está pronto! Comece adicionando seus primeiros contatos e leads.
        </p>
        <div className="flex gap-3">
          <Button className="gap-2"><Plus className="h-4 w-4" /> Novo Contato</Button>
          <Button variant="outline" className="gap-2"><BarChart3 className="h-4 w-4" /> Ver Relatórios</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Visão geral do seu negócio
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchDashboard} className="gap-2">
          <Loader2 className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {quickActions.map((action, i) => (
          <Link
            key={i}
            href={action.href}
            className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${action.bg}`}>
              <action.icon className={`h-5 w-5 ${action.color}`} />
            </div>
            <span className="text-sm font-medium text-foreground">{action.label}</span>
          </Link>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Contatos"
          value={totals.contacts.toLocaleString()}
          change="+3"
          trend="up"
          icon={Users}
          color="text-blue-600"
          bg="bg-blue-50 dark:bg-blue-950"
        />
        <KPICard
          title="Leads Ativos"
          value={totals.leads.toLocaleString()}
          change="+2"
          trend="up"
          icon={Target}
          color="text-green-600"
          bg="bg-green-50 dark:bg-green-950"
        />
        <KPICard
          title="Receita Total"
          value={`R$ ${totals.revenue.toLocaleString("pt-BR")}`}
          change="+23%"
          trend="up"
          icon={DollarSign}
          color="text-emerald-600"
          bg="bg-emerald-50 dark:bg-emerald-950"
        />
        <KPICard
          title="Taxa Conversão"
          value={`${totals.conversionRate}%`}
          change="-2%"
          trend="down"
          icon={TrendingUp}
          color="text-purple-600"
          bg="bg-purple-50 dark:bg-purple-950"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Receita por Mês</CardTitle>
            <CardDescription>Evolução da receita mensal</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={revenueByMonth}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v / 1000}k`} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  formatter={(value: number) => [`R$ ${value.toLocaleString("pt-BR")}`, "Receita"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fill="url(#colorRevenue)"
                  name="Receita"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pipeline</CardTitle>
            <CardDescription>Distribuição por estágio</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={leadsByStage.map((s) => ({ name: s.name, leads: s._count.leads, color: s.color }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                />
                <Bar dataKey="leads" radius={[4, 4, 0, 0]} name="Leads">
                  {leadsByStage.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {leadsByStage.map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-muted-foreground truncate">{item.name}</span>
                  <span className="font-medium ml-auto">{item._count.leads}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Deals & Tasks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Negócios</CardTitle>
            <CardDescription>Maiores oportunidades</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topDeals.map((deal: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border bg-card p-3 hover:bg-accent/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{deal.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {deal.contact?.name || deal.company?.name || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 ml-3">
                    <Badge variant="outline" className="text-xs">
                      {deal.stage?.name || "—"}
                    </Badge>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-600 dark:text-green-400">
                        R$ {deal.value.toLocaleString("pt-BR")}
                      </p>
                      <p className="text-xs text-muted-foreground">{deal.probability}%</p>
                    </div>
                  </div>
                </div>
              ))}
              {topDeals.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhum negócio ativo</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Próximas Tarefas</CardTitle>
            <CardDescription>Suas tarefas pendentes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingTasks.map((task: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border bg-card p-3 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Sem data"}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      task.priority === "HIGH" || task.priority === "URGENT"
                        ? "destructive"
                        : "secondary"
                    }
                    className="text-xs ml-2 shrink-0"
                  >
                    {task.priority === "URGENT"
                      ? "Urgente"
                      : task.priority === "HIGH"
                      ? "Alta"
                      : task.priority === "MEDIUM"
                      ? "Média"
                      : "Baixa"}
                  </Badge>
                </div>
              ))}
              {upcomingTasks.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhuma tarefa pendente</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KPICard({
  title,
  value,
  change,
  trend,
  icon: Icon,
  color,
  bg,
}: {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down";
  icon: React.ElementType;
  color: string;
  bg: string;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
            <div className="mt-1 flex items-center gap-1">
              {trend === "up" ? (
                <ArrowUpRight className="h-4 w-4 text-green-500" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-red-500" />
              )}
              <span
                className={`text-sm font-medium ${
                  trend === "up" ? "text-green-500" : "text-red-500"
                }`}
              >
                {change}
              </span>
            </div>
          </div>
          <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${bg}`}>
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
