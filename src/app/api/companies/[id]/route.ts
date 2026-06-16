import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/companies/[id] — Get a single company with relations
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        contacts: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            position: true,
            status: true,
          },
          orderBy: { name: "asc" },
        },
        leads: {
          include: {
            stage: { select: { id: true, name: true, color: true } },
            contact: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        deals: {
          include: {
            stage: { select: { id: true, name: true, color: true } },
            contact: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        activities: {
          orderBy: { date: "desc" },
          take: 10,
        },
        _count: {
          select: {
            contacts: true,
            leads: true,
            deals: true,
            activities: true,
          },
        },
      },
    });

    if (!company) {
      return NextResponse.json(
        { error: "Empresa não encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json(company);
  } catch (error) {
    console.error("Error fetching company:", error);
    return NextResponse.json(
      { error: "Erro ao buscar empresa" },
      { status: 500 }
    );
  }
}

// PUT /api/companies/[id] — Update a company
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.company.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Empresa não encontrada" },
        { status: 404 }
      );
    }

    const {
      name,
      domain,
      industry,
      size,
      revenue,
      phone,
      email,
      website,
      logo,
      address,
      city,
      state,
      zipCode,
      country,
      cnpj,
      description,
    } = body;

    const company = await prisma.company.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(domain !== undefined && { domain }),
        ...(industry !== undefined && { industry }),
        ...(size !== undefined && { size }),
        ...(revenue !== undefined && { revenue }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(website !== undefined && { website }),
        ...(logo !== undefined && { logo }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(state !== undefined && { state }),
        ...(zipCode !== undefined && { zipCode }),
        ...(country !== undefined && { country }),
        ...(cnpj !== undefined && { cnpj }),
        ...(description !== undefined && { description }),
      },
      include: {
        _count: {
          select: { contacts: true, leads: true, deals: true },
        },
      },
    });

    return NextResponse.json(company);
  } catch (error) {
    console.error("Error updating company:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar empresa" },
      { status: 500 }
    );
  }
}

// DELETE /api/companies/[id] — Delete a company
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.company.findUnique({
      where: { id },
      include: {
        _count: { select: { contacts: true, leads: true, deals: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Empresa não encontrada" },
        { status: 404 }
      );
    }

    // Warn if company has related records
    const totalRelated =
      existing._count.contacts + existing._count.leads + existing._count.deals;
    if (totalRelated > 0) {
      return NextResponse.json(
        {
          error: "Empresa possui registros relacionados. Remova-os antes de excluir.",
          relatedCounts: existing._count,
        },
        { status: 409 }
      );
    }

    await prisma.company.delete({ where: { id } });

    return NextResponse.json({ message: "Empresa excluída com sucesso" });
  } catch (error) {
    console.error("Error deleting company:", error);
    return NextResponse.json(
      { error: "Erro ao excluir empresa" },
      { status: 500 }
    );
  }
}
