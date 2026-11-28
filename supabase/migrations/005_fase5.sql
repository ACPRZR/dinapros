-- ============================================================
-- DINAPROS — Fase 5: Regiones, Centros Poblados, Multiselección y Vinculación
-- ============================================================
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Incidencias: añadir región eclesiástica, centro poblado y arreglos multiselección
ALTER TABLE public.incidencias ADD COLUMN IF NOT EXISTS region_eclesiastica text;
ALTER TABLE public.incidencias ADD COLUMN IF NOT EXISTS centro_poblado text;
ALTER TABLE public.incidencias ADD COLUMN IF NOT EXISTS tipos_afectacion text[];
ALTER TABLE public.incidencias ADD COLUMN IF NOT EXISTS necesidades_principales text[];

CREATE INDEX IF NOT EXISTS idx_incidencias_region_eclesiastica
  ON public.incidencias(region_eclesiastica);

-- 2. Ayudas: añadir región eclesiástica, centro poblado y vinculación a incidencia
ALTER TABLE public.ayudas ADD COLUMN IF NOT EXISTS region_eclesiastica text;
ALTER TABLE public.ayudas ADD COLUMN IF NOT EXISTS centro_poblado text;
ALTER TABLE public.ayudas ADD COLUMN IF NOT EXISTS incidencia_id uuid REFERENCES public.incidencias(id) ON DELETE SET NULL;
ALTER TABLE public.ayudas ADD COLUMN IF NOT EXISTS incidencia_codigo text;

CREATE INDEX IF NOT EXISTS idx_ayudas_region_eclesiastica
  ON public.ayudas(region_eclesiastica);
CREATE INDEX IF NOT EXISTS idx_ayudas_incidencia_id
  ON public.ayudas(incidencia_id);
CREATE INDEX IF NOT EXISTS idx_ayudas_incidencia_codigo
  ON public.ayudas(incidencia_codigo);

-- 3. Centros Poblados: soportar catálogo distrital sin requerir sector_id
ALTER TABLE public.centros_poblados ALTER COLUMN sector_id DROP NOT NULL;
ALTER TABLE public.centros_poblados ADD COLUMN IF NOT EXISTS departamento text;
ALTER TABLE public.centros_poblados ADD COLUMN IF NOT EXISTS provincia text;
ALTER TABLE public.centros_poblados ADD COLUMN IF NOT EXISTS distrito text;
ALTER TABLE public.centros_poblados ADD COLUMN IF NOT EXISTS ubigeo_distrito text;

CREATE INDEX IF NOT EXISTS idx_centros_poblados_ubigeo
  ON public.centros_poblados(ubigeo_distrito);
CREATE INDEX IF NOT EXISTS idx_centros_poblados_ubicacion
  ON public.centros_poblados(departamento, provincia, distrito);

-- 4. Asegurar permisos estándar para rol authenticated (necesario en entornos Supabase locales)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================
-- Notas de importación masiva de centros poblados por distrito:
-- ============================================================
-- 1. Prepara un CSV con las columnas:
--    nombre, departamento, provincia, distrito, ubigeo_distrito, codigo_territorial, activo
--    donde ubigeo_distrito coincide con el id del distrito en ubigeo_peru.json
--    (o el código UBIGEO oficial si luego se estandariza) y distrito coincide con su nombre.
-- 2. En Supabase Dashboard → Table Editor → centros_poblados → Import data from CSV,
--    o mediante SQL (COPY / INSERT masivo):
--
--    INSERT INTO public.centros_poblados
--      (nombre, departamento, provincia, distrito, ubigeo_distrito, codigo_territorial, activo)
--    VALUES
--      ('Nombre del Centro Poblado', 'Lima', 'Lima', 'Ate', '3930', 'CP-3930-001', true);
--
-- 3. El selector territorial consulta automáticamente los registros activos por
--    ubigeo_distrito y nombre de distrito, combinándolos con el catálogo local.
