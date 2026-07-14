"use client";

const CHAVE = "imoveisAvaliadosRecentes";
const MAX_GUARDADOS = 10;

export interface ImovelRecente {
  id: string;
  morada: string;
}

function lerBruto(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

function parseLista(bruto: string | null): ImovelRecente[] {
  if (!bruto) return [];
  try {
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Guarda localmente (neste browser) os últimos imóveis avaliados, para facilitar a comparação. */
export function guardarImovelRecente(id: string, morada: string) {
  if (typeof window === "undefined") return;
  try {
    const atuais = parseLista(lerBruto()).filter((i) => i.id !== id);
    const novos = [{ id, morada }, ...atuais].slice(0, MAX_GUARDADOS);
    window.localStorage.setItem(CHAVE, JSON.stringify(novos));
  } catch {
    // localStorage indisponível (modo privado, quota excedida) — não é crítico.
  }
}

export function listarImoveisRecentes(): ImovelRecente[] {
  return parseLista(lerBruto());
}

const VAZIO: ImovelRecente[] = [];

// Cache de snapshot exigido por useSyncExternalStore: devolver uma nova
// referência de array a cada chamada (mesmo com o mesmo conteúdo) causaria
// um ciclo de re-renderização infinito, porque o React compara por
// Object.is entre snapshots consecutivos.
let ultimoBruto: string | null = null;
let ultimoSnapshot: ImovelRecente[] = VAZIO;

/** Para uso com useSyncExternalStore — lê localStorage sem causar mismatch de hidratação. */
export function subscreverImoveisRecentes(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function obterSnapshotImoveisRecentes(): ImovelRecente[] {
  const bruto = lerBruto();
  if (bruto !== ultimoBruto) {
    ultimoBruto = bruto;
    ultimoSnapshot = parseLista(bruto);
  }
  return ultimoSnapshot;
}

export function obterSnapshotServidorImoveisRecentes(): ImovelRecente[] {
  return VAZIO;
}
