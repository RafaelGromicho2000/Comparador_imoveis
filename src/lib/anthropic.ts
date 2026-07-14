import Anthropic from "@anthropic-ai/sdk";
import { textoBenchmarksParaPrompt } from "./obras";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export function temChaveAnthropicConfigurada(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5";

const WEB_SEARCH_TOOL: Anthropic.WebSearchTool20250305 = {
  type: "web_search_20250305",
  name: "web_search",
  max_uses: 4,
  user_location: { type: "approximate", country: "PT" },
};

/**
 * Chama o Claude com acesso a pesquisa web + uma ferramenta de resultado estruturado.
 * A IA pode pesquisar livremente (tool_choice "auto"), mas o resultado final tem de
 * vir sempre da ferramenta fornecida — se a primeira resposta terminar sem a chamar
 * (ex: só devolveu texto depois de pesquisar), força-se uma segunda chamada com
 * tool_choice fixo nessa ferramenta, reaproveitando a pesquisa já feita.
 */
async function completarComPesquisaEFerramenta<T>(params: {
  system: string;
  mensagens: Anthropic.MessageParam[];
  ferramenta: Anthropic.Tool;
}): Promise<T> {
  const anthropic = getClient();
  const tools: Anthropic.ToolUnion[] = [WEB_SEARCH_TOOL, params.ferramenta];

  const encontrarFerramenta = (resposta: Anthropic.Message) =>
    resposta.content.find(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use" && b.name === params.ferramenta.name,
    );

  const primeira = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: params.system,
    tools,
    tool_choice: { type: "auto" },
    messages: params.mensagens,
  });

  let toolUse = encontrarFerramenta(primeira);
  if (toolUse) return toolUse.input as T;

  const segunda = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: params.system,
    tools,
    tool_choice: { type: "tool", name: params.ferramenta.name },
    messages: [
      ...params.mensagens,
      { role: "assistant", content: primeira.content as unknown as Anthropic.ContentBlockParam[] },
      { role: "user", content: "Regista agora o resultado final através da ferramenta, com base na pesquisa já feita." },
    ],
  });

  toolUse = encontrarFerramenta(segunda);
  if (!toolUse) throw new Error("A IA não devolveu um resultado estruturado após a pesquisa.");
  return toolUse.input as T;
}

export interface FotoDivisao {
  nomeDivisao: string;
  base64: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
}

export interface AvaliacaoDivisaoIA {
  nome: string;
  estado: number; // 1-4
  sinaisDetetados: string[];
  custoEstimadoMin: number;
  custoEstimadoMax: number;
}

export interface RespostaAvaliacaoIA {
  divisoes: AvaliacaoDivisaoIA[];
  custoTotalMin: number;
  custoTotalMax: number;
}

const SYSTEM_PROMPT = `És um avaliador imobiliário experiente em Portugal. Analisa as fotos fornecidas de cada divisão de um imóvel e classifica o estado de conservação numa escala de 1 a 4:

1 = Novo/recente — acabamentos modernos, sem desgaste, sem intervenção necessária.
2 = Bom, cosmético — desgaste ligeiro, estilo datado mas funcional; pintura/pavimento a atualizar.
3 = Desatualizado — renovação parcial necessária; azulejos antigos, móveis de cozinha datados, canalização visível mas funcional.
4 = Degradado — renovação integral necessária; humidade/infiltrações, fios elétricos expostos, canalização degradada, janelas de madeira antigas.

Baseia a classificação em sinais visuais concretos: humidade, azulejos antigos, canalização à vista, fios elétricos expostos, tipo de janelas, estado dos acabamentos, eletrodomésticos e mobiliário fixo.

Para cada divisão, estima o custo de obras necessário em euros (intervalo min-max), usando estes benchmarks de mercado português (2026):
${textoBenchmarksParaPrompt()}

Antes de decidires os custos, podes usar a pesquisa web para confirmar ou ajustar estes benchmarks à zona do imóvel (materiais e mão de obra variam por região) — prioriza fontes fiáveis (INE, associações do setor, plataformas de orçamentos de obras em Portugal como Habitissimo ou ORCA). Só pesquisa se achares que traz informação melhor que os benchmarks acima; não é obrigatório.

Sê consistente: usa sempre os mesmos critérios de ancoragem visual para o mesmo nível de estado, independentemente da ordem das fotos. Depois de decidires (com ou sem pesquisa), tens de terminar sempre chamando a ferramenta "registar_avaliacao_divisoes" com o resultado — nunca em texto livre.`;

const AVALIACAO_TOOL: Anthropic.Tool = {
  name: "registar_avaliacao_divisoes",
  description: "Regista a avaliação de estado de conservação e custo de obras para cada divisão fotografada.",
  input_schema: {
    type: "object",
    properties: {
      divisoes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            nome: { type: "string", description: "Nome da divisão, ex: cozinha, casa de banho, quarto 1" },
            estado: { type: "integer", minimum: 1, maximum: 4, description: "1=novo, 2=bom/cosmético, 3=desatualizado, 4=degradado" },
            sinaisDetetados: {
              type: "array",
              items: { type: "string" },
              description: "Lista curta de sinais visuais concretos observados",
            },
            custoEstimadoMin: { type: "number", description: "Custo mínimo estimado de obras para esta divisão, em euros" },
            custoEstimadoMax: { type: "number", description: "Custo máximo estimado de obras para esta divisão, em euros" },
          },
          required: ["nome", "estado", "sinaisDetetados", "custoEstimadoMin", "custoEstimadoMax"],
        },
      },
    },
    required: ["divisoes"],
  },
};

