import ineData from "../../data/ine_precos.json";
import type { CustoRange } from "./obras";

interface PrecoConcelho {
  concelho: string;
  distrito: string;
  precoMedianoM2: number;
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

const CONCELHOS: PrecoConcelho[] = ineData.concelhos;
const INDICE_CONCELHOS = new Map(CONCELHOS.map((c) => [normalizar(c.concelho), c]));

/**
 * Devolve o preço mediano €/m² para um concelho a partir do dataset INE
 * (ver data/ine_precos.json — dataset de exemplo no MVP).
 */
export function obterPrecoZona(concelho: string): PrecoConcelho | null {
  return INDICE_CONCELHOS.get(normalizar(concelho)) ?? null;
}

/** Ajuste ao valor de mercado consoante o estado de conservação médio (1-4) das divisões. */
const AJUSTE_POR_ESTADO: Record<number, number> = {
  1: 1.05,
  2: 1.0,
  3: 0.92,
  4: 0.82,
};

export interface EstimativaValorMercado {
  min: number;
  max: number;
  precoZonaM2: number | null;
  estadoMedio: number;
}

export function estimarValorMercado(params: {
  areaM2: number;
  concelho: string;
  estados: number[]; // estado (1-4) de cada divisão avaliada
  // Preço €/m² já pesquisado pela IA (ver anthropic.ts#pesquisarPrecoZona) — quando
  // presente, tem prioridade sobre o dataset INE estático, que passa a ser só fallback.
  precoZonaM2Override?: number | null;
}): EstimativaValorMercado {
  const { areaM2, concelho, estados, precoZonaM2Override } = params;
  const zona = obterPrecoZona(concelho);
  const estadoMedio = estados.length
    ? estados.reduce((a, b) => a + b, 0) / estados.length
    : 2;

  const precoZonaM2 = precoZonaM2Override ?? zona?.precoMedianoM2 ?? null;
  if (precoZonaM2 == null) {
    return { min: 0, max: 0, precoZonaM2: null, estadoMedio };
  }

  const estadoArredondado = Math.min(4, Math.max(1, Math.round(estadoMedio)));
  const ajuste = AJUSTE_POR_ESTADO[estadoArredondado];
  const base = areaM2 * precoZonaM2 * ajuste;

  return {
    min: Math.round(base * 0.95),
    max: Math.round(base * 1.05),
    precoZonaM2,
    estadoMedio,
  };
}

export interface CustoTotalReal {
  custoTotalRealMin: number;
  custoTotalRealMax: number;
  precoM2AposObras: number | null;
}

/**
 * "Custo total real" = preço de compra (ou, na falta deste, o valor estimado
 * de mercado) + custo estimado de obras. Ver secção 3.4 da spec de produto.
 */
export function calcularCustoTotalReal(params: {
  precoCompra?: number | null;
  valorEstimado: EstimativaValorMercado;
  custoObras: CustoRange;
  areaM2: number;
}): CustoTotalReal {
  const { precoCompra, valorEstimado, custoObras, areaM2 } = params;

  const baseMin = precoCompra ?? valorEstimado.min;
  const baseMax = precoCompra ?? valorEstimado.max;

  const custoTotalRealMin = baseMin + custoObras.min;
  const custoTotalRealMax = baseMax + custoObras.max;

  const precoM2AposObras = areaM2 > 0 ? Math.round(((custoTotalRealMin + custoTotalRealMax) / 2 / areaM2) * 100) / 100 : null;

  return { custoTotalRealMin, custoTotalRealMax, precoM2AposObras };
}
