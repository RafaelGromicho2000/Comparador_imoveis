import * as cheerio from "cheerio";

// Portais imobiliários portugueses conhecidos — restringe o fetch do servidor a
// estes domínios para evitar SSRF (o servidor nunca deve poder ser instruído a
// pedir URLs arbitrários, incluindo endereços internos/privados).
const DOMINIOS_PERMITIDOS = [
  "idealista.pt",
  "imovirtual.com",
  "casa.sapo.pt",
  "remax.pt",
  "era.pt",
  "olx.pt",
  "supercasa.pt",
  "kwportugal.pt",
];

const TIMEOUT_MS = 8000;
const MAX_HTML_LENGTH = 3_000_000; // ~3MB — suficiente para o <head>, evita downloads enormes

export interface DadosExtraidos {
  morada: string | null;
  areaM2: number | null;
  tipologia: string | null;
  precoCompra: number | null;
  tituloOriginal: string | null;
}

export class UrlNaoSuportadaError extends Error {}

function dominioPermitido(url: URL): boolean {
  return DOMINIOS_PERMITIDOS.some((d) => url.hostname === d || url.hostname.endsWith(`.${d}`));
}

/** Lê JSON-LD do tipo schema.org relevante para imóveis (Residence/Product/RealEstateListing/Offer aninhada). */
function extrairDeJsonLd($: cheerio.CheerioAPI): Partial<DadosExtraidos> {
  const resultado: Partial<DadosExtraidos> = {};

  $('script[type="application/ld+json"]').each((_, el) => {
    let dados: unknown;
    try {
      dados = JSON.parse($(el).text());
    } catch {
      return;
    }
    const itens = Array.isArray(dados) ? dados : [dados];

    for (const item of itens) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;

      const endereco = obj.address as Record<string, unknown> | undefined;
      if (endereco && typeof endereco === "object" && !resultado.morada) {
        const rua = typeof endereco.streetAddress === "string" ? endereco.streetAddress : "";
        const localidade = typeof endereco.addressLocality === "string" ? endereco.addressLocality : "";
        const junto = [rua, localidade].filter(Boolean).join(", ");
        if (junto) resultado.morada = junto;
      }

      const area = obj.floorSize as Record<string, unknown> | undefined;
      if (area && typeof area === "object" && !resultado.areaM2) {
        const valor = Number(area.value);
        if (Number.isFinite(valor) && valor > 0) resultado.areaM2 = valor;
      }

      const ofertas = obj.offers as Record<string, unknown> | undefined;
      if (ofertas && typeof ofertas === "object" && !resultado.precoCompra) {
        const preco = Number(ofertas.price);
        if (Number.isFinite(preco) && preco > 0) resultado.precoCompra = preco;
      }
    }
  });

  return resultado;
}

/** Heurísticas sobre o texto do título/descrição (og:title, og:description) — a maioria dos portais PT
 * embebe tipologia, área, preço e morada diretamente no título/descrição do anúncio. */
function extrairDeTexto(texto: string): Partial<DadosExtraidos> {
  const resultado: Partial<DadosExtraidos> = {};

  const tipologiaMatch = texto.match(/\bT[0-6](\+|\b)/i);
  if (tipologiaMatch) resultado.tipologia = tipologiaMatch[0].toUpperCase();

  // Nota: não usar \b a seguir a "m²" — "²" não é um caractere \w em JS, por isso um
  // \b nessa posição falha sempre que o próximo caractere também não é \w (ex: espaço).
  const areaMatch = texto.match(/(\d{2,4})\s?m(?:2|²)(?![a-zA-Z0-9])/i);
  if (areaMatch) resultado.areaM2 = Number(areaMatch[1]);

  const precoMatch = texto.match(/(\d{1,3}(?:[.\s]\d{3})+)\s?€|€\s?(\d{1,3}(?:[.\s]\d{3})+)/);
  if (precoMatch) {
    const bruto = (precoMatch[1] ?? precoMatch[2]).replace(/[.\s]/g, "");
    const valor = Number(bruto);
    if (Number.isFinite(valor) && valor > 0) resultado.precoCompra = valor;
  }

  // "...apartamento para venda com T2 em <morada>, por 185 000 €..."
  const moradaDescricao = texto.match(/\bem\s+(.+?),\s*por\s+\d/i);
  if (moradaDescricao) resultado.morada = moradaDescricao[1].trim();

  return resultado;
}

/** "T2, apartamento para comprar - <morada> - 19202701 • www.site.pt" — formato comum de og:title. */
function extrairMoradaDeTitulo(titulo: string): string | null {
  const match = titulo.match(/-\s*([^-]+?)\s*-\s*\d+/);
  return match ? match[1].trim() : null;
}

export async function extrairDadosDoAnuncio(urlTexto: string): Promise<DadosExtraidos> {
  let url: URL;
  try {
    url = new URL(urlTexto);
  } catch {
    throw new UrlNaoSuportadaError("URL inválido.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new UrlNaoSuportadaError("URL inválido.");
  }
  if (!dominioPermitido(url)) {
    throw new UrlNaoSuportadaError(
      "Portal não suportado. Suportamos Idealista, Imovirtual, Casa Sapo, Remax, ERA, OLX, Supercasa e KW Portugal.",
    );
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      signal: controlador.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; QuantoValeBot/0.1; +https://quantovale.pt)" },
      redirect: "follow",
    });
  } finally {
    clearTimeout(temporizador);
  }
  if (!resposta.ok) {
    throw new UrlNaoSuportadaError("Não foi possível aceder a esse anúncio.");
  }

  const html = (await resposta.text()).slice(0, MAX_HTML_LENGTH);
  const $ = cheerio.load(html);

  const ogTitulo = $('meta[property="og:title"]').attr("content") ?? $("title").text() ?? "";
  const ogDescricao = $('meta[property="og:description"]').attr("content") ?? "";

  const doJsonLd = extrairDeJsonLd($);
  const doTexto = extrairDeTexto(`${ogTitulo} ${ogDescricao}`);

  return {
    morada: doJsonLd.morada ?? doTexto.morada ?? extrairMoradaDeTitulo(ogTitulo) ?? null,
    areaM2: doJsonLd.areaM2 ?? doTexto.areaM2 ?? null,
    tipologia: doJsonLd.tipologia ?? doTexto.tipologia ?? null,
    precoCompra: doJsonLd.precoCompra ?? doTexto.precoCompra ?? null,
    tituloOriginal: ogTitulo || null,
  };
}
