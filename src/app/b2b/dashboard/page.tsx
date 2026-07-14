import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, verificarTokenSessao } from "@/lib/session";
import { listarLeadsParaParceiro } from "@/lib/leads";
import { prisma } from "@/lib/db";
import { terminarSessao } from "../actions";
import { LeadsList } from "./LeadsList";

export default async function B2BDashboardPage() {
  const cookieStore = await cookies();
  const parceiroId = verificarTokenSessao(cookieStore.get(COOKIE_NAME)?.value);
  if (!parceiroId) redirect("/b2b");

  const parceiro = await prisma.parceiro.findUnique({ where: { id: parceiroId } });
  if (!parceiro) redirect("/b2b");

  const leads = await listarLeadsParaParceiro(parceiroId);

  const total = leads.length;
  const porContactar = leads.filter((l) => l.status === "VENDIDO").length;
  const contactados = leads.filter((l) => l.status === "CONTACTADO").length;
  const convertidos = leads.filter((l) => l.status === "CONVERTIDO").length;
  const taxaConversao = total > 0 ? Math.round((convertidos / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">{parceiro.tipo === "OBRAS" ? "Empresa de obras" : "Agência imobiliária"}</p>
          <h1 className="font-display text-3xl font-semibold">{parceiro.nome}</h1>
          <p className="mt-1 text-xs text-[var(--muted)]">Zonas: {parceiro.zonas.join(", ")}</p>
        </div>
        <form action={terminarSessao}>
          <button type="submit" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
            Terminar sessão
          </button>
        </form>
      </div>

      <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Kpi label="Total de leads" valor={total} />
        <Kpi label="Por contactar" valor={porContactar} />
        <Kpi label="Contactados" valor={contactados} />
        <Kpi label="Convertidos" valor={convertidos} destaque />
        <Kpi label="Taxa de conversão" valor={`${taxaConversao}%`} destaque />
      </section>

      <h2 className="mt-10 font-display text-xl font-semibold">Leads</h2>
      {leads.length === 0 ? (
        <p className="mt-4 text-[var(--muted)]">
          Ainda não tens leads disponíveis nas tuas zonas ({parceiro.zonas.join(", ")}).
        </p>
      ) : (
        <div className="mt-4">
          <LeadsList leads={leads} />
        </div>
      )}
    </div>
  );
}

function Kpi({ label, valor, destaque }: { label: string; valor: string | number; destaque?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-xs tracking-wide text-[var(--muted)] uppercase">{label}</p>
      <p className={`mt-1 font-display text-2xl ${destaque ? "text-[var(--accent)]" : ""}`}>{valor}</p>
    </div>
  );
}
