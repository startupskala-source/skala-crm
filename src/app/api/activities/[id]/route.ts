import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/activities/[id] — Get a single activity
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const activity = await prisma.activity.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        contact: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            company: { select: { id: true, name: true } },
          },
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

    if (!activity) {
      return NextResponse.json(
        { error: "Atividade não encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json(activity);
  } catch (error) {
    console.error("Error fetching activity:", error);
    return NextResponse.json(
      { error: "Erro ao buscar atividade" },
      { status: 500 }
    );
  }
}

// PUT /api/activities/[id] — Update an activity
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.activity.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Atividade não encontrada" },
        { status: 404 }
      );
    }

    const {
      type,
      title,
      description,
      date,
      duration,
      contactId,
      companyId,
      leadId,
      dealId,
    } = body;

    const updateData: Record<string, unknown> = {};

    if (type !== undefined) updateData.type = type;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (duration !== undefined) updateData.duration = duration;
    if (contactId !== undefined) updateData.contactId = contactId;
    if (companyId !== undefined) updateData.companyId = companyId;
    if (leadId !== undefined) updateData.leadId = leadId;
    if (dealId !== undefined) updateData.dealId = dealId;
    if (date !== undefined) {
      updateData.date = date ? new Date(date) : new Date();
    }

    const activity = await prisma.activity.update({
      where: { id },
      data: updateData,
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

    return NextResponse.json(activity);
  } catch (error) {
    console.error("Error updating activity:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar atividade" },
      { status: 500 }
    );
  }
}

// DELETE /api/activities/[id] — Delete an activity
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.activity.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Atividade não encontrada" },
        { status: 404 }
      );
    }

    await prisma.activity.delete({ where: { id } });

    return NextResponse.json({ message: "Atividade excluída com sucesso" });
  } catch (error) {
    console.error("Error deleting activity:", error);
    return NextResponse.json(
      { error: "Erro ao excluir atividade" },
      { status: 500 }
    );
  }
}
