const formatadorEuro = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export function euro(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return "n/d";
  return formatadorEuro.format(valor);
}

export function intervaloEuro(min: number | null | undefined, max: number | null | undefined): string {
  if (min === null || min === undefined || max === null || max === undefined) return "n/d";
  return `${euro(min)} – ${euro(max)}`;
}
