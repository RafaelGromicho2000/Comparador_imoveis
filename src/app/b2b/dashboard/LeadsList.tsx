"use client";

import { useState, useTransition } from "react";
import type { StatusLead } from "@prisma/client";
import type { listarLeadsParaParceiro } from "@/lib/leads";
import { avancarEstadoLead } from "../actions";

type Lead = Awaited<ReturnType<typeof listarLeadsParaParceiro>>[number];

const LABEL_ESTADO: Record<StatusLead, string> = {
  NOVO: "Novo",
  VENDIDO: "Por contactar",
  CONTACTADO: "Contactado",
  CONVERTIDO: "Convertido",
};

const COR_ESTADO: Record<StatusLead, string> = {
  NOVO: "var(--muted)",
  VENDIDO: "var(--accent)",
  CONTACTADO: "var(--estado-2)",
  CONVERTIDO: "var(--estado-1)",
};

const PROXIMO_ESTADO: Partial<Record<StatusLead, { alvo: StatusLead; rotulo: string }>> = {
  VENDIDO: { alvo: "CONTACTADO", rotulo: "Marcar como contactado" },
  CONTACTADO: { alvo: "CONVERTIDO", rotulo: "Marcar como convertido" },
};

const TABS: { chave: "TODOS" | StatusLead; rotulo: string }[] = [
  { chave: "TODOS", rotulo: "Todos" },
  { chave: "VENDIDO", rotulo: "Por contactar" },
  { chave: "CONTACTADO", rotulo: "Contactados" },
  { chave: "CONVERTIDO", rotulo: "Convertidos" },
];

function ehRecente(criadoEm: Date | string) {
  const horas = (Date.now() - new Date(criadoEm).getTime()) / (1000 * 60 * 60);
  return horas < 48;
}

export function LeadsList({ leads }: { leads: Lead[] }) {
  const [filtro, setFiltro] = useState<"TODOS" | StatusLead>("TODOS");
  const [aAtualizar, setAAtualizar] = useState<string | null>(null);
  const [, iniciarTransicao] = useTransition();

  const visiveis = filtro === "TODOS" ? leads : leads.filter((l) => l.status === filtro);

  function avancar(leadId: string, alvo: StatusLead) {
    setAAtualizar(leadId);
    iniciarTransicao(async () => {
      await avancarEstadoLead(leadId, alvo);
      setAAtualizar(null);
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.chave}
            type="button"
            onClick={() => setFiltro(tab.chave)}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              filtro === tab.chave
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]"
            }`}
          >
            {tab.rotulo}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <p className="mt-4 text-[var(--muted)]">Sem leads neste filtro.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {visiveis.map((lead) => {
            const proximo = PROXIMO_ESTADO[lead.status];
            const dadosExtra = (lead.dadosObra ?? lead.dadosAgencia) as
              | { tipoObra?: string; orcamentoMin?: number; orcamentoMax?: number; tipologia?: string; orcamento?: number }
              | null;

            return (
              <div key={lead.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{lead.zona}</span>
                    {ehRecente(lead.criadoEm) && lead.status === "VENDIDO" && (
                      <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs text-[var(--accent-ink)]">novo</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-xs"
                      style={{ borderColor: COR_ESTADO[lead.status], color: COR_ESTADO[lead.status] }}
                    >
                      {LABEL_ESTADO[lead.status]}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs ${
                        lead.nivelIntencao === "ATIVO"
                          ? "border-[var(--accent)] text-[var(--accent)]"
                          : "border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      {lead.nivelIntencao === "ATIVO" ? "Comparando ativamente" : "Só a pesquisar"}
                    </span>
                  </div>
                </div>

                <p className="mt-1 text-[var(--muted)]">
                  {lead.imovel.tipologia} · {lead.imovel.areaM2} m² · {lead.imovel.concelho}
                </p>
                {lead.moradaCompleta && <p className="mt-1">Morada exata: {lead.moradaCompleta}</p>}

                {dadosExtra && (dadosExtra.tipoObra || dadosExtra.orcamentoMin || dadosExtra.orcamento) && (
                  <p className="mt-1 text-[var(--muted)]">
                    {dadosExtra.tipoObra && <>Obra pretendida: {dadosExtra.tipoObra}. </>}
                    {dadosExtra.orcamentoMin != null && dadosExtra.orcamentoMax != null && (
                      <>Orçamento indicado: {dadosExtra.orcamentoMin}€–{dadosExtra.orcamentoMax}€.</>
                    )}
                    {dadosExtra.orcamento != null && <>Orçamento indicado: {dadosExtra.orcamento}€.</>}
                  </p>
                )}

                <p className="mt-1">
                  Contacto: <a href={`mailto:${lead.emailContacto}`} className="text-[var(--accent)]">{lead.emailContacto}</a>
                  {lead.telefoneContacto && ` · ${lead.telefoneContacto}`}
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[var(--muted)]">
                    Recebido em {new Date(lead.criadoEm).toLocaleDateString("pt-PT")}
                  </p>
                  {proximo && (
                    <button
                      type="button"
                      disabled={aAtualizar === lead.id}
                      onClick={() => avancar(lead.id, proximo.alvo)}
                      className="rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] disabled:opacity-50"
                    >
                      {aAtualizar === lead.id ? "A atualizar…" : proximo.rotulo}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
