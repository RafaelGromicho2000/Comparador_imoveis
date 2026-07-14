"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { processarImagem } from "@/lib/image-client";
import { guardarImovelRecente } from "@/lib/imoveis-recentes";

const TIPOLOGIAS = ["T0", "T1", "T2", "T3", "T4", "T5+"];
const DIVISOES_SUGERIDAS = ["Cozinha", "Sala", "Casa de banho", "Quarto 1", "Quarto 2", "Exterior"];

interface FotoState {
  nomeDivisao: string;
  ficheiro: File | null;
  preview: string | null;
  base64: string | null;
  mediaType: "image/jpeg" | null;
  aProcessar: boolean;
}

function fotoVazia(nome: string): FotoState {
  return { nomeDivisao: nome, ficheiro: null, preview: null, base64: null, mediaType: null, aProcessar: false };
}

export default function AvaliarPage() {
  const router = useRouter();
  const [morada, setMorada] = useState("");
  const [areaM2, setAreaM2] = useState("");
  const [tipologia, setTipologia] = useState(TIPOLOGIAS[1]);
  const [precoCompra, setPrecoCompra] = useState("");
  const [anoConstrucao, setAnoConstrucao] = useState("");
  const [fotos, setFotos] = useState<FotoState[]>(DIVISOES_SUGERIDAS.map(fotoVazia));
  const [aEnviar, setAEnviar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function atualizarFoto(indice: number, ficheiro: File) {
    const preview = URL.createObjectURL(ficheiro);
    setFotos((atual) =>
      atual.map((f, i) => (i === indice ? { ...f, ficheiro, preview, aProcessar: true } : f)),
    );
    try {
      const { base64, mediaType } = await processarImagem(ficheiro);
      setFotos((atual) => atual.map((f, i) => (i === indice ? { ...f, base64, mediaType, aProcessar: false } : f)));
    } catch {
      setFotos((atual) => atual.map((f, i) => (i === indice ? { ...f, aProcessar: false } : f)));
      setErro(`Não foi possível processar a foto de "${fotos[indice].nomeDivisao}".`);
    }
  }

  function adicionarDivisao() {
    setFotos((atual) => [...atual, fotoVazia("")]);
  }

  function removerDivisao(indice: number) {
    setFotos((atual) => atual.filter((_, i) => i !== indice));
  }

  async function submeter(event: React.FormEvent) {
    event.preventDefault();
    setErro(null);

    const fotosPreenchidas = fotos.filter((f) => f.base64 && f.nomeDivisao.trim());
    if (fotosPreenchidas.length === 0) {
      setErro("Adiciona pelo menos uma foto com o nome da divisão preenchido.");
      return;
    }
    if (!morada.trim() || !areaM2) {
      setErro("Preenche a morada e a área útil.");
      return;
    }

    setAEnviar(true);
    try {
      const resposta = await fetch("/api/avaliar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          morada,
          areaM2: Number(areaM2),
          tipologia,
          precoCompra: precoCompra ? Number(precoCompra) : null,
          anoConstrucao: anoConstrucao ? Number(anoConstrucao) : null,
          fotos: fotosPreenchidas.map((f) => ({
            nomeDivisao: f.nomeDivisao.trim(),
            base64: f.base64,
            mediaType: f.mediaType,
          })),
        }),
      });

      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro ?? "Não foi possível avaliar o imóvel. Tenta novamente.");
        setAEnviar(false);
        return;
      }

      guardarImovelRecente(dados.imovelId, morada);
      router.push(`/relatorio/${dados.imovelId}`);
    } catch {
      setErro("Erro de rede. Verifica a tua ligação e tenta novamente.");
      setAEnviar(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold md:text-4xl">Avalia o teu imóvel</h1>
      <p className="mt-2 text-[var(--muted)]">
        Leva menos de um minuto. Quanto mais divisões fotografares, mais rigorosa é a estimativa de obras.
      </p>

      <form onSubmit={submeter} className="mt-10 space-y-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-sm font-medium">Morada</span>
            <input
              required
              value={morada}
              onChange={(e) => setMorada(e.target.value)}
              placeholder="Rua, número, cidade"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 focus-visible:border-[var(--accent)]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium">Área útil (m²)</span>
            <input
              required
              type="number"
              min={1}
              value={areaM2}
              onChange={(e) => setAreaM2(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium">Tipologia</span>
            <select
              value={tipologia}
              onChange={(e) => setTipologia(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            >
              {TIPOLOGIAS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium">Preço de compra (€, opcional)</span>
            <input
              type="number"
              min={0}
              value={precoCompra}
              onChange={(e) => setPrecoCompra(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium">Ano de construção (opcional)</span>
            <input
              type="number"
              min={1800}
              max={new Date().getFullYear()}
              value={anoConstrucao}
              onChange={(e) => setAnoConstrucao(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            />
          </label>
        </div>

        <div>
          <h2 className="font-display text-xl font-semibold">Fotos por divisão</h2>
          <div className="mt-4 space-y-4">
            {fotos.map((foto, indice) => (
              <div
                key={indice}
                className="flex flex-wrap items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <input
                  value={foto.nomeDivisao}
                  onChange={(e) =>
                    setFotos((atual) => atual.map((f, i) => (i === indice ? { ...f, nomeDivisao: e.target.value } : f)))
                  }
                  placeholder="Nome da divisão (ex: cozinha)"
                  className="w-48 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const ficheiro = e.target.files?.[0];
                    if (ficheiro) void atualizarFoto(indice, ficheiro);
                  }}
                  className="text-sm"
                />
                {foto.aProcessar && <span className="text-xs text-[var(--muted)]">a processar…</span>}
                {foto.preview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={foto.preview} alt="" width={48} height={48} className="h-12 w-12 rounded object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => removerDivisao(indice)}
                  className="ml-auto text-xs text-[var(--muted)] hover:text-[var(--accent)]"
                  aria-label={`Remover divisão ${foto.nomeDivisao || indice + 1}`}
                >
                  remover
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={adicionarDivisao}
            className="mt-3 text-sm underline decoration-[var(--accent)] decoration-2 underline-offset-4"
          >
            + adicionar outra divisão
          </button>
        </div>

        {erro && (
          <p role="alert" className="rounded-lg border border-[var(--estado-4)] bg-[var(--estado-4)]/10 px-4 py-3 text-sm">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={aEnviar}
          className="w-full rounded-full bg-[var(--accent)] px-7 py-3 font-medium text-[var(--accent-ink)] disabled:opacity-60 sm:w-auto"
        >
          {aEnviar ? "A avaliar…" : "Avaliar imóvel"}
        </button>
      </form>
    </div>
  );
}
