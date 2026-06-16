import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/emails — List emails with status filter, pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")));
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const where: Record<string, unknown> = {};

    if (status && status !== "all") {
      where.status = status;
    }

    const [emails, total] = await Promise.all([
      prisma.email.findMany({
        where,
        include: {
          contact: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.email.count({ where }),
    ]);

    return NextResponse.json({
      data: emails,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching emails:", error);
    return NextResponse.json(
      { error: "Erro ao buscar emails" },
      { status: 500 }
    );
  }
}

// POST /api/emails — Create a new email (draft or send)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { subject, body: emailBody, from, to, status, contactId } = body;

    if (!subject) {
      return NextResponse.json(
        { error: "O campo 'subject' é obrigatório" },
        { status: 400 }
      );
    }

    if (!emailBody) {
      return NextResponse.json(
        { error: "O campo 'body' é obrigatório" },
        { status: 400 }
      );
    }

    if (!to) {
      return NextResponse.json(
        { error: "O campo 'to' é obrigatório" },
        { status: 400 }
      );
    }

    const email = await prisma.email.create({
      data: {
        subject,
        body: emailBody,
        from: from || "sistema@crm.com",
        to,
        status: status || "DRAFT",
        sentAt: status === "SENT" ? new Date() : null,
        contactId: contactId || null,
      },
      include: {
        contact: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return NextResponse.json(email, { status: 201 });
  } catch (error) {
    console.error("Error creating email:", error);
    return NextResponse.json(
      { error: "Erro ao criar email" },
      { status: 500 }
    );
  }
}
