import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/leads — List leads with search, stage/priority filter, pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const stageId = searchParams.get("stageId");
    const priority = searchParams.get("priority");
    const source = searchParams.get("source");
    const contactId = searchParams.get("contactId");
    const companyId = searchParams.get("companyId");
    const userId = searchParams.get("userId");
    const pipelineId = searchParams.get("pipelineId");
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

    if (stageId) {
      where.stageId = stageId;
    }

    if (priority) {
      where.priority = priority;
    }

    if (source) {
      where.source = source;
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

    // Filter by pipeline (through stage relation)
    if (pipelineId) {
      where.stage = { pipelineId };
    }

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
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
          tags: {
            include: { tag: true },
          },
          _count: {
            select: { activities: true, notes: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.lead.count({ where }),
    ]);

    return NextResponse.json({
      data: leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching leads:", error);
    return NextResponse.json(
      { error: "Erro ao buscar leads" },
      { status: 500 }
    );
  }
}

// POST /api/leads — Create a new lead
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      title,
      value,
      source,
      score,
      priority,
      expectedCloseDate,
      description,
      userId,
      contactId,
      companyId,
      stageId,
      tagIds,
    } = body;

    if (!title) {
      return NextResponse.json(
        { error: "O campo 'title' é obrigatório" },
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

    const lead = await prisma.lead.create({
      data: {
        title,
        value,
        source,
        score,
        priority,
        expectedCloseDate: expectedCloseDate
          ? new Date(expectedCloseDate)
          : undefined,
        description,
        userId,
        contactId,
        companyId,
        stageId,
        ...(tagIds && tagIds.length > 0
          ? {
              tags: {
                create: tagIds.map((tagId: string) => ({
                  tag: { connect: { id: tagId } },
                })),
              },
            }
          : {}),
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
        tags: {
          include: { tag: true },
        },
      },
    });

    return NextResponse.json(lead, { status: 201 });
  } catch (error) {
    console.error("Error creating lead:", error);
    return NextResponse.json(
      { error: "Erro ao criar lead" },
      { status: 500 }
    );
  }
}
