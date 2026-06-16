import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/activities — List activities with filters and pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const type = searchParams.get("type");
    const userId = searchParams.get("userId");
    const contactId = searchParams.get("contactId");
    const companyId = searchParams.get("companyId");
    const leadId = searchParams.get("leadId");
    const dealId = searchParams.get("dealId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10")));
    const sortBy = searchParams.get("sortBy") || "date";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const where: Record<string, unknown> = {};

    // Search by title or description
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (type) {
      where.type = type;
    }

    if (userId) {
      where.userId = userId;
    }

    if (contactId) {
      where.contactId = contactId;
    }

    if (companyId) {
      where.companyId = companyId;
    }

    if (leadId) {
      where.leadId = leadId;
    }

    if (dealId) {
      where.dealId = dealId;
    }

    // Date range filter
    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) {
        (where.date as Record<string, Date>).gte = new Date(dateFrom);
      }
      if (dateTo) {
        (where.date as Record<string, Date>).lte = new Date(dateTo);
      }
    }

    const [activities, total] = await Promise.all([
      prisma.activity.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          contact: {
            select: { id: true, name: true, email: true },
          },
          company: {
            select: { id: true, name: true },
          },
          lead: {
            select: { id: true, title: true },
          },
          deal: {
            select: { id: true, title: true, value: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.activity.count({ where }),
    ]);

    return NextResponse.json({
      data: activities,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching activities:", error);
    return NextResponse.json(
      { error: "Erro ao buscar atividades" },
      { status: 500 }
    );
  }
}

// POST /api/activities — Create a new activity
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      type,
      title,
      description,
      date,
      duration,
      userId,
      contactId,
      companyId,
      leadId,
      dealId,
    } = body;

    if (!type) {
      return NextResponse.json(
        { error: "O campo 'type' é obrigatório" },
        { status: 400 }
      );
    }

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

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 400 }
      );
    }

    const activity = await prisma.activity.create({
      data: {
        type,
        title,
        description,
        date: date ? new Date(date) : new Date(),
        duration,
        userId,
        contactId,
        companyId,
        leadId,
        dealId,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        contact: {
          select: { id: true, name: true, email: true },
        },
        company: {
          select: { id: true, name: true },
        },
        lead: {
          select: { id: true, title: true },
        },
        deal: {
          select: { id: true, title: true, value: true },
        },
      },
    });

    return NextResponse.json(activity, { status: 201 });
  } catch (error) {
    console.error("Error creating activity:", error);
    return NextResponse.json(
      { error: "Erro ao criar atividade" },
      { status: 500 }
    );
  }
}
