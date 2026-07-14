import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const imovel = await prisma.imovel.findUnique({
    where: { id },
    include: {
      divisoes: true,
      avaliacoes: { orderBy: { criadoEm: "desc" }, take: 1 },
    },
  });

  if (!imovel) {
    return NextResponse.json({ erro: "Imóvel não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ imovel });
}
