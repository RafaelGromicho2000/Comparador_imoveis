import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { leadInputSchema } from "@/lib/schemas";
import { criarLead, distribuirLeadPorParceiros } from "@/lib/leads";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
  }

  const parsed = leadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ erro: "Dados inválidos.", detalhes: parsed.error.flatten() }, { status: 400 });
  }
  const input = parsed.data;

  const imovel = await prisma.imovel.findUnique({ where: { id: input.imovelId } });
  if (!imovel) {
    return NextResponse.json({ erro: "Imóvel não encontrado." }, { status: 404 });
  }

  // Morada exata só entra no payload do lead depois do consentimento explícito
  // para contacto direto — nunca antes disso (RGPD, ver secção 4.5 da spec).
  // Isto é imposto aqui no servidor (não confiamos apenas no cliente omitir o
  // campo): sem `autorizaMoradaExata === true`, `moradaCompleta` é sempre null.
  //
  // Zona usa sempre o concelho, nunca a freguesia: é o nível de granularidade em
  // que os parceiros registam a sua cobertura (ver `Parceiro.zonas` / prisma/seed.ts)
  // — usar freguesia aqui faria o lead nunca corresponder a nenhum parceiro.
  const zona = imovel.concelho;
  const moradaParaPartilhar = input.autorizaMoradaExata ? imovel.morada : null;

  const leadsCriados = [];

  if (input.consentimentoObras) {
    const lead = await criarLead({
      imovelId: imovel.id,
      tipo: "OBRAS",
      consentimentoDado: true,
      nivelIntencao: input.nivelIntencao,
      zona,
      moradaCompleta: moradaParaPartilhar,
      emailContacto: input.emailContacto,
      telefoneContacto: input.telefoneContacto ?? null,
      dadosObra: input.dadosObra ?? null,
    });
    if (lead) {
      await distribuirLeadPorParceiros(lead.id);
      leadsCriados.push({ tipo: "OBRAS", id: lead.id });
    }
  }

  if (input.consentimentoAgencia) {
    const lead = await criarLead({
      imovelId: imovel.id,
      tipo: "AGENCIA",
      consentimentoDado: true,
      nivelIntencao: input.nivelIntencao,
      zona,
      moradaCompleta: moradaParaPartilhar,
      emailContacto: input.emailContacto,
      telefoneContacto: input.telefoneContacto ?? null,
      dadosAgencia: input.dadosAgencia ?? { tipologia: imovel.tipologia },
    });
    if (lead) {
      await distribuirLeadPorParceiros(lead.id);
      leadsCriados.push({ tipo: "AGENCIA", id: lead.id });
    }
  }

  return NextResponse.json({ leadsCriados }, { status: 201 });
}
