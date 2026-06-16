import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/pipelines — List all pipelines with stages
export async function GET() {
  try {
    const pipelines = await prisma.pipeline.findMany({
      include: {
        stages: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            name: true,
            color: true,
            order: true,
            probability: true,
            _count: {
              select: { leads: true, deals: true },
            },
          },
        },
        _count: {
          select: { stages: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: pipelines });
  } catch (error) {
    console.error("Error fetching pipelines:", error);
    return NextResponse.json(
      { error: "Erro ao buscar pipelines" },
      { status: 500 }
    );
  }
}

// POST /api/pipelines — Create a new pipeline with stages
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { name, description, isDefault, stages } = body;

    if (!name) {
      return NextResponse.json(
        { error: "O campo 'name' é obrigatório" },
        { status: 400 }
      );
    }

    // If this pipeline is set as default, unset any existing default
    if (isDefault) {
      await prisma.pipeline.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const pipeline = await prisma.pipeline.create({
      data: {
        name,
        description,
        isDefault: isDefault || false,
        stages: stages?.length
          ? {
              create: stages.map(
                (
                  stage: {
                    name: string;
                    color?: string;
                    order: number;
                    probability?: number;
                  },
                  index: number
                ) => ({
                  name: stage.name,
                  color: stage.color || "#3B82F6",
                  order: stage.order ?? index,
                  probability: stage.probability ?? 50,
                })
              ),
            }
          : undefined,
      },
      include: {
        stages: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            name: true,
            color: true,
            order: true,
            probability: true,
          },
        },
      },
    });

    return NextResponse.json(pipeline, { status: 201 });
  } catch (error) {
    console.error("Error creating pipeline:", error);
    return NextResponse.json(
      { error: "Erro ao criar pipeline" },
      { status: 500 }
    );
  }
}
