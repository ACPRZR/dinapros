/**
 * Catálogo local opcional de centros poblados indexado por el ID de distrito
 * de `src/data/ubigeo_peru.json` (o UBIGEO de 6 dígitos si se migra el catálogo).
 *
 * Cómo poblar desde un dataset externo de centros poblados por distrito:
 * 1. Agrupa los nombres de centros poblados por el `id` del distrito correspondiente
 *    en `ubigeo_peru.json` (ej. `"3930": ["Huaycán", "Santa Clara", ...]`).
 * 2. Para catálogos extensos (miles de registros), se recomienda importarlos en la tabla
 *    `public.centros_poblados` de Supabase (ver `supabase/migrations/005_fase5.sql`);
 *    `TerritorialSelector` combina automáticamente los resultados remotos con este mapa local.
 */
export const CENTROS_POBLADOS_POR_UBIGEO: Record<string, string[]> = {};

export function getLocalCentrosPoblados(distritoId: string): string[] {
  if (!distritoId) return [];
  return CENTROS_POBLADOS_POR_UBIGEO[distritoId] ?? [];
}
