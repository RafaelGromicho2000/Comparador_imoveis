-- CreateEnum
CREATE TYPE "TipoParceiro" AS ENUM ('OBRAS', 'AGENCIA');

-- CreateEnum
CREATE TYPE "TipoLead" AS ENUM ('OBRAS', 'AGENCIA');

-- CreateEnum
CREATE TYPE "NivelIntencao" AS ENUM ('PESQUISA', 'ATIVO');

-- CreateEnum
CREATE TYPE "StatusLead" AS ENUM ('NOVO', 'VENDIDO', 'CONTACTADO', 'CONVERTIDO');

-- CreateTable
CREATE TABLE "Utilizador" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Utilizador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Imovel" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT,
    "morada" TEXT NOT NULL,
    "freguesia" TEXT,
    "concelho" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "areaM2" DOUBLE PRECISION NOT NULL,
    "tipologia" TEXT NOT NULL,
    "precoCompra" DOUBLE PRECISION,
    "anoConstrucao" INTEGER,
    "comparaveisLinks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Imovel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Divisao" (
    "id" TEXT NOT NULL,
    "imovelId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "estado" INTEGER NOT NULL,
    "sinaisDetetados" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "custoEstimadoMin" DOUBLE PRECISION NOT NULL,
    "custoEstimadoMax" DOUBLE PRECISION NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Divisao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Avaliacao" (
    "id" TEXT NOT NULL,
    "imovelId" TEXT NOT NULL,
    "precoZonaM2" DOUBLE PRECISION,
    "valorEstimadoMin" DOUBLE PRECISION NOT NULL,
    "valorEstimadoMax" DOUBLE PRECISION NOT NULL,
    "custoObrasMin" DOUBLE PRECISION NOT NULL,
    "custoObrasMax" DOUBLE PRECISION NOT NULL,
    "custoTotalRealMin" DOUBLE PRECISION NOT NULL,
    "custoTotalRealMax" DOUBLE PRECISION NOT NULL,
    "precoM2AposObras" DOUBLE PRECISION,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Avaliacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parceiro" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tipo" "TipoParceiro" NOT NULL,
    "zonas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Parceiro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT,
    "imovelId" TEXT NOT NULL,
    "tipo" "TipoLead" NOT NULL,
    "consentimentoDado" BOOLEAN NOT NULL DEFAULT false,
    "consentimentoTimestamp" TIMESTAMP(3),
    "consentimentoVersaoTermos" TEXT,
    "nivelIntencao" "NivelIntencao" NOT NULL DEFAULT 'PESQUISA',
    "zona" TEXT NOT NULL,
    "moradaCompleta" TEXT,
    "dadosObra" JSONB,
    "dadosAgencia" JSONB,
    "vendidoA" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "StatusLead" NOT NULL DEFAULT 'NOVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Utilizador_email_key" ON "Utilizador"("email");

-- CreateIndex
CREATE INDEX "Imovel_concelho_idx" ON "Imovel"("concelho");

-- CreateIndex
CREATE INDEX "Divisao_imovelId_idx" ON "Divisao"("imovelId");

-- CreateIndex
CREATE INDEX "Avaliacao_imovelId_idx" ON "Avaliacao"("imovelId");

-- CreateIndex
CREATE UNIQUE INDEX "Parceiro_email_key" ON "Parceiro"("email");

-- CreateIndex
CREATE INDEX "Lead_zona_idx" ON "Lead"("zona");

-- CreateIndex
CREATE INDEX "Lead_tipo_status_idx" ON "Lead"("tipo", "status");

-- AddForeignKey
ALTER TABLE "Imovel" ADD CONSTRAINT "Imovel_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Divisao" ADD CONSTRAINT "Divisao_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
