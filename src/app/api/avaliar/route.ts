import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { geocodeMorada } from "@/lib/geocode";
import { avaliarFotosDivisoes, pesquisarPrecoZona, temChaveAnthropicConfigurada } from "@/lib/anthropic";
import { aplicarMargemImprevistos, gerarAvaliacaoDivisaoMock, somarCustosDivisoes } from "@/lib/obras";
import { estimarValorMercado, calcularCustoTotalReal } from "@/lib/valuation";
import { avaliarInputSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
  }

  const parsed = avaliarInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ erro: "Dados inválidos.", detalhes: parsed.error.flatten() }, { status: 400 });
  }
  const input = parsed.data;

  let localizacao;
  try {
    localizacao = await geocodeMorada(input.morada);
  } catch {
    return NextResponse.json({ erro: "Não foi possível geocodificar a morada. Tenta novamente." }, { status: 502 });
  }
  if (!localizacao) {
    return NextResponse.json(
      { erro: "Morada não encontrada. Verifica se está completa (rua, número, cidade)." },
      { status: 422 },
    );
  }

  const usaModoDemo = !temChaveAnthropicConfigurada();

  let avaliacaoIA;
  let precoZonaPesquisado = null as Awaited<ReturnType<typeof pesquisarPrecoZona>>;
  if (usaModoDemo) {
    avaliacaoIA = {
      divisoes: input.fotos.map((foto) => ({ nome: foto.nomeDivisao, ...gerarAvaliacaoDivisaoMock(foto.nomeDivisao) })),
      custoTotalMin: 0,
      custoTotalMax: 0,
    };
  } else {
    [avaliacaoIA, precoZonaPesquisado] = await Promise.all([
      avaliarFotosDivisoes(input.fotos, localizacao.concelho),
      pesquisarPrecoZona(localizacao.concelho, localizacao.freguesia),
    ]);
  }

  const custoObrasBruto = somarCustosDivisoes(
    avaliacaoIA.divisoes.map((d) => ({ min: d.custoEstimadoMin, max: d.custoEstimadoMax })),
  );
  const custoObras = aplicarMargemImprevistos(custoObrasBruto, input.anoConstrucao);

  const valorEstimado = estimarValorMercado({
    areaM2: input.areaM2,
    concelho: localizacao.concelho,
    estados: avaliacaoIA.divisoes.map((d) => d.estado),
    precoZonaM2Override: precoZonaPesquisado?.precoMedianoM2 ?? null,
  });

  const custoTotalReal = calcularCustoTotalReal({
    precoCompra: input.precoCompra ?? null,
    valorEstimado,
    custoObras,
    areaM2: input.areaM2,
  });

  const imovel = await prisma.imovel.create({
    data: {
      morada: localizacao.moradaFormatada,
      freguesia: localizacao.freguesia,
      concelho: localizacao.concelho,
      latitude: localizacao.latitude,
      longitude: localizacao.longitude,
      areaM2: input.areaM2,
      tipologia: input.tipologia,
      precoCompra: input.precoCompra ?? null,
      anoConstrucao: input.anoConstrucao ?? null,
      comparaveisLinks: input.comparaveisLinks,
      divisoes: {
        create: avaliacaoIA.divisoes.map((d) => ({
          nome: d.nome,
          estado: d.estado,
          sinaisDetetados: d.sinaisDetetados,
          custoEstimadoMin: d.custoEstimadoMin,
          custoEstimadoMax: d.custoEstimadoMax,
        })),
      },
      avaliacoes: {
        create: {
          precoZonaM2: valorEstimado.precoZonaM2,
          fontesPrecoZona: precoZonaPesquisado?.fontes ?? [],
          valorEstimadoMin: valorEstimado.min,
          valorEstimadoMax: valorEstimado.max,
          custoObrasMin: custoObras.min,
          custoObrasMax: custoObras.max,
          custoTotalRealMin: custoTotalReal.custoTotalRealMin,
          custoTotalRealMax: custoTotalReal.custoTotalRealMax,
          precoM2AposObras: custoTotalReal.precoM2AposObras,
        },
      },
    },
    select: { id: true },
  });

  return NextResponse.json({ imovelId: imovel.id, modoDemo: usaModoDemo }, { status: 201 });
}
