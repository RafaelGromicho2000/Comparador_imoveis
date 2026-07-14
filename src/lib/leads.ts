import { prisma } from "./db";
import type { NivelIntencao, Prisma, StatusLead, TipoLead } from "@prisma/client";

const MAX_PARCEIROS_POR_LEAD = 3;

export interface CriarLeadInput {
  imovelId: string;
  utilizadorId?: string | null;
  tipo: TipoLead;
  consentimentoDado: boolean;
  nivelIntencao: NivelIntencao;
  zona: string;
  moradaCompleta?: string | null;
  emailContacto: string;
  telefoneContacto?: string | null;
  dadosObra?: Prisma.InputJsonValue | null;
  dadosAgencia?: Prisma.InputJsonValue | null;
}

/**
 * Cria um lead respeitando as regras de consentimento por finalidade (RGPD):
 * - opt-in explícito e separado por finalidade (nunca genérico);
 * - timestamp + versão dos termos aceites, para auditoria;
 * - morada exata só é guardada se o consentimento for dado (contacto direto);
 *   sem isso, só a zona (freguesia/concelho) fica disponível.
 */
export async function criarLead(input: CriarLeadInput) {
  if (!input.consentimentoDado) {
    // Nunca criar um registo de lead sem consentimento explícito para essa finalidade.
    return null;
  }

  return prisma.lead.create({
    data: {
      imovelId: input.imovelId,
      utilizadorId: input.utilizadorId ?? null,
      tipo: input.tipo,
      consentimentoDado: true,
      consentimentoTimestamp: new Date(),
      consentimentoVersaoTermos: process.env.CONSENT_TERMS_VERSION ?? "1.0",
      nivelIntencao: input.nivelIntencao,
      zona: input.zona,
      moradaCompleta: input.moradaCompleta ?? null,
      emailContacto: input.emailContacto,
      telefoneContacto: input.telefoneContacto ?? null,
      dadosObra: input.dadosObra ?? undefined,
      dadosAgencia: input.dadosAgencia ?? undefined,
    },
  });
}

/**
 * Distribui um lead pelos parceiros ativos na zona (limitado a
 * MAX_PARCEIROS_POR_LEAD, para não fazer spam ao consumidor).
 */
export async function distribuirLeadPorParceiros(leadId: string) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead || lead.vendidoA.length >= MAX_PARCEIROS_POR_LEAD) return lead;

  const tipoParceiro = lead.tipo; // TipoLead e TipoParceiro partilham os mesmos valores (OBRAS | AGENCIA)
  const parceirosElegiveis = await prisma.parceiro.findMany({
    where: {
      ativo: true,
      tipo: tipoParceiro,
      zonas: { has: lead.zona },
      NOT: { id: { in: lead.vendidoA } },
    },
    take: MAX_PARCEIROS_POR_LEAD - lead.vendidoA.length,
  });

  if (parceirosElegiveis.length === 0) return lead;

  return prisma.lead.update({
    where: { id: leadId },
    data: {
      vendidoA: { push: parceirosElegiveis.map((p) => p.id) },
      status: "VENDIDO",
    },
  });
}

const TRANSICOES_PERMITIDAS: Record<StatusLead, StatusLead[]> = {
  NOVO: [],
  VENDIDO: ["CONTACTADO"],
  CONTACTADO: ["CONVERTIDO"],
  CONVERTIDO: [],
};

/**
 * Avança o estado de um lead (ex: VENDIDO -> CONTACTADO -> CONVERTIDO), só se o
 * lead pertencer mesmo ao parceiro (está em `vendidoA`) e a transição for válida
 * — impede um parceiro reportar progresso em leads de outro, ou saltar passos.
 */
export async function atualizarStatusLead(leadId: string, parceiroId: string, novoStatus: StatusLead) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead || !lead.vendidoA.includes(parceiroId)) return null;
  if (!TRANSICOES_PERMITIDAS[lead.status].includes(novoStatus)) return null;

  return prisma.lead.update({ where: { id: leadId }, data: { status: novoStatus } });
}

/** Lista os leads disponíveis para um parceiro (pela sua zona e tipo), sem morada exata até haver contacto aceite pelo utilizador. */
export async function listarLeadsParaParceiro(parceiroId: string) {
  const parceiro = await prisma.parceiro.findUnique({ where: { id: parceiroId } });
  if (!parceiro) return [];

  return prisma.lead.findMany({
    where: {
      tipo: parceiro.tipo,
      zona: { in: parceiro.zonas },
      vendidoA: { has: parceiro.id },
    },
    orderBy: { criadoEm: "desc" },
    include: { imovel: { select: { tipologia: true, areaM2: true, concelho: true } } },
  });
}
