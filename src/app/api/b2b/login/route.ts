import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { b2bLoginSchema } from "@/lib/schemas";
import { COOKIE_NAME, criarTokenSessao } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
  }

  const parsed = b2bLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ erro: "Email inválido." }, { status: 400 });
  }

  const parceiro = await prisma.parceiro.findUnique({ where: { email: parsed.data.email } });
  if (!parceiro || !parceiro.ativo) {
    // Não revela se o email existe ou não — evita enumeração de contas.
    return NextResponse.json({ erro: "Não foi possível autenticar com este email." }, { status: 401 });
  }

  const resposta = NextResponse.json({ nome: parceiro.nome, tipo: parceiro.tipo });
  resposta.cookies.set(COOKIE_NAME, criarTokenSessao(parceiro.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 horas
  });
  return resposta;
}
