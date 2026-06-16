import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/emails/[id] — Get a single email
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const email = await prisma.email.findUnique({
      where: { id },
      include: {
        contact: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!email) {
      return NextResponse.json(
        { error: "Email não encontrado" },
        { status: 404 }
      );
    }

    // Mark as read if it was unread
    if (email.status === "DELIVERED" || email.status === "SENT") {
      await prisma.email.update({
        where: { id },
        data: { status: "READ", readAt: new Date() },
      });
    }

    return NextResponse.json({ ...email, status: email.status === "DELIVERED" || email.status === "SENT" ? "READ" : email.status });
  } catch (error) {
    console.error("Error fetching email:", error);
    return NextResponse.json(
      { error: "Erro ao buscar email" },
      { status: 500 }
    );
  }
}

// PUT /api/emails/[id] — Update an email
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.email.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Email não encontrado" },
        { status: 404 }
      );
    }

    const { subject, body: emailBody, to, status, contactId } = body;

    const updateData: Record<string, unknown> = {};
    if (subject !== undefined) updateData.subject = subject;
    if (emailBody !== undefined) updateData.body = emailBody;
    if (to !== undefined) updateData.to = to;
    if (status !== undefined) updateData.status = status;
    if (contactId !== undefined) updateData.contactId = contactId;

    if (status === "SENT" && existing.status === "DRAFT") {
      updateData.sentAt = new Date();
    }

    const email = await prisma.email.update({
      where: { id },
      data: updateData,
      include: {
        contact: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return NextResponse.json(email);
  } catch (error) {
    console.error("Error updating email:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar email" },
      { status: 500 }
    );
  }
}

// DELETE /api/emails/[id] — Delete an email
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.email.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Email não encontrado" },
        { status: 404 }
      );
    }

    await prisma.email.delete({ where: { id } });

    return NextResponse.json({ message: "Email excluído com sucesso" });
  } catch (error) {
    console.error("Error deleting email:", error);
    return NextResponse.json(
      { error: "Erro ao excluir email" },
      { status: 500 }
    );
  }
}
