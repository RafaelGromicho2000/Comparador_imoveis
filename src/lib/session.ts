import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "parceiro_session";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET não está configurado.");
  return secret;
}

function assinar(valor: string): string {
  return createHmac("sha256", getSecret()).update(valor).digest("hex");
}

/**
 * Sessão simples assinada (HMAC) para o painel B2B, sem password: o parceiro
 * "entra" com o email registado. Isto é suficiente para validar o MVP com
 * parceiros piloto; antes de abrir ao público, substituir por magic-link
 * (email) ou OAuth.
 */
export function criarTokenSessao(parceiroId: string): string {
  const assinatura = assinar(parceiroId);
  return `${parceiroId}.${assinatura}`;
}

export function verificarTokenSessao(token: string | undefined | null): string | null {
  if (!token) return null;
  const [parceiroId, assinatura] = token.split(".");
  if (!parceiroId || !assinatura) return null;

  const esperado = assinar(parceiroId);
  const bufA = Buffer.from(assinatura);
  const bufB = Buffer.from(esperado);
  if (bufA.length !== bufB.length || !timingSafeEqual(bufA, bufB)) return null;

  return parceiroId;
}

export { COOKIE_NAME };
