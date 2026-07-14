import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME, verificarTokenSessao } from "@/lib/session";
import { listarLeadsParaParceiro } from "@/lib/leads";

export async function GET() {
  const cookieStore = await cookies();
  const parceiroId = verificarTokenSessao(cookieStore.get(COOKIE_NAME)?.value);
  if (!parceiroId) {
    return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  }

  const leads = await listarLeadsParaParceiro(parceiroId);
  return NextResponse.json({ leads });
}