/** Chama o Claude com visão (e pesquisa web opcional) para avaliar o estado e custo de obras por divisão. */
export async function avaliarFotosDivisoes(fotos: FotoDivisao[], zona?: string | null): Promise<RespostaAvaliacaoIA> {
  if (fotos.length === 0) {
    return { divisoes: [], custoTotalMin: 0, custoTotalMax: 0 };
  }

  const conteudo: Anthropic.ContentBlockParam[] = fotos.flatMap((foto) => [
    {
      type: "image" as const,
      source: { type: "base64" as const, media_type: foto.mediaType, data: foto.base64 },
    },
    { type: "text" as const, text: `A foto acima é da divisão: "${foto.nomeDivisao}".` },
  ]);
  conteudo.push({
    type: "text",
    text: "Avalia todas as divisões acima e regista o resultado através da ferramenta fornecida.",
  });

  const system = zona ? `${SYSTEM_PROMPT}\n\nZona do imóvel: ${zona}, Portugal.` : SYSTEM_PROMPT;

  const input = await completarComPesquisaEFerramenta<{ divisoes: AvaliacaoDivisaoIA[] }>({
    system,
    mensagens: [{ role: "user", content: conteudo }],
    ferramenta: AVALIACAO_TOOL,
  });
  const divisoes = input.divisoes ?? [];
  const custoTotalMin = divisoes.reduce((acc, d) => acc + d.custoEstimadoMin, 0);
  const custoTotalMax = divisoes.reduce((acc, d) => acc + d.custoEstimadoMax, 0);

  return { divisoes, custoTotalMin, custoTotalMax };
}

const PRECO_ZONA_TOOL: Anthropic.Tool = {
  name: "registar_preco_zona",
  description: "Regista o preço mediano de mercado (€/m²) de habitação numa zona de Portugal, com as fontes usadas na pesquisa.",
  input_schema: {
    type: "object",
    properties: {
      precoMedianoM2: { type: "number", description: "Preço mediano estimado em euros por metro quadrado" },
      fontes: {
        type: "array",
        items: { type: "string" },
        description: "Fontes usadas para a estimativa (nome da fonte, e URL se disponível), 1 a 4 itens",
      },
    },
    required: ["precoMedianoM2", "fontes"],
  },
};

export interface PrecoZonaPesquisado {
  precoMedianoM2: number;
  fontes: string[];
}

/**
 * Pesquisa na web o preço mediano €/m² de uma zona (concelho/freguesia) para
 * complementar ou substituir o dataset INE estático (ver data/ine_precos.json).
 * Devolve `null` em qualquer falha, para o chamador poder usar o fallback estático.
 */
export async function pesquisarPrecoZona(concelho: string, freguesia?: string | null): Promise<PrecoZonaPesquisado | null> {
  if (!temChaveAnthropicConfigurada()) return null;

  const localizacaoTexto = freguesia ? `${freguesia}, ${concelho}, Portugal` : `${concelho}, Portugal`;
  const system = `És um analista de mercado imobiliário em Portugal. A tua tarefa é pesquisar na web o preço mediano de venda por m² de habitação (apartamentos e moradias) em "${localizacaoTexto}", usando fontes fiáveis e o mais recentes possível (ex: INE, Idealista, Imovirtual, Confidencial Imobiliário). Usa 2 a 4 fontes quando possível; se os valores variarem, faz uma estimativa mediana razoável. Termina sempre chamando a ferramenta "registar_preco_zona" com o resultado — nunca em texto livre.`;

  try {
    const resultado = await completarComPesquisaEFerramenta<PrecoZonaPesquisado>({
      system,
      mensagens: [{ role: "user", content: `Qual o preço mediano de venda por m² em ${localizacaoTexto}?` }],
      ferramenta: PRECO_ZONA_TOOL,
    });
    if (!resultado.precoMedianoM2 || resultado.precoMedianoM2 <= 0) return null;
    return { precoMedianoM2: resultado.precoMedianoM2, fontes: resultado.fontes ?? [] };
  } catch {
    return null;
  }
}

/** Gera o texto de conclusão do relatório comparativo entre 2-3 imóveis. */
export async function gerarConclusaoComparativa(imoveis: {
  identificador: string;
  precoCompra: number | null;
  custoTotalRealMin: number;
  custoTotalRealMax: number;
  precoM2AposObras: number | null;
  estadoGeral: string;
}[]): Promise<string> {
  const anthropic = getClient();

  const resumo = imoveis
    .map(
      (i, idx) =>
        `Imóvel ${idx + 1} (${i.identificador}): preço de compra ${i.precoCompra ?? "desconhecido"}€, ` +
        `estado geral ${i.estadoGeral}, custo total real estimado entre ${i.custoTotalRealMin}€ e ${i.custoTotalRealMax}€, ` +
        `preço/m² após obras ${i.precoM2AposObras ?? "n/d"}€.`,
    )
    .join("\n");

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system:
      "És um consultor imobiliário em Portugal. Com base nos dados fornecidos sobre 2-3 imóveis, escreve uma " +
      "conclusão curta (3-5 frases) em português europeu, recomendando a opção com melhor relação custo total " +
      "real / valor, com justificação explícita e linguagem calibrada (evita certezas absolutas; é uma estimativa).",
    messages: [{ role: "user", content: resumo }],
  });

  const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  return textBlock?.text ?? "";
}
