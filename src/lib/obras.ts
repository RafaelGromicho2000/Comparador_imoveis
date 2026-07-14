/**
 * Benchmarks de mercado português (2026) para custo de obras.
 * Usados tanto no prompt da IA de visão como no fallback de demonstração
 * (modo mock, quando não há ANTHROPIC_API_KEY configurada).
 */
export const BENCHMARKS_OBRAS_PT = {
  remodelacaoSuperficieM2: { min: 400, max: 700 },
  remodelacaoIntegralM2: { min: 800, max: 1600 },
  cozinhaCompleta: { min: 12000, max: 22000 },
  casaDeBanhoCompleta: { min: 6500, max: 14000 },
  margemImprevistosEdificioAntigo: { min: 0.1, max: 0.15 },
} as const;

export const IDADE_LIMITE_MARGEM_IMPREVISTOS = 30;

export function textoBenchmarksParaPrompt(): string {
  const b = BENCHMARKS_OBRAS_PT;
  return [
    `- Remodelação de superfície (pintura, pavimentos): ${b.remodelacaoSuperficieM2.min}€-${b.remodelacaoSuperficieM2.max}€/m²`,
    `- Remodelação integral (estrutura, canalização, acabamentos): ${b.remodelacaoIntegralM2.min}€-${b.remodelacaoIntegralM2.max}€/m²`,
    `- Cozinha completa (obra + mobiliário, qualidade intermédia): ${b.cozinhaCompleta.min}€-${b.cozinhaCompleta.max}€`,
    `- Casa de banho completa (qualidade intermédia): ${b.casaDeBanhoCompleta.min}€-${b.casaDeBanhoCompleta.max}€`,
  ].join("\n");
}

export interface CustoRange {
  min: number;
  max: number;
}

/**
 * Aplica a margem de imprevistos (+10% a +15%) quando o imóvel tem mais de
 * 30 anos. Se o ano de construção não for conhecido, não aplica margem.
 */
export function aplicarMargemImprevistos(custo: CustoRange, anoConstrucao?: number | null): CustoRange {
  if (!anoConstrucao) return custo;

  const idade = new Date().getFullYear() - anoConstrucao;
  if (idade < IDADE_LIMITE_MARGEM_IMPREVISTOS) return custo;

  const { min, max } = BENCHMARKS_OBRAS_PT.margemImprevistosEdificioAntigo;
  return {
    min: Math.round(custo.min * (1 + min)),
    max: Math.round(custo.max * (1 + max)),
  };
}

export function somarCustosDivisoes(divisoes: CustoRange[]): CustoRange {
  return divisoes.reduce(
    (acc, d) => ({ min: acc.min + d.min, max: acc.max + d.max }),
    { min: 0, max: 0 },
  );
}

/**
 * Gera uma avaliação de demonstração (determinística, sem chamar a API) para
 * permitir testar o fluxo completo antes de configurar a ANTHROPIC_API_KEY.
 */
export function gerarAvaliacaoDivisaoMock(nomeDivisao: string): {
  estado: number;
  sinaisDetetados: string[];
  custoEstimadoMin: number;
  custoEstimadoMax: number;
} {
  const nome = nomeDivisao.toLowerCase();
  if (nome.includes("cozinha")) {
    return {
      estado: 3,
      sinaisDetetados: ["móveis de cozinha datados", "eletrodomésticos antigos"],
      custoEstimadoMin: BENCHMARKS_OBRAS_PT.cozinhaCompleta.min,
      custoEstimadoMax: BENCHMARKS_OBRAS_PT.cozinhaCompleta.max,
    };
  }
  if (nome.includes("casa de banho") || nome.includes("wc")) {
    return {
      estado: 3,
      sinaisDetetados: ["azulejos antigos", "louça sanitária datada"],
      custoEstimadoMin: BENCHMARKS_OBRAS_PT.casaDeBanhoCompleta.min,
      custoEstimadoMax: BENCHMARKS_OBRAS_PT.casaDeBanhoCompleta.max,
    };
  }
  // Quartos, sala, outras divisões: assume remodelação de superfície ligeira
  // sobre uma área típica de referência (~14 m²) só para efeitos de demonstração.
  const areaReferencia = 14;
  return {
    estado: 2,
    sinaisDetetados: ["pintura desgastada", "pavimento a atualizar"],
    custoEstimadoMin: BENCHMARKS_OBRAS_PT.remodelacaoSuperficieM2.min * areaReferencia,
    custoEstimadoMax: BENCHMARKS_OBRAS_PT.remodelacaoSuperficieM2.max * areaReferencia,
  };
}
