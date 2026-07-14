"use client";

import { useState } from "react";

export function LeadConsentForm({
  imovelId,
  nivelIntencaoPadrao = "PESQUISA",
}: {
  imovelId: string;
  nivelIntencaoPadrao?: "PESQUISA" | "ATIVO";
}) {
  const [consentimentoObras, setConsentimentoObras] = useState(false);
  const [consentimentoAgencia, setConsentimentoAgencia] = useState(false);
  const [autorizaMoradaExata, setAutorizaMoradaExata] = useState(false);
  const [emailContacto, setEmailContacto] = useState("");
  const [telefoneContacto, setTelefoneContacto] = useState("");
  const [estado, setEstado] = useState<"idle" | "a-enviar" | "enviado" | "erro">("idle");
  const [erroMensagem, setErroMensagem] = useState<string | null>(null);

  const pedeContacto = consentimentoObras || consentimentoAgencia;
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailContacto);

  async function enviar() {
    if (!pedeContacto) {
      setErroMensagem("Escolhe pelo menos uma opção acima.");
      setEstado("erro");
      return;
    }
    if (!emailValido) {
      setErroMensagem("Indica um email válido para os parceiros te poderem contactar.");
      setEstado("erro");
      return;
    }
    setEstado("a-enviar");
    try {
      const resposta = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imovelId,
          consentimentoObras,
          consentimentoAgencia,
          nivelIntencao: nivelIntencaoPadrao,
          autorizaMoradaExata,
          emailContacto,
          telefoneContacto: telefoneContacto || undefined,
        }),
      });
      setEstado(resposta.ok ? "enviado" : "erro");
      if (!resposta.ok) setErroMensagem("Não foi possível enviar. Tenta novamente.");
    } catch {
      setErroMensagem("Não foi possível enviar. Tenta novamente.");
      setEstado("erro");
    }
  }

  if (estado === "enviado") {
    return (
      <p className="mt-4 rounded-lg border border-[var(--estado-1)] bg-[var(--estado-1)]/10 px-4 py-3 text-sm">
        Obrigado! Os parceiros escolhidos vão receber o teu pedido em breve.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={consentimentoObras}
          onChange={(e) => setConsentimentoObras(e.target.checked)}
          className="mt-0.5"
        />
        <span>Queres receber orçamentos de empresas de obras certificadas para este imóvel?</span>
      </label>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={consentimentoAgencia}
          onChange={(e) => setConsentimentoAgencia(e.target.checked)}
          className="mt-0.5"
        />
        <span>Queres ser contactado pela agência responsável, ou agências semelhantes na zona?</span>
      </label>

      {pedeContacto && (
        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          <label className="block text-sm">
            <span className="mb-1 block">O teu email (para os parceiros te contactarem) *</span>
            <input
              type="email"
              required
              value={emailContacto}
              onChange={(e) => setEmailContacto(e.target.value)}
              placeholder="tu@exemplo.com"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block">Telefone (opcional)</span>
            <input
              type="tel"
              value={telefoneContacto}
              onChange={(e) => setTelefoneContacto(e.target.value)}
              placeholder="912 345 678"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
            />
          </label>

          <label className="flex items-start gap-3 border-t border-[var(--border)] pt-3 text-sm">
            <input
              type="checkbox"
              checked={autorizaMoradaExata}
              onChange={(e) => setAutorizaMoradaExata(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Autorizo a partilha da morada exata para contacto direto (opcional — caso contrário, o parceiro só
              vê a zona/freguesia).
            </span>
          </label>
        </div>
      )}

      {estado === "erro" && (
        <p role="alert" className="text-sm text-[var(--estado-4)]">
          {erroMensagem}
        </p>
      )}

      <button
        type="button"
        onClick={enviar}
        disabled={estado === "a-enviar"}
        className="rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
      >
        {estado === "a-enviar" ? "A enviar…" : "Confirmar"}
      </button>
    </div>
  );
}
