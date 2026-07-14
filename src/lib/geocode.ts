const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  concelho: string;
  freguesia: string | null;
  moradaFormatada: string;
}

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  suburb?: string;
  city_district?: string;
  state_district?: string;
}

interface NominatimResponseItem {
  lat: string;
  lon: string;
  display_name: string;
  address?: NominatimAddress;
}

/**
 * Geocodifica uma morada portuguesa usando Nominatim (OpenStreetMap), gratuito.
 * Respeita a política de uso da Nominatim: 1 pedido, User-Agent identificável,
 * sem uso comercial de alto volume sem infraestrutura própria (a rever antes de escalar).
 */
export async function geocodeMorada(morada: string): Promise<GeocodeResult | null> {
  const params = new URLSearchParams({
    q: `${morada}, Portugal`,
    format: "jsonv2",
    addressdetails: "1",
    limit: "1",
    countrycodes: "pt",
  });

  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: {
      "User-Agent": process.env.NOMINATIM_USER_AGENT ?? "comparador-imoveis-pt/0.1",
      "Accept-Language": "pt-PT",
    },
  });

  if (!response.ok) {
    throw new Error(`Geocodificação falhou: ${response.status} ${response.statusText}`);
  }

  const results = (await response.json()) as NominatimResponseItem[];
  const first = results[0];
  if (!first) {
    return null;
  }

  const address = first.address ?? {};
  const concelho =
    address.municipality ?? address.city ?? address.town ?? address.village ?? address.county ?? "Desconhecido";
  const freguesia = address.suburb ?? address.city_district ?? null;

  return {
    latitude: Number.parseFloat(first.lat),
    longitude: Number.parseFloat(first.lon),
    concelho,
    freguesia,
    moradaFormatada: first.display_name,
  };
}
