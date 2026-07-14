"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  obterSnapshotImoveisRecentes,
  obterSnapshotServidorImoveisRecentes,
  subscreverImoveisRecentes,
} from "@/lib/imoveis-recentes";
import { euro, intervaloEuro } from "@/lib/format";
import { LeadConsentForm } from "@/components/LeadConsentForm";

export default function CompararPage() {
  return (
    <Suspense fallback={null}>
      <CompararConteudo />
    </Suspense>
  );
}

interface LinhaComparacao {
  imovelId: string;
  morada: string;
  tipologia: string;
  areaM2: number;
  precoCompra: number | null;
  estadoGeral: string;
  valorEstimadoMin: number;
  valorEstimadoMax: number;
  precoZonaM2: number | null;
  custoObrasMin: number;
  custoObrasMax: number;
  custoTotalRealMin: number;
  custoTotalRealMax: number;
  precoM2AposObras: number | null;
}

function CompararConteudo() {
  const searchParams = useSearchParams();
  const recentes = useSyncExternalStore(
    subscreverImoveisRecentes,
    obterSnapshotImoveisRecentes,
    obterSnapshotServidorImoveisRecentes,
  );
  const [selecionados, setSelecionados] = useState<string[]>(() => {
    const preSelecionado = searchParams.get("a");
    return preSelecionado ? [preSelecionado] : [];
  });
  const [idManual, setIdManual] = useState("");
  const [resultado, setResultado] = useState<{ imoveis: LinhaComparacao[]; conclusao: string } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aComparar, setAComparar] = useState(false);

  function alternarSelecao(id: string) {
    setSelecionados((atual) => {
      if (atual.includes(id)) return atual.filter((x) => x !== id);
      if (atual.length >= 3) return atual;
      return [...atual, id];
    });
  }

  function adicionarIdManual() {
    const id = idManual.trim();
    if (!id || selecionados.includes(id) || selecionados.length >= 3) return;
    setSelecionados((atual) => [...atual, id]);
    setIdManual("");
  }

  async function comparar() {
    setErro(null);
    if (selecionados.length < 2) {
      setErro("Escolhe pelo menos 2 imóveis para comparar.");
      return;
    }
    setAComparar(true);
    try {
      const resposta = await fetch("/api/comparar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imovelIds: selecionados }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro ?? "Não foi possível comparar estes imóveis.");
        setAComparar(false);
        return;
      }
      setResultado(dados);
    } catch {
      setErro("Erro de rede. Tenta novamente.");
    } finally {
      setAComparar(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold md:text-4xl">Compara 2-3 imóveis</h1>
      <p className="mt-2 text-[var(--muted)]">
        Escolhe entre os imóveis que já avaliaste neste browser, ou cola o identificador de um relatório.
      </p>

      {!resultado && (
        <>
          {recentes.length > 0 && (
            <div className="mt-8 space-y-2">
              {recentes.map((imovel) => (
                <label
                  key={imovel.id}
                  className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selecionados.includes(imovel.id)}
                    onChange={() => alternarSelecao(imovel.id)}
                  />
                  {imovel.morada}
                </label>
              ))}
            </div>
          )}

          <div className="mt-4 flex gap-2">
            <input
              value={idManual}
              onChange={(e) => setIdManual(e.target.value)}
              placeholder="ID do imóvel (do URL do relatório)"
              className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={adicionarIdManual}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:border-[var(--accent)]"
            >
              Adicionar
            </button>
          </div>

          <p className="mt-3 text-sm text-[var(--muted)]">{selecionados.length}/3 selecionados</p>

          {erro && (
            <p role="alert" className="mt-4 rounded-lg border border-[var(--estado-4)] bg-[var(--estado-4)]/10 px-4 py-3 text-sm">
              {erro}
            </p>
          )}

          <button
            type="button"
            onClick={comparar}
            disabled={aComparar}
            className="mt-6 rounded-full bg-[var(--accent)] px-7 py-3 font-medium text-[var(--accent-ink)] disabled:opacity-60"
          >
            {aComparar ? "A comparar…" : "Comparar"}
          </button>
        </>
      )}

      {resultado && (
        <div className="mt-8">
          {(() => {
            const custosMedios = resultado.imoveis.map((i) => (i.custoTotalRealMin + i.custoTotalRealMax) / 2);
            const indiceMelhor = custosMedios.indexOf(Math.min(...custosMedios));
            return (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-left text-[var(--muted)]">
                      <th className="py-2 pr-4 font-medium">Métrica</th>
                      {resultado.imoveis.map((imovel, idx) => (
                        <th key={imovel.imovelId} className="py-2 pr-4 font-medium">
                          <div className="flex items-center gap-2">
                            <span>Imóvel {String.fromCharCode(65 + idx)}</span>
                            {idx === indiceMelhor && (
                              <span className="rounded-full border border-[var(--accent)] px-2 py-0.5 text-xs text-[var(--accent)]">
                                melhor custo total
                              </span>
                            )}
                          </div>
                          <Link
                            href={`/relatorio/${imovel.imovelId}`}
                            className="mt-1 block text-xs font-normal underline decoration-[var(--accent)] decoration-2 underline-offset-4"
                          >
                            ver relatório completo →
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <LinhaTabela titulo="Morada" valores={resultado.imoveis.map((i) => i.morada)} />
                    <LinhaTabela
                      titulo="Tipologia / Área"
                      valores={resultado.imoveis.map((i) => `${i.tipologia} · ${i.areaM2} m²`)}
                    />
                    <LinhaTabela
                      titulo="Preço de compra"
                      valores={resultado.imoveis.map((i) => (i.precoCompra ? `${i.precoCompra}€` : "n/d"))}
                    />
                    <LinhaTabela titulo="Estado geral" valores={resultado.imoveis.map((i) => i.estadoGeral)} />
                    <LinhaTabela
                      titulo="Valor estimado de mercado"
                      valores={resultado.imoveis.map((i) => intervaloEuro(i.valorEstimadoMin, i.valorEstimadoMax))}
                    />
                    <LinhaTabela
                      titulo="Preço mediano da zona"
                      valores={resultado.imoveis.map((i) => (i.precoZonaM2 ? `${euro(i.precoZonaM2)}/m²` : "n/d"))}
                    />
                    <LinhaTabela
                      titulo="Estimativa de obras"
                      valores={resultado.imoveis.map((i) => intervaloEuro(i.custoObrasMin, i.custoObrasMax))}
                    />
                    <LinhaTabela
                      titulo="Custo total real"
                      valores={resultado.imoveis.map((i) => intervaloEuro(i.custoTotalRealMin, i.custoTotalRealMax))}
                      destaque
                    />
                    <LinhaTabela
                      titulo="Preço/m² após obras"
                      valores={resultado.imoveis.map((i) => (i.precoM2AposObras ? `${euro(i.precoM2AposObras)}/m²` : "n/d"))}
                    />
                  </tbody>
                </table>
              </div>
            );
          })()}

          <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-xl font-semibold">Conclusão</h2>
            <p className="mt-2 text-sm leading-relaxed">{resultado.conclusao}</p>
          </div>

          <div className="mt-10 space-y-6">
            <h2 className="font-display text-xl font-semibold">Queres ser contactado?</h2>
            {resultado.imoveis.map((imovel, idx) => (
              <div key={imovel.imovelId} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <p className="text-sm font-medium">Imóvel {String.fromCharCode(65 + idx)} — {imovel.morada}</p>
                <LeadConsentForm imovelId={imovel.imovelId} nivelIntencaoPadrao="ATIVO" />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setResultado(null)}
            className="mt-8 text-sm underline decoration-[var(--accent)] decoration-2 underline-offset-4"
          >
            ← Comparar outros imóveis
          </button>
        </div>
      )}

      <p className="mt-10 text-sm">
        <Link href="/avaliar" className="underline decoration-[var(--accent)] decoration-2 underline-offset-4">
          Ainda não avaliaste um imóvel? Começa aqui.
        </Link>
      </p>
    </div>
  );
}

function LinhaTabela({ titulo, valores, destaque }: { titulo: string; valores: string[]; destaque?: boolean }) {
  return (
    <tr className="border-b border-[var(--border)]">
      <td className="py-2 pr-4 text-[var(--muted)]">{titulo}</td>
      {valores.map((valor, idx) => (
        <td key={idx} className={`py-2 pr-4 ${destaque ? "font-semibold text-[var(--accent)]" : ""}`}>
          {valor}
        </td>
      ))}
    </tr>
  );
}
