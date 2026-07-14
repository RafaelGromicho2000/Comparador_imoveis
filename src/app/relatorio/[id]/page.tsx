import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { EstadoBadge } from "@/components/EstadoBadge";
import { euro, intervaloEuro } from "@/lib/format";
import { LeadConsentForm } from "@/components/LeadConsentForm";
import { BENCHMARKS_OBRAS_PT, IDADE_LIMITE_MARGEM_IMPREVISTOS } from "@/lib/obras";

export default async function RelatorioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const imovel = await prisma.imovel.findUnique({
    where: { id },
    include: { divisoes: true, avaliacoes: { orderBy: { criadoEm: "desc" }, take: 1 } },
  });

  if (!imovel) notFound();

  const avaliacao = imovel.avaliacoes[0];

  const idadeImovel = imovel.anoConstrucao ? new Date().getFullYear() - imovel.anoConstrucao : null;
  const margemAplicada = idadeImovel !== null && idadeImovel >= IDADE_LIMITE_MARGEM_IMPREVISTOS;
  const margem = BENCHMARKS_OBRAS_PT.margemImprevistosEdificioAntigo;

  const precoAtualM2 =
    avaliacao && imovel.areaM2 > 0
      ? Math.round(((avaliacao.valorEstimadoMin + avaliacao.valorEstimadoMax) / 2 / imovel.areaM2) * 100) / 100
      : null;

  const racioObrasValor =
    avaliacao && avaliacao.valorEstimadoMin + avaliacao.valorEstimadoMax > 0
      ? Math.round(
          ((avaliacao.custoObrasMin + avaliacao.custoObrasMax) /
            (avaliacao.valorEstimadoMin + avaliacao.valorEstimadoMax)) *
            100,
        )
      : null;

  const divisoesPorPrioridade = [...imovel.divisoes].sort((a, b) => b.estado - a.estado);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <p className="text-sm text-[var(--muted)]">{imovel.freguesia ? `${imovel.freguesia}, ` : ""}{imovel.concelho}</p>
      <h1 className="font-display text-3xl font-semibold md:text-4xl">{imovel.morada}</h1>
      <p className="mt-1 text-[var(--muted)]">
        {imovel.tipologia} · {imovel.areaM2} m²
        {imovel.anoConstrucao ? ` · construído em ${imovel.anoConstrucao} (${idadeImovel} anos)` : ""}
        {imovel.precoCompra ? ` · Preço de compra ${euro(imovel.precoCompra)}` : ""}
      </p>
      {avaliacao && (
        <p className="mt-1 text-xs text-[var(--muted)]">
          Avaliado em{" "}
          {new Date(avaliacao.criadoEm).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      )}

      {avaliacao ? (
        <>
          <section className="mt-10 grid gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:grid-cols-3">
            <Metrica label="Valor estimado de mercado" valor={intervaloEuro(avaliacao.valorEstimadoMin, avaliacao.valorEstimadoMax)} />
            <Metrica label="Custo estimado de obras" valor={intervaloEuro(avaliacao.custoObrasMin, avaliacao.custoObrasMax)} />
            <Metrica label="Custo total real" valor={intervaloEuro(avaliacao.custoTotalRealMin, avaliacao.custoTotalRealMax)} destaque />
          </section>

          <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm">
            <h2 className="font-display text-lg font-semibold">Detalhe da estimativa</h2>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              {avaliacao.precoZonaM2 && (
                <Detalhe
                  rotulo={`Preço mediano da zona ${avaliacao.fontesPrecoZona.length > 0 ? "(pesquisa IA)" : "(dados INE)"}`}
                  valor={`${euro(avaliacao.precoZonaM2)}/m²`}
                />
              )}
              {precoAtualM2 && <Detalhe rotulo="Preço/m² estimado (antes de obras)" valor={`${euro(precoAtualM2)}/m²`} />}
              {avaliacao.precoM2AposObras && (
                <Detalhe rotulo="Preço/m² após obras" valor={`${euro(avaliacao.precoM2AposObras)}/m²`} />
              )}
              {racioObrasValor !== null && (
                <Detalhe rotulo="Obras face ao valor do imóvel" valor={`${racioObrasValor}% do valor estimado`} />
              )}
            </dl>
            {avaliacao.fontesPrecoZona.length > 0 && (
              <p className="mt-3 text-xs text-[var(--muted)]">Fontes: {avaliacao.fontesPrecoZona.join(" · ")}</p>
            )}
            {margemAplicada && (
              <p className="mt-3 text-xs text-[var(--muted)]">
                Inclui margem de imprevistos de {Math.round(margem.min * 100)}%–{Math.round(margem.max * 100)}%,
                aplicada por o imóvel ter {idadeImovel} anos (limite: {IDADE_LIMITE_MARGEM_IMPREVISTOS} anos).
              </p>
            )}
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold">Estado por divisão</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Ordenado por prioridade de intervenção.</p>
            <div className="mt-4 space-y-3">
              {divisoesPorPrioridade.map((divisao) => (
                <div key={divisao.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium capitalize">{divisao.nome}</span>
                    <div className="flex items-center gap-2">
                      {divisao.estado >= 3 && (
                        <span className="rounded-full border border-[var(--estado-4)] px-2 py-0.5 text-xs text-[var(--estado-4)]">
                          prioridade {divisao.estado === 4 ? "alta" : "média"}
                        </span>
                      )}
                      <EstadoBadge estado={divisao.estado} />
                    </div>
                  </div>
                  {divisao.sinaisDetetados.length > 0 && (
                    <ul className="mt-2 list-inside list-disc text-sm text-[var(--muted)]">
                      {divisao.sinaisDetetados.map((sinal, idx) => (
                        <li key={idx}>{sinal}</li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 text-sm">
                    Custo de obras estimado: {intervaloEuro(divisao.custoEstimadoMin, divisao.custoEstimadoMax)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {imovel.comparaveisLinks.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-xl font-semibold">Comparáveis desta zona</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">Anúncios que colaste para referência ao avaliar.</p>
              <ul className="mt-3 space-y-2 text-sm">
                {imovel.comparaveisLinks.map((link, idx) => (
                  <li key={idx}>
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent)] underline decoration-2 underline-offset-4"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-xl font-semibold">Queres ser contactado?</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Duas perguntas separadas — escolhe só o que te interessa. Nunca partilhamos a tua morada exata
              sem consentimento explícito, e no máximo com 2-3 parceiros.
            </p>
            <LeadConsentForm imovelId={imovel.id} />
          </section>

          <div className="mt-10">
            <Link
              href={`/comparar?a=${imovel.id}`}
              className="rounded-full border border-[var(--border)] px-6 py-2.5 text-sm font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Comparar este imóvel com outro →
            </Link>
          </div>
        </>
      ) : (
        <p className="mt-10 text-[var(--muted)]">Este imóvel ainda não tem avaliação.</p>
      )}
    </div>
  );
}

function Metrica({ label, valor, destaque }: { label: string; valor: string; destaque?: boolean }) {
  return (
    <div>
      <p className="text-xs tracking-wide text-[var(--muted)] uppercase">{label}</p>
      <p className={`mt-1 font-display text-xl ${destaque ? "text-[var(--accent)]" : ""}`}>{valor}</p>
    </div>
  );
}

function Detalhe({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 sm:block">
      <dt className="text-[var(--muted)]">{rotulo}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
  );
}
