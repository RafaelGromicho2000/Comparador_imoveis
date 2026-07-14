import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const parceiros = [
    {
      nome: "Imo Lisboa Central",
      email: "leads@imolisboacentral.pt",
      tipo: "AGENCIA" as const,
      zonas: ["Lisboa", "Amadora", "Odivelas"],
    },
    {
      nome: "Porto Habitação",
      email: "leads@portohabitacao.pt",
      tipo: "AGENCIA" as const,
      zonas: ["Porto", "Vila Nova de Gaia", "Matosinhos"],
    },
    {
      nome: "ReformaCerta Obras",
      email: "orcamentos@reformacerta.pt",
      tipo: "OBRAS" as const,
      zonas: ["Lisboa", "Cascais", "Oeiras", "Sintra"],
    },
    {
      nome: "Norte Renovações",
      email: "orcamentos@norterenovacoes.pt",
      tipo: "OBRAS" as const,
      zonas: ["Porto", "Braga", "Guimarães"],
    },
  ];

  for (const parceiro of parceiros) {
    await prisma.parceiro.upsert({
      where: { email: parceiro.email },
      update: {},
      create: parceiro,
    });
  }

  console.log(`Seed concluído: ${parceiros.length} parceiros criados/verificados.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
