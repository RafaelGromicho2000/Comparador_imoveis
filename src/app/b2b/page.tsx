"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function B2BLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aEntrar, setAEntrar] = useState(false);

  async function entrar(event: React.FormEvent) {
    event.preventDefault();
    setErro(null);
    setAEntrar(true);
    try {
      const resposta = await fetch("/api/b2b/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => ({}));
        setErro(dados.erro ?? "Não foi possível entrar.");
        setAEntrar(false);
        return;
      }
      router.push("/b2b/dashboard");
    } catch {
      setErro("Erro de rede. Tenta novamente.");
      setAEntrar(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-semibold">Painel de parceiros</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Acesso para agências imobiliárias e empresas de obras registadas. Ainda não és parceiro? Contacta-nos
        para ativar a tua conta piloto.
      </p>
      <form onSubmit={entrar} className="mt-8 space-y-4">
        <label className="block">
          <span className="text-sm font-medium">Email registado</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
          />
        </label>
        {erro && (
          <p role="alert" className="text-sm text-[var(--estado-4)]">
            {erro}
          </p>
        )}
        <button
          type="submit"
          disabled={aEntrar}
          className="w-full rounded-full bg-[var(--accent)] px-6 py-2.5 font-medium text-[var(--accent-ink)] disabled:opacity-60"
        >
          {aEntrar ? "A entrar…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
