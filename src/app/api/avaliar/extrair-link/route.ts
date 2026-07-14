import { NextResponse } from "next/server";
import { extrairAnuncioInputSchema } from "@/lib/schemas";
import { extrairDadosDoAnuncio, UrlNaoSuportadaError } from "@/lib/extrair-anuncio";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
  }

  const parsed = extrairAnuncioInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ erro: "Dados inválidos.", detalhes: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const dados = await extrairDadosDoAnuncio(parsed.data.url);
    return NextResponse.json({ dados });
  } catch (erro) {
    if (erro instanceof UrlNaoSuportadaError) {
      return NextResponse.json({ erro: erro.message }, { status: 422 });
    }
    return NextResponse.json({ erro: "Não foi possível extrair dados desse link." }, { status: 502 });
  }
}
