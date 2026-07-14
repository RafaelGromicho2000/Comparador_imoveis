import Link from "next/link";

export default function LandingPage() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-6 pt-16 pb-20 md:pt-24">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl leading-tight font-semibold md:text-6xl">
            Quanto vale <span className="italic text-[var(--accent)]">mesmo</span> a casa que queres comprar?
          </h1>
          <p className="mt-6 text-lg text-[var(--muted)] md:text-xl">
            Envia fotos e a morada — a nossa IA avalia o estado de conservação divisão a divisão, estima o
            custo das obras necessárias e diz-te o <strong className="text-[var(--ink)]">custo total real</strong>{" "}
            do imóvel. Grátis, sem letras pequenas.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/avaliar"
              className="rounded-full bg-[var(--accent)] px-7 py-3 font-medium text-[var(--accent-ink)] transition-transform hover:scale-[1.02]"
            >
              Avaliar o meu imóvel
            </Link>
            <Link
              href="/comparar"
              className="rounded-full border border-[var(--border)] px-7 py-3 font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Comparar 2-3 imóveis
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 md:grid-cols-3">
          <Passo
            numero="1"
            titulo="Fotos + morada"
            texto="Tira uma foto a cada divisão (cozinha, casas de banho, quartos, sala) e indica a morada e área útil."
          />
          <Passo
            numero="2"
            titulo="Avaliação por IA"
            texto="Classificamos o estado de conservação (1-4) de cada divisão e estimamos o custo de obras com benchmarks reais do mercado português."
          />
          <Passo
            numero="3"
            titulo="Custo total real"
            texto="Cruzamos com o preço mediano da zona (INE) para te dar o valor de mercado e, ao comparar imóveis, qual compensa mesmo."
          />
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="font-display text-2xl font-semibold md:text-3xl">
          És agência imobiliária ou empresa de obras?
        </h2>
        <p className="mt-3 max-w-xl text-[var(--muted)]">
          Recebe leads qualificados de pessoas a comparar ativamente imóveis na tua zona — só depois de
          consentimento explícito e nunca partilhados com mais de 2-3 parceiros.
        </p>
        <Link href="/b2b" className="mt-6 inline-block underline decoration-[var(--accent)] decoration-2 underline-offset-4">
          Aceder ao painel de parceiros →
        </Link>
      </section>
    </>
  );
}

function Passo({ numero, titulo, texto }: { numero: string; titulo: string; texto: string }) {
  return (
    <div>
      <span className="font-display text-3xl text-[var(--accent)]">{numero}</span>
      <h3 className="mt-2 font-display text-xl font-semibold">{titulo}</h3>
      <p className="mt-2 text-sm text-[var(--muted)]">{texto}</p>
    </div>
  );
}
