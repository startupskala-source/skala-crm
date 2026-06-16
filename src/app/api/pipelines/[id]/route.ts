import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/pipelines/[id] — Get a single pipeline with stages, leads count, deals count
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const pipeline = await prisma.pipeline.findUnique({
      where: { id },
      include: {
        stages: {
          orderBy: { order: "asc" },
          include: {
            _count: {
              select: { leads: true, deals: true },
            },
          },
        },
      },
    });

    if (!pipeline) {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(pipeline);
  } catch (error) {
    console.error("Error fetching pipeline:", error);
    return NextResponse.json(
      { error: "Erro ao buscar pipeline" },
      { status: 500 }
    );
  }
}

// PUT /api/pipelines/[id] — Update a pipeline and its stages
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.pipeline.findUnique({
      where: { id },
      include: { stages: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    const { name, description, isDefault, stages } = body;

    const updateData: Record<string, unknown> = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;

    // If setting as default, unset any existing default
    if (isDefault !== undefined) {
      updateData.isDefault = isDefault;
      if (isDefault) {
        await prisma.pipeline.updateMany({
          where: { isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }
    }

    // If stages are provided, replace them
    if (stages !== undefined && Array.isArray(stages)) {
      // Delete existing stages that are not in the new list
      const existingStageIds = existing.stages.map((s) => s.id);
      const newStageIds = stages
        .filter((s: { id?: string }) => s.id)
        .map((s: { id: string }) => s.id);
      const stagesToDelete = existingStageIds.filter(
        (sid) => !newStageIds.includes(sid)
      );

      if (stagesToDelete.length > 0) {
        await prisma.pipelineStage.deleteMany({
          where: { id: { in: stagesToDelete } },
        });
      }

      // Upsert stages
      for (const stage of stages as Array<{
        id?: string;
        name: string;
        color?: string;
        order: number;
        probability?: number;
      }>) {
        if (stage.id && existingStageIds.includes(stage.id)) {
          await prisma.pipelineStage.update({
            where: { id: stage.id },
            data: {
              name: stage.name,
              color: stage.color,
              order: stage.order,
              probability: stage.probability,
            },
          });
        } else {
          await prisma.pipelineStage.create({
            data: {
              name: stage.name,
              color: stage.color || "#3B82F6",
              order: stage.order,
              probability: stage.probability ?? 50,
              pipelineId: id,
            },
          });
        }
      }
    }

    const pipeline = await prisma.pipeline.update({
      where: { id },
      data: updateData,
      include: {
        stages: {
          orderBy: { order: "asc" },
          include: {
            _count: {
              select: { leads: true, deals: true },
            },
          },
        },
      },
    });

    return NextResponse.json(pipeline);
  } catch (error) {
    console.error("Error updating pipeline:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar pipeline" },
      { status: 500 }
    );
  }
}

// DELETE /api/pipelines/[id] — Delete a pipeline
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.pipeline.findUnique({
      where: { id },
      include: {
        stages: {
          include: {
            _count: { select: { leads: true, deals: true } },
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    // Check if any stage has leads or deals
    const hasRelatedData = existing.stages.some(
      (stage) => stage._count.leads > 0 || stage._count.deals > 0
    );

    if (hasRelatedData) {
      return NextResponse.json(
        {
          error:
            "Não é possível excluir este pipeline pois existem leads ou negócios vinculados às suas etapas",
        },
        { status: 400 }
      );
    }

    await prisma.pipeline.delete({ where: { id } });

    return NextResponse.json({ message: "Pipeline excluído com sucesso" });
  } catch (error) {
    console.error("Error deleting pipeline:", error);
    return NextResponse.json(
      { error: "Erro ao excluir pipeline" },
      { status: 500 }
    );
  }
}
