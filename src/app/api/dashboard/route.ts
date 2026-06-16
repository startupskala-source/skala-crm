import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/dashboard — Get dashboard statistics
export async function GET() {
  try {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      totalContacts,
      totalLeads,
      totalDeals,
      wonDeals,
      lostDeals,
      revenueAgg,
      leadsByStage,
      revenueByMonth,
      recentActivities,
      upcomingTasks,
      topDeals,
    ] = await Promise.all([
      // Total contacts
      prisma.contact.count(),

      // Total leads
      prisma.lead.count(),

      // Total deals
      prisma.deal.count(),

      // Won deals count (for conversion rate)
      prisma.deal.count({ where: { status: "WON" } }),

      // Lost deals count (for conversion rate)
      prisma.deal.count({ where: { status: "LOST" } }),

      // Revenue (sum of won deals value)
      prisma.deal.aggregate({
        where: { status: "WON" },
        _sum: { value: true },
      }),

      // Leads by stage (for pipeline chart)
      prisma.pipelineStage.findMany({
        select: {
          id: true,
          name: true,
          color: true,
          order: true,
          pipeline: { select: { id: true, name: true } },
          _count: {
            select: { leads: true, deals: true },
          },
        },
        orderBy: { order: "asc" },
      }),

      // Revenue by month (won deals in current year)
      prisma.deal.findMany({
        where: {
          status: "WON",
          closedDate: {
            gte: startOfYear,
          },
        },
        select: {
          value: true,
          closedDate: true,
        },
        orderBy: { closedDate: "asc" },
      }),

      // Recent activities (last 10)
      prisma.activity.findMany({
        take: 10,
        orderBy: { date: "desc" },
        include: {
          user: {
            select: { id: true, name: true, avatar: true },
          },
          contact: {
            select: { id: true, name: true },
          },
          company: {
            select: { id: true, name: true },
          },
          lead: {
            select: { id: true, title: true },
          },
          deal: {
            select: { id: true, title: true },
          },
        },
      }),

      // Upcoming tasks (next 10 tasks not done)
      prisma.task.findMany({
        where: {
          status: { in: ["TODO", "IN_PROGRESS"] },
          dueDate: { gte: now },
        },
        take: 10,
        orderBy: { dueDate: "asc" },
        include: {
          user: {
            select: { id: true, name: true, avatar: true },
          },
        },
      }),

      // Top deals (by value, open)
      prisma.deal.findMany({
        where: { status: "OPEN" },
        take: 10,
        orderBy: { value: "desc" },
        include: {
          contact: {
            select: { id: true, name: true },
          },
          company: {
            select: { id: true, name: true },
          },
          stage: {
            select: { id: true, name: true, color: true },
          },
          user: {
            select: { id: true, name: true, avatar: true },
          },
        },
      }),
    ]);

    // Calculate conversion rate
    const closedDeals = wonDeals + lostDeals;
    const conversionRate = closedDeals > 0
      ? Math.round((wonDeals / closedDeals) * 10000) / 100
      : 0;

    // Aggregate revenue by month
    const monthlyRevenue: { month: string; revenue: number }[] = [];
    const monthNames = [
      "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
      "Jul", "Ago", "Set", "Out", "Nov", "Dez",
    ];

    // Initialize all months with 0
    for (let i = 0; i < 12; i++) {
      monthlyRevenue.push({ month: monthNames[i], revenue: 0 });
    }

    // Fill in actual revenue data
    for (const deal of revenueByMonth) {
      if (deal.closedDate) {
        const monthIndex = new Date(deal.closedDate).getMonth();
        monthlyRevenue[monthIndex].revenue += deal.value || 0;
      }
    }

    return NextResponse.json({
      totals: {
        contacts: totalContacts,
        leads: totalLeads,
        deals: totalDeals,
        revenue: revenueAgg._sum.value || 0,
        conversionRate,
      },
      leadsByStage,
      revenueByMonth: monthlyRevenue,
      recentActivities,
      upcomingTasks,
      topDeals,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json(
      { error: "Erro ao buscar dados do dashboard" },
      { status: 500 }
    );
  }
}
