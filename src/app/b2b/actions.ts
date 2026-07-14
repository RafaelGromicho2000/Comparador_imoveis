"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { StatusLead } from "@prisma/client";
import { COOKIE_NAME, verificarTokenSessao } from "@/lib/session";
import { atualizarStatusLead } from "@/lib/leads";

export async function terminarSessao() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  redirect("/b2b");
}

export async function avancarEstadoLead(leadId: string, novoStatus: StatusLead) {
  const cookieStore = await cookies();
  const parceiroId = verificarTokenSessao(cookieStore.get(COOKIE_NAME)?.value);
  if (!parceiroId) return { ok: false as const };

  const lead = await atualizarStatusLead(leadId, parceiroId, novoStatus);
  revalidatePath("/b2b/dashboard");
  return { ok: lead !== null };
}
