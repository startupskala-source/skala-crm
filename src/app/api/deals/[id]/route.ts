import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/deals/[id] — Get a single deal with relations
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const deal = await prisma.deal.findUnique({
      where: { id },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            position: true,
            company: { select: { id: true, name: true } },
          },
        },
        company: true,
        stage: {
          select: {
            id: true,
            name: true,
            color: true,
            order: true,
            probability: true,
            pipeline: {
              include: {
                stages: {
                  orderBy: { order: "asc" },
                  select: { id: true, name: true, color: true, order: true },
                },
              },
            },
          },
        },
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        activities: {
          orderBy: { date: "desc" },
          take: 20,
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
        },
        notes: {
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
        },
        _count: {
          select: { activities: true, notes: true },
        },
      },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "Negócio não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(deal);
  } catch (error) {
    console.error("Error fetching deal:", error);
    return NextResponse.json(
      { error: "Erro ao buscar negócio" },
      { status: 500 }
    );
  }
}

// PUT /api/deals/[id] — Update a deal
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.deal.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Negócio não encontrado" },
        { status: 404 }
      );
    }

    const {
      title,
      value,
      status,
      probability,
      expectedCloseDate,
      closedDate,
      lostReason,
      description,
      contactId,
      companyId,
      stageId,
      userId,
    } = body;

    // Verify new stage if provided
    if (stageId && stageId !== existing.stageId) {
      const stage = await prisma.pipelineStage.findUnique({
        where: { id: stageId },
      });
      if (!stage) {
        return NextResponse.json(
          { error: "Etapa do pipeline não encontrada" },
          { status: 400 }
        );
      }
    }

    // Auto-set closedDate when status changes to WON or LOST
    const updateData: Record<string, unknown> = {};

    if (title !== undefined) updateData.title = title;
    if (value !== undefined) updateData.value = value;
    if (probability !== undefined) updateData.probability = probability;
    if (expectedCloseDate !== undefined) {
      updateData.expectedCloseDate = expectedCloseDate
        ? new Date(expectedCloseDate)
        : null;
    }
    if (closedDate !== undefined) {
      updateData.closedDate = closedDate ? new Date(closedDate) : null;
    }
    if (lostReason !== undefined) updateData.lostReason = lostReason;
    if (description !== undefined) updateData.description = description;
    if (contactId !== undefined) updateData.contactId = contactId;
    if (companyId !== undefined) updateData.companyId = companyId;
    if (stageId !== undefined) updateData.stageId = stageId;
    if (userId !== undefined) updateData.userId = userId;

    if (status !== undefined) {
      updateData.status = status;
      // Auto-set closedDate when deal is won or lost
      if (
        (status === "WON" || status === "LOST") &&
        existing.status === "OPEN" &&
        !closedDate
      ) {
        updateData.closedDate = new Date();
      }
      // Clear closedDate if reopened
      if (status === "OPEN" && existing.status !== "OPEN") {
        updateData.closedDate = null;
      }
    }

    const deal = await prisma.deal.update({
      where: { id },
      data: updateData,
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

    return NextResponse.json(deal);
  } catch (error) {
    console.error("Error updating deal:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar negócio" },
      { status: 500 }
    );
  }
}

// DELETE /api/deals/[id] — Delete a deal
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.deal.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Negócio não encontrado" },
        { status: 404 }
      );
    }

    await prisma.deal.delete({ where: { id } });

    return NextResponse.json({ message: "Negócio excluído com sucesso" });
  } catch (error) {
    console.error("Error deleting deal:", error);
    return NextResponse.json(
      { error: "Erro ao excluir negócio" },
      { status: 500 }
    );
  }
}
