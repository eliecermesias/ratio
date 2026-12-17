import { NextResponse } from "next/server";
import { isPlatformOperator, requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const userId = await requireUser();
    if (!(await isPlatformOperator(userId))) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    if (query.length < 2) return NextResponse.json({ institutions: [] });

    const institutions = await prisma.institution.findMany({
      where: {
        isEnabled: true,
        officialStatus: "ACTIVE",
        OR: [
          { officialName: { contains: query, mode: "insensitive" } },
          { localNameOverride: { contains: query, mode: "insensitive" } },
          { municipalityName: { contains: query, mode: "insensitive" } },
          { sniesCode: { contains: query, mode: "insensitive" } },
        ],
      },
      select: { id: true, officialName: true, localNameOverride: true, municipalityName: true },
      orderBy: { officialName: "asc" },
      take: 20,
    });

    return NextResponse.json({
      institutions: institutions.map((institution) => ({
        id: institution.id,
        name: institution.localNameOverride ?? institution.officialName,
        municipalityName: institution.municipalityName,
      })),
    });
  } catch {
    return NextResponse.json({ error: "No fue posible consultar las IES." }, { status: 401 });
  }
}
