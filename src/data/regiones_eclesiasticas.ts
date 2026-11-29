// Mapa oficial: Departamento → Regiones Eclesiásticas disponibles (catálogo oficial LADP)
export const REGIONES_ECLESIASTICAS: Record<string, string[]> = {
  "Amazonas": ["AMAZONAS"],
  "Áncash": [
    "CALLEJON DE HUAYLAS",
    "GRAN CHAVÍN",
    "TRASANDINA",
    "MARAÑON",
    "EL PACIFICO",
    "ANCASH NORTE (ex Sierra Norte)",
  ],
  "Apurímac": ["APURIMAC"],
  "Arequipa": ["AREQUIPA"],
  "Ayacucho": ["HUANTA", "VRAEM", "HUAMANGA", "CANGALLO", "LUCANAS"],
  "Cajamarca": [
    "CAJAMARCA",
    "BAMBAMARCA",
    "JAEN",
    "CAJABAMBA",
    "CUTERVO",
    "SAN MARCOS",
    "CELENDIN",
  ],
  "Callao": ["CALLAO"],
  "Cusco": ["CUSCO"],
  "Huancavelica": [
    "ACOBAMBA",
    "ANGARAES y HUAYTARA",
    "CHURCAMPA",
    "HUANCAVELICA CASTRO VIRREYNA",
    "TAYACAJA",
  ],
  "Huánuco": [
    "HUÁNUCO",
    "AMBO",
    "TINGO MARÍA",
    "HUAMALÍES",
    "DOS DE MAYO",
    "YAROWILCA",
    "LAURICOCHA",
    "TOCACHE",
  ],
  "Ica": ["ICA"],
  "Junín": ["CENTRO (JUNIN)", "SELVA CENTRAL", "JUNIN"],
  "La Libertad": [
    "LA LIBERTAD ESTE",
    "LA LIBERTAD NORTE",
    "VALLE JEQUETEPEQUE",
    "LA LIBERTAD TRUJILLO",
    "PATAZ",
  ],
  "Lambayeque": ["LAMBAYEQUE"],
  "Lima": [
    "LIMA CENTRO",
    "LIMA ESTE CENTRAL",
    "LIMA NOR ESTE",
    "LIMA NORTE",
    "LIMA SUR",
    "LIMA PROVINCIAS",
  ],
  "Loreto": ["IQUITOS", "YURIMAGUAS"],
  "Madre de Dios": ["MADRE DE DIOS"],
  "Moquegua": ["MOQUEGUA"],
  "Pasco": ["PASCO", "OXAPAMPA", "DANIEL ALCIDES CARRIÓN"],
  "Piura": ["PIURA", "ALTO PIURA", "HUARMACA"],
  "Puno": [
    "AYMARA FRONTERA SUR",
    "EL COLLAO (Ilave)",
    "JULIACA",
    "LAGO AZUL PUNO",
    "NORTE PUNO (Jose Domingo Choquehuanca)",
    "LACUSTRE PUNO",
    "SAN ANTON - CARABAYA",
    "MELGAR",
  ],
  "San Martín": ["SAN MARTÍN", "ALTO MAYO"],
  "Tacna": ["TACNA"],
  "Tumbes": ["TUMBES"],
  "Ucayali": ["UCAYALI"],
};

export const DEPARTAMENTOS_LIST = Object.keys(REGIONES_ECLESIASTICAS);

export function normalizeGeoText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const CANONICAL_DEPARTAMENTO_MAP: Record<string, string> = Object.fromEntries(
  DEPARTAMENTOS_LIST.map((dep) => [normalizeGeoText(dep), dep]),
);

export function normalizeDepartamentoCanonico(
  departamento: string,
  provincia?: string,
): string {
  if (provincia && normalizeGeoText(provincia) === "callao") {
    return "Callao";
  }

  const normalized = normalizeGeoText(departamento);
  if (!normalized) return "";

  return CANONICAL_DEPARTAMENTO_MAP[normalized] ?? departamento.trim();
}

export function getRegionesPorUbicacion(
  departamento: string,
  provincia?: string,
): string[] {
  if (!departamento && !provincia) return [];
  const canonico = normalizeDepartamentoCanonico(departamento, provincia);
  return REGIONES_ECLESIASTICAS[canonico] ?? [];
}

export const TODAS_LAS_REGIONES: string[] = Array.from(
  new Set(Object.values(REGIONES_ECLESIASTICAS).flat()),
);
