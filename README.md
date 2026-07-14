# Quanto Vale — avaliação imobiliária com IA (Portugal)

Estimativa de valor de mercado, avaliação do estado de conservação por divisão (IA de visão) e comparação
de "custo total real" entre 2-3 imóveis. B2C gratuito; monetização via leads B2B (agências e empresas de obras).

## Arrancar em desenvolvimento

1. **Base de dados** — Postgres + PostGIS via Docker:
   ```bash
   docker compose up -d
   ```
2. **Variáveis de ambiente** — copia `.env.example` para `.env` e preenche `ANTHROPIC_API_KEY`
   (obtém em https://console.anthropic.com/settings/keys). Sem chave configurada, a app funciona em
   **modo de demonstração**: `/api/avaliar` usa um gerador de avaliação mock em vez de chamar a IA, e
   `/api/comparar` devolve uma conclusão de exemplo — dá para testar o fluxo todo antes de teres a chave.
3. **Instalar dependências e preparar a BD**:
   ```bash
   npm install
   npx prisma migrate dev
   npm run seed
   ```
4. **Correr**:
   ```bash
   npm run dev
   ```
   Abre http://localhost:3000.

## Estrutura

- `src/app/` — páginas (App Router) e rotas de API (`src/app/api/*`).
- `src/lib/` — lógica de negócio: `anthropic.ts` (IA de visão), `geocode.ts` (Nominatim), `valuation.ts`
  (cruza preço INE + estado das divisões), `obras.ts` (benchmarks de custo de obras PT 2026), `leads.ts`
  (pipeline de leads B2B com duplo consentimento RGPD), `session.ts` (sessão simples do painel B2B).
- `prisma/schema.prisma` — modelo de dados. `prisma/seed.ts` — parceiros de demonstração.
- `data/ine_precos.json` — dataset de **exemplo** de preço mediano €/m² por concelho (substituir por
  dados reais do INE antes de lançar em produção).

## Limitações conhecidas do MVP (documentadas de propósito)

- **Sem scraping** de portais imobiliários — comparáveis são colados manualmente pelo utilizador (secção 4.5
  da spec de produto).
- **Auth do painel B2B** é uma sessão assinada (HMAC) sem password — suficiente para validar com parceiros
  piloto; substituir por magic-link ou OAuth antes de abrir ao público.
- **Dataset INE é ilustrativo** — ver nota em `data/ine_precos.json`.
- Não há rate-limiting nas rotas de API — adicionar antes de expor publicamente (ex: Upstash/Vercel rate
  limit, ou um proxy).

## Verificação manual sugerida

1. Ir a `/avaliar`, submeter uma morada real e 2-3 fotos por divisão.
2. Confirmar o relatório em `/relatorio/[id]`: estado por divisão, custo de obras, custo total real.
3. Marcar os dois consentimentos de lead separadamente e confirmar que a morada exata só é enviada com o
   terceiro checkbox (partilha de morada) ativo.
4. Ir a `/comparar`, escolher 2-3 imóveis avaliados neste browser, confirmar tabela + conclusão da IA.
5. Em `/b2b`, entrar com um dos emails de `prisma/seed.ts` (ex: `orcamentos@reformacerta.pt`) e confirmar
   que aparecem os leads da zona correspondente.
