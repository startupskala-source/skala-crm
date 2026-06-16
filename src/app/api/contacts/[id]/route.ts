import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { id: string };
}

// GET /api/contacts/[id] — Get a single contact with relations
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const contact = await prisma.contact.findUnique({
      where: { id },
      include: {
        company: true,
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        leads: {
          include: {
            stage: { select: { id: true, name: true, color: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        deals: {
          include: {
            stage: { select: { id: true, name: true, color: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        activities: {
          orderBy: { date: "desc" },
          take: 10,
        },
        contactNotes: {
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        tags: {
          include: { tag: true },
        },
        emails: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        _count: {
          select: {
            leads: true,
            deals: true,
            activities: true,
            contactNotes: true,
            emails: true,
          },
        },
      },
    });

    if (!contact) {
      return NextResponse.json(
        { error: "Contato não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(contact);
  } catch (error) {
    console.error("Error fetching contact:", error);
    return NextResponse.json(
      { error: "Erro ao buscar contato" },
      { status: 500 }
    );
  }
}

// PUT /api/contacts/[id] — Update a contact
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Check if contact exists
    const existing = await prisma.contact.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Contato não encontrado" },
        { status: 404 }
      );
    }

    const {
      name,
      email,
      phone,
      mobile,
      position,
      department,
      avatar,
      address,
      city,
      state,
      zipCode,
      country,
      source,
      status,
      notes,
      companyId,
      tagIds,
    } = body;

    // If tagIds provided, replace all tags
    if (tagIds !== undefined) {
      await prisma.tagOnContact.deleteMany({ where: { contactId: id } });
    }

    const contact = await prisma.contact.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(mobile !== undefined && { mobile }),
        ...(position !== undefined && { position }),
        ...(department !== undefined && { department }),
        ...(avatar !== undefined && { avatar }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(state !== undefined && { state }),
        ...(zipCode !== undefined && { zipCode }),
        ...(country !== undefined && { country }),
        ...(source !== undefined && { source }),
        ...(status !== undefined && { status }),
        ...(notes !== undefined && { notes }),
        ...(companyId !== undefined && { companyId }),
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
        company: {
          select: { id: true, name: true },
        },
        tags: {
          include: { tag: true },
        },
      },
    });

    return NextResponse.json(contact);
  } catch (error) {
    console.error("Error updating contact:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar contato" },
      { status: 500 }
    );
  }
}

// DELETE /api/contacts/[id] — Delete a contact
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.contact.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Contato não encontrado" },
        { status: 404 }
      );
    }

    await prisma.contact.delete({ where: { id } });

    return NextResponse.json({ message: "Contato excluído com sucesso" });
  } catch (error) {
    console.error("Error deleting contact:", error);
    return NextResponse.json(
      { error: "Erro ao excluir contato" },
      { status: 500 }
    );
  }
}
