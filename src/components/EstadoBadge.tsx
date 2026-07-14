export const LABELS: Record<number, string> = {
  1: "Novo/recente",
  2: "Bom, cosmético",
  3: "Desatualizado",
  4: "Degradado",
};

const CORES: Record<number, string> = {
  1: "var(--estado-1)",
  2: "var(--estado-2)",
  3: "var(--estado-3)",
  4: "var(--estado-4)",
};

export function EstadoBadge({ estado }: { estado: number }) {
  const cor = CORES[estado] ?? CORES[2];
  const label = LABELS[estado] ?? `Nível ${estado}`;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
      style={{ borderColor: cor, color: cor }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: cor }} aria-hidden />
      {estado} · {label}
    </span>
  );
}
