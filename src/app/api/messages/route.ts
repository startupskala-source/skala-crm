import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/messages — List messages for a conversation between two users
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const userId = searchParams.get("userId");
    const contactId = searchParams.get("contactId");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50")));

    if (!userId) {
      return NextResponse.json(
        { error: "O parâmetro 'userId' é obrigatório" },
        { status: 400 }
      );
    }

    const where: Record<string, unknown> = {};

    if (contactId) {
      where.OR = [
        { senderId: userId, receiverId: contactId },
        { senderId: contactId, receiverId: userId },
      ];
    } else {
      where.OR = [
        { senderId: userId },
        { receiverId: userId },
      ];
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        include: {
          sender: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          receiver: {
            select: { id: true, name: true, email: true, avatar: true },
          },
        },
        orderBy: { createdAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where }),
    ]);

    return NextResponse.json({
      data: messages,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching messages:", error);
    return NextResponse.json(
      { error: "Erro ao buscar mensagens" },
      { status: 500 }
    );
  }
}

// POST /api/messages — Send a new message
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { content, senderId, receiverId } = body;

    if (!content) {
      return NextResponse.json(
        { error: "O campo 'content' é obrigatório" },
        { status: 400 }
      );
    }

    if (!senderId) {
      return NextResponse.json(
        { error: "O campo 'senderId' é obrigatório" },
        { status: 400 }
      );
    }

    if (!receiverId) {
      return NextResponse.json(
        { error: "O campo 'receiverId' é obrigatório" },
        { status: 400 }
      );
    }

    const message = await prisma.message.create({
      data: {
        content,
        senderId,
        receiverId,
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        receiver: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
    });

    // Create notification for receiver
    await prisma.notification.create({
      data: {
        title: "Nova mensagem",
        message: `Você recebeu uma nova mensagem`,
        type: "MESSAGE_RECEIVED",
        userId: receiverId,
        link: "/chat",
      },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error("Error creating message:", error);
    return NextResponse.json(
      { error: "Erro ao enviar mensagem" },
      { status: 500 }
    );
  }
}
