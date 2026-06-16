import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/companies — List companies with search, filter, pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const industry = searchParams.get("industry");
    const size = searchParams.get("size");
    const city = searchParams.get("city");
    const state = searchParams.get("state");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10")));
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const where: Record<string, unknown> = {};

    // Search by name, email, cnpj, or domain
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { cnpj: { contains: search, mode: "insensitive" } },
        { domain: { contains: search, mode: "insensitive" } },
      ];
    }

    if (industry) {
      where.industry = { contains: industry, mode: "insensitive" };
    }

    if (size) {
      where.size = size;
    }

    if (city) {
      where.city = { contains: city, mode: "insensitive" };
    }

    if (state) {
      where.state = { contains: state, mode: "insensitive" };
    }

    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: {
          _count: {
            select: { contacts: true, leads: true, deals: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.company.count({ where }),
    ]);

    return NextResponse.json({
      data: companies,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching companies:", error);
    return NextResponse.json(
      { error: "Erro ao buscar empresas" },
      { status: 500 }
    );
  }
}

// POST /api/companies — Create a new company
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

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
      userId,
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: "O campo 'name' é obrigatório" },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json(
        { error: "O campo 'userId' é obrigatório" },
        { status: 400 }
      );
    }

    const company = await prisma.company.create({
      data: {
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
        userId,
      },
      include: {
        _count: {
          select: { contacts: true, leads: true, deals: true },
        },
      },
    });

    return NextResponse.json(company, { status: 201 });
  } catch (error) {
    console.error("Error creating company:", error);
    return NextResponse.json(
      { error: "Erro ao criar empresa" },
      { status: 500 }
    );
  }
}
