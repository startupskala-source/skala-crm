import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/leads/[id] — Get a single lead with relations
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const lead = await prisma.lead.findUnique({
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
        tags: {
          include: { tag: true },
        },
        _count: {
          select: { activities: true, notes: true },
        },
      },
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Error fetching lead:", error);
    return NextResponse.json(
      { error: "Erro ao buscar lead" },
      { status: 500 }
    );
  }
}

// PUT /api/leads/[id] — Update a lead
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.lead.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Lead não encontrado" },
        { status: 404 }
      );
    }

    const {
      title,
      value,
      source,
      score,
      priority,
      expectedCloseDate,
      lostReason,
      wonDate,
      lostDate,
      description,
      contactId,
      companyId,
      stageId,
      userId,
      tagIds,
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

    // If tagIds provided, replace all tags
    if (tagIds !== undefined) {
      await prisma.tagOnLead.deleteMany({ where: { leadId: id } });
    }

    const lead = await prisma.lead.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(value !== undefined && { value }),
        ...(source !== undefined && { source }),
        ...(score !== undefined && { score }),
        ...(priority !== undefined && { priority }),
        ...(expectedCloseDate !== undefined && {
          expectedCloseDate: expectedCloseDate
            ? new Date(expectedCloseDate)
            : null,
        }),
        ...(lostReason !== undefined && { lostReason }),
        ...(wonDate !== undefined && {
          wonDate: wonDate ? new Date(wonDate) : null,
        }),
        ...(lostDate !== undefined && {
          lostDate: lostDate ? new Date(lostDate) : null,
        }),
        ...(description !== undefined && { description }),
        ...(contactId !== undefined && { contactId }),
        ...(companyId !== undefined && { companyId }),
        ...(stageId !== undefined && { stageId }),
        ...(userId !== undefined && { userId }),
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

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Error updating lead:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar lead" },
      { status: 500 }
    );
  }
}

// DELETE /api/leads/[id] — Delete a lead
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.lead.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Lead não encontrado" },
        { status: 404 }
      );
    }

    // Delete related tags first (cascade should handle, but explicit for safety)
    await prisma.tagOnLead.deleteMany({ where: { leadId: id } });
    await prisma.lead.delete({ where: { id } });

    return NextResponse.json({ message: "Lead excluído com sucesso" });
  } catch (error) {
    console.error("Error deleting lead:", error);
    return NextResponse.json(
      { error: "Erro ao excluir lead" },
      { status: 500 }
    );
  }
}
