import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { compararInputSchema } from "@/lib/schemas";
import { gerarConclusaoComparativa, temChaveAnthropicConfigurada } from "@/lib/anthropic";
import { LABELS as LABEL_ESTADO } from "@/components/EstadoBadge";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
  }

  const parsed = compararInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ erro: "Dados inválidos.", detalhes: parsed.error.flatten() }, { status: 400 });
  }

  const imoveis = await prisma.imovel.findMany({
    where: { id: { in: parsed.data.imovelIds } },
    include: { divisoes: true, avaliacoes: { orderBy: { criadoEm: "desc" }, take: 1 } },
  });

  if (imoveis.length !== parsed.data.imovelIds.length) {
    return NextResponse.json({ erro: "Um ou mais imóveis não foram encontrados." }, { status: 404 });
  }
  if (imoveis.some((i) => i.avaliacoes.length === 0)) {
    return NextResponse.json({ erro: "Um ou mais imóveis ainda não têm avaliação concluída." }, { status: 422 });
  }

  const linhas = imoveis.map((imovel) => {
    const avaliacao = imovel.avaliacoes[0];
    const estadoMedio = imovel.divisoes.length
      ? Math.round(imovel.divisoes.reduce((acc, d) => acc + d.estado, 0) / imovel.divisoes.length)
      : 2;

    return {
      imovelId: imovel.id,
      morada: imovel.morada,
      tipologia: imovel.tipologia,
      areaM2: imovel.areaM2,
      precoCompra: imovel.precoCompra,
      estadoGeral: LABEL_ESTADO[estadoMedio] ?? "Bom, cosmético",
      valorEstimadoMin: avaliacao.valorEstimadoMin,
      valorEstimadoMax: avaliacao.valorEstimadoMax,
      precoZonaM2: avaliacao.precoZonaM2,
      custoObrasMin: avaliacao.custoObrasMin,
      custoObrasMax: avaliacao.custoObrasMax,
      custoTotalRealMin: avaliacao.custoTotalRealMin,
      custoTotalRealMax: avaliacao.custoTotalRealMax,
      precoM2AposObras: avaliacao.precoM2AposObras,
    };
  });

  const conclusao = temChaveAnthropicConfigurada()
    ? await gerarConclusaoComparativa(
        linhas.map((l) => ({
          identificador: l.morada,
          precoCompra: l.precoCompra,
          custoTotalRealMin: l.custoTotalRealMin,
          custoTotalRealMax: l.custoTotalRealMax,
          precoM2AposObras: l.precoM2AposObras,
          estadoGeral: l.estadoGeral,
        })),
      )
    : "Modo de demonstração (sem ANTHROPIC_API_KEY configurada): esta seria a conclusão gerada pela IA, " +
      "recomendando o imóvel com melhor relação entre custo total real e valor, com justificação.";

  return NextResponse.json({ imoveis: linhas, conclusao });
}
