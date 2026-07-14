import { z } from "zod";

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
// A imagem já é redimensionada e comprimida no browser (ver image-client.ts)
// antes do envio, pelo que uma foto real fica bem abaixo disto. Este limite
// existe para rejeitar chamadas diretas à API com payloads anormalmente
// grandes — não é o único controlo: o hosting/proxy à frente do Next.js deve
// também impor um limite de tamanho de pedido (ex: 10-15MB) antes disto.
const MAX_BASE64_LENGTH = 4_000_000; // ~3MB binário por foto
const MAX_FOTOS = 12;

export const fotoDivisaoSchema = z.object({
  nomeDivisao: z.string().trim().min(1).max(60),
  mediaType: z.enum(MEDIA_TYPES),
  base64: z.string().min(1).max(MAX_BASE64_LENGTH),
});

export const avaliarInputSchema = z.object({
  morada: z.string().trim().min(5).max(300),
  areaM2: z.coerce.number().positive().max(5000),
  tipologia: z.string().trim().min(1).max(20),
  precoCompra: z.coerce.number().positive().max(100_000_000).nullable().optional(),
  anoConstrucao: z.coerce.number().int().min(1800).max(new Date().getFullYear()).nullable().optional(),
  comparaveisLinks: z.array(z.string().trim().url()).max(10).optional().default([]),
  fotos: z.array(fotoDivisaoSchema).min(1).max(MAX_FOTOS),
});

export type AvaliarInput = z.infer<typeof avaliarInputSchema>;

export const compararInputSchema = z.object({
  imovelIds: z.array(z.string().cuid()).min(2).max(3),
});

export const leadInputSchema = z.object({
  imovelId: z.string().cuid(),
  consentimentoObras: z.boolean(),
  consentimentoAgencia: z.boolean(),
  nivelIntencao: z.enum(["PESQUISA", "ATIVO"]),
  emailContacto: z.string().trim().email(),
  telefoneContacto: z.string().trim().max(30).optional(),
  // Consentimento separado e explícito para partilha de morada exata (RGPD).
  // O servidor busca sempre a morada real do imóvel na BD quando esta flag é
  // true — nunca aceita a morada em texto livre vinda do cliente.
  autorizaMoradaExata: z.boolean().default(false),
  dadosObra: z
    .object({
      tipoObra: z.string().max(200).optional(),
      orcamentoMin: z.number().optional(),
      orcamentoMax: z.number().optional(),
    })
    .optional(),
  dadosAgencia: z
    .object({
      tipologia: z.string().max(20).optional(),
      orcamento: z.number().optional(),
    })
    .optional(),
});

export const b2bLoginSchema = z.object({
  email: z.string().trim().email(),
});

export const extrairAnuncioInputSchema = z.object({
  url: z.string().trim().url(),
});
