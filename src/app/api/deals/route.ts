import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/deals — List deals with search, status/stage filter, pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const status = searchParams.get("status");
    const stageId = searchParams.get("stageId");
    const pipelineId = searchParams.get("pipelineId");
    const contactId = searchParams.get("contactId");
    const companyId = searchParams.get("companyId");
    const userId = searchParams.get("userId");
    const minValue = searchParams.get("minValue");
    const maxValue = searchParams.get("maxValue");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10")));
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const where: Record<string, unknown> = {};

    // Search by title or description
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { contact: { name: { contains: search, mode: "insensitive" } } },
        { company: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (stageId) {
      where.stageId = stageId;
    }

    if (pipelineId) {
      where.stage = { pipelineId };
    }

    if (contactId) {
      where.contactId = contactId;
    }

    if (companyId) {
      where.companyId = companyId;
    }

    if (userId) {
      where.userId = userId;
    }

    // Value range filter
    if (minValue || maxValue) {
      where.value = {};
      if (minValue) {
        (where.value as Record<string, number>).gte = parseFloat(minValue);
      }
      if (maxValue) {
        (where.value as Record<string, number>).lte = parseFloat(maxValue);
      }
    }

    const [deals, total, aggregations] = await Promise.all([
      prisma.deal.findMany({
        where,
        include: {
          contact: {
            select: { id: true, name: true, email: true, phone: true },
          },
          company: {
            select: { id: true, name: true },
          },
          stage: {
            select: {
              id: true,
              name: true,
              color: true,
              order: true,
              pipeline: { select: { id: true, name: true } },
            },
          },
          user: {
            select: { id: true, name: true, avatar: true },
          },
          _count: {
            select: { activities: true, notes: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.deal.count({ where }),
      prisma.deal.aggregate({
        where,
        _sum: { value: true },
        _avg: { value: true, probability: true },
      }),
    ]);

    return NextResponse.json({
      data: deals,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary: {
        totalValue: aggregations._sum.value || 0,
        avgValue: aggregations._avg.value || 0,
        avgProbability: aggregations._avg.probability || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching deals:", error);
    return NextResponse.json(
      { error: "Erro ao buscar negócios" },
      { status: 500 }
    );
  }
}

// POST /api/deals — Create a new deal
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      title,
      value,
      status,
      probability,
      expectedCloseDate,
      description,
      userId,
      contactId,
      companyId,
      stageId,
    } = body;

    if (!title) {
      return NextResponse.json(
        { error: "O campo 'title' é obrigatório" },
        { status: 400 }
      );
    }

    if (value === undefined || value === null) {
      return NextResponse.json(
        { error: "O campo 'value' é obrigatório" },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json(
        { error: "O campo 'userId' é obrigatório" },
        { status: 400 }
      );
    }

    if (!stageId) {
      return NextResponse.json(
        { error: "O campo 'stageId' é obrigatório" },
        { status: 400 }
      );
    }

    // Verify stage exists
    const stage = await prisma.pipelineStage.findUnique({
      where: { id: stageId },
    });

    if (!stage) {
      return NextResponse.json(
        { error: "Etapa do pipeline não encontrada" },
        { status: 400 }
      );
    }

    const deal = await prisma.deal.create({
      data: {
        title,
        value,
        status,
        probability,
        expectedCloseDate: expectedCloseDate
          ? new Date(expectedCloseDate)
          : undefined,
        description,
        userId,
        contactId,
        companyId,
        stageId,
      },
      include: {
        contact: {
          select: { id: true, name: true, email: true },
        },
        company: {
          select: { id: true, name: true },
        },
        stage: {
          select: {
            id: true,
            name: true,
            color: true,
            pipeline: { select: { id: true, name: true } },
          },
        },
        user: {
          select: { id: true, name: true, avatar: true },
        },
      },
    });

    return NextResponse.json(deal, { status: 201 });
  } catch (error) {
    console.error("Error creating deal:", error);
    return NextResponse.json(
      { error: "Erro ao criar negócio" },
      { status: 500 }
    );
  }
}
