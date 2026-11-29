// ============================================================
// DINAPROS — Tipos de la base de datos
// ============================================================

export type UserRole = "usuario" | "admin";

export type UserWithRole = {
  user_id: string;
  role: UserRole;
  email: string;
  nombre: string | null;
};

export type Sector = {
  id: string;
  nombre: string;
  distrito: string | null;
  provincia: string | null;
  created_at: string;
};

export type CentroPoblado = {
  id: string;
  sector_id: string | null;
  nombre: string;
  codigo_territorial: string | null;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  ubigeo_distrito: string | null;
  activo: boolean;
  created_at: string;
};

export type Incidencia = {
  id: string;
  codigo_auditoria: string;
  centro_poblado_id: string | null;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  centro_poblado: string | null;
  region_eclesiastica: string | null;
  tipo_afectacion: string;
  tipos_afectacion: string[] | null;
  cantidad_hogares: number;
  necesidad_principal: string;
  necesidades_principales: string[] | null;
  fecha_evento: string;
  observaciones: string | null;
  created_at: string;
  created_by: string | null;
};

export type Ayuda = {
  id: string;
  codigo_auditoria: string;
  centro_poblado_id: string | null;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  centro_poblado: string | null;
  region_eclesiastica: string | null;
  incidencia_id: string | null;
  incidencia_codigo: string | null;
  categoria_ayuda: string;
  organizacion: string;
  fecha_entrega: string;
  num_personas: number;
  observaciones: string | null;
  created_at: string;
  created_by: string | null;
};

export type Brigada = {
  id: string;
  codigo_brigada: string;
  sector_id: string | null;
  departamento: string | null;
  region_eclesiastica: string | null;
  nombre_brigada: string;
  nombre_responsable: string;
  documento_responsable: string | null;
  telefono_responsable: string;
  contacto_secundario: string | null;
  created_at: string;
  created_by: string | null;
};

export type MiembroBrigada = {
  id: string;
  brigada_id: string;
  nombre_completo: string;
  documento: string | null;
  telefono: string;
  rol: string | null;
  created_at: string;
};

// ============================================================
// Listas cerradas (para las tarjetas del asistente)
// ============================================================

export const TIPOS_AFECTACION = [
  "Sismo",
  "Inundación",
  "Huayco",
  "Deslizamiento",
  "Lluvias intensas",
  "Deficiencia hídrica",
  "Incendio forestal",
  "Colapso de vivienda",
  "Aislamiento vial",
  "Corte de servicios básicos",
  "Desborde de río/quebrada",
  "Otros",
] as const;

export const NECESIDADES_PRINCIPALES = [
  "Agua segura",
  "Alimentos",
  "Alojamiento y abrigo",
  "Higiene y saneamiento",
  "Salud",
  "Apoyo psicosocial",
  "Acompañamiento espiritual",
  "Infraestructura",
  "Voluntariado",
  "Maquinaria de limpieza",
  "Evacuación y rescate",
  "Otros",
] as const;

// Necesidades que activan el aviso de contacto de brigada
export const NECESIDADES_URGENTES = [
  "Evacuación y rescate",
  "Salud",
  "Atención médica",
];

export const CATEGORIAS_AYUDA_EVENTOS = [
  "Sismo",
  "Inundación",
  "Huayco",
  "Deslizamiento",
  "Lluvias intensas",
  "Deficiencia hídrica",
  "Incendio forestal",
] as const;

export const CATEGORIAS_AYUDA_NECESIDADES = [
  "Agua segura",
  "Alimentos",
  "Alojamiento y abrigo",
  "Higiene y saneamiento",
  "Salud",
  "Apoyo psicosocial",
  "Acompañamiento espiritual",
  "Infraestructura",
  "Voluntariado",
  "Contención emocional",
  "Limpieza / Remoción de escombros",
  "Otros",
] as const;

export const CATEGORIAS_AYUDA = [
  ...CATEGORIAS_AYUDA_EVENTOS,
  ...CATEGORIAS_AYUDA_NECESIDADES,
] as const;
