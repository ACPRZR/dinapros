"use client";

import {
  Suspense,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity, Waves, Mountain, Layers, CloudRain, Sun, Flame,
  Package, Droplets, Tent, HeartPulse,
  ShowerHead, HeartHandshake, Heart, HandHeart, Users, HardHat, MoreHorizontal,
  Building2, Search, Link2, Unlink, Info,
  Pencil, Copy, Check, ArrowLeft, ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORIAS_AYUDA_EVENTOS,
  CATEGORIAS_AYUDA_NECESIDADES,
} from "@/types/database";
import {
  getRegionesPorUbicacion,
  normalizeDepartamentoCanonico,
  TODAS_LAS_REGIONES,
} from "@/data/regiones_eclesiasticas";
import OptionCard from "@/components/option-card";
import TerritorialSelector, {
  type CentroPobladoModo,
  type TerritorialSelection,
} from "@/components/territorial-selector";

const TOTAL_STEPS = 5;

const CATEGORIA_ICONS: Record<string, LucideIcon> = {
  "Sismo": Activity,
  "Inundación": Waves,
  "Huayco": Mountain,
  "Deslizamiento": Layers,
  "Lluvias intensas": CloudRain,
  "Deficiencia hídrica": Sun,
  "Incendio forestal": Flame,
  "Agua segura": Droplets,
  "Alimentos": Package,
  "Alojamiento y abrigo": Tent,
  "Higiene y saneamiento": ShowerHead,
  "Salud": HeartPulse,
  "Apoyo psicosocial": HeartHandshake,
  "Acompañamiento espiritual": Heart,
  "Infraestructura": Building2,
  "Voluntariado": Users,
  "Contención emocional": HandHeart,
  "Limpieza / Remoción de escombros": HardHat,
  "Otros": MoreHorizontal,
};

// Categories that require a free-text detail when selected
const CATEGORIA_DETALLE: Record<string, { label: string; placeholder: string }> = {
  "Contención emocional": {
    label: "Detalle de la contención emocional *",
    placeholder: "Ej. Acompañamiento a 20 familias, charla grupal, atención a niños…",
  },
  "Limpieza / Remoción de escombros": {
    label: "Detalle de la limpieza / remoción de escombros *",
    placeholder: "Ej. Retiro de lodo en 5 viviendas, limpieza de la calle principal…",
  },
  "Otros": {
    label: "Especifique el detalle *",
    placeholder: "Describa cuál es la otra opción…",
  },
};

function formatCategoria(categoria: string, detalle: string): string {
  const detalleTrim = detalle.trim();
  return CATEGORIA_DETALLE[categoria] && detalleTrim
    ? `${categoria}: ${detalleTrim}`
    : categoria;
}

type LinkedIncidencia = {
  id: string;
  codigo_auditoria: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  centro_poblado: string | null;
  region_eclesiastica: string | null;
  tipo_afectacion: string;
  necesidad_principal: string;
  cantidad_hogares: number;
  fecha_evento: string;
};

type FormData = {
  departamento: string;
  departamentoId: string;
  provincia: string;
  provinciaId: string;
  distrito: string;
  distritoId: string;
  centro_poblado: string;
  centro_poblado_modo: CentroPobladoModo;
  region_eclesiastica: string;
  incidencia_id: string | null;
  incidencia_codigo: string | null;
  categoria_ayuda: string;
  categoria_ayuda_otro: string;
  tipo_organizacion: "" | "LADP" | "Otros";
  organizacion: string;
  num_personas: number;
  fecha_entrega: string;
  observaciones: string;
};

const EMPTY_FORM: FormData = {
  departamento: "",
  departamentoId: "",
  provincia: "",
  provinciaId: "",
  distrito: "",
  distritoId: "",
  centro_poblado: "",
  centro_poblado_modo: "",
  region_eclesiastica: "",
  incidencia_id: null,
  incidencia_codigo: null,
  categoria_ayuda: "",
  categoria_ayuda_otro: "",
  tipo_organizacion: "",
  organizacion: "",
  num_personas: 0,
  fecha_entrega: "",
  observaciones: "",
};

export default function AyudasWizardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center p-6">
          <p className="text-sm text-dim">Cargando formulario…</p>
        </div>
      }
    >
      <AyudasWizardContent />
    </Suspense>
  );
}

function AyudasWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auditCode, setAuditCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [data, setData] = useState<FormData>(EMPTY_FORM);

  // Vinculación por código de incidencia
  const [codigoBusqueda, setCodigoBusqueda] = useState("");
  const [buscandoIncidencia, setBuscandoIncidencia] = useState(false);
  const [busquedaError, setBusquedaError] = useState<string | null>(null);
  const [linkedIncidencia, setLinkedIncidencia] =
    useState<LinkedIncidencia | null>(null);
  const autoSearchedParamRef = useRef<string | null>(null);

  const buscarIncidenciaPorCodigo = useCallback(async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      setBusquedaError("Ingresa un código de incidencia para buscar.");
      return;
    }

    setBuscandoIncidencia(true);
    setBusquedaError(null);

    try {
      const supabase = createClient();
      const { data: found, error: fetchError } = await supabase
        .from("incidencias")
        .select(
          "id, codigo_auditoria, departamento, provincia, distrito, centro_poblado, region_eclesiastica, tipo_afectacion, necesidad_principal, cantidad_hogares, fecha_evento",
        )
        .ilike("codigo_auditoria", trimmed)
        .maybeSingle();

      if (fetchError) {
        console.error("Error al buscar incidencia:", fetchError);
        setBusquedaError("No se pudo consultar la incidencia. Intenta de nuevo.");
        setBuscandoIncidencia(false);
        return;
      }

      if (!found) {
        setBusquedaError(
          `No se encontró ninguna incidencia con el código "${trimmed}".`,
        );
        setBuscandoIncidencia(false);
        return;
      }

      const inc = found as LinkedIncidencia;
      const regionesDepto = getRegionesPorUbicacion(
        inc.departamento || "",
        inc.provincia || undefined,
      );
      const regionResuelta =
        inc.region_eclesiastica ||
        (regionesDepto.length === 1 ? regionesDepto[0] : "");

      setLinkedIncidencia(inc);
      setCodigoBusqueda(inc.codigo_auditoria);
      setData((d) => ({
        ...d,
        incidencia_id: inc.id,
        incidencia_codigo: inc.codigo_auditoria,
        departamento: inc.departamento || "",
        departamentoId: "",
        provincia: inc.provincia || "",
        provinciaId: "",
        distrito: inc.distrito || "",
        distritoId: "",
        centro_poblado: inc.centro_poblado || "",
        centro_poblado_modo: inc.centro_poblado ? "catalogo" : "sin_datos",
        region_eclesiastica: regionResuelta,
      }));
    } catch {
      setBusquedaError("Error de conexión al buscar la incidencia.");
    } finally {
      setBuscandoIncidencia(false);
    }
  }, []);

  // Auto-buscar si viene ?incidencia=INC-...
  useEffect(() => {
    const param = searchParams.get("incidencia")?.trim();
    if (!param) return;
    if (autoSearchedParamRef.current === param) return;
    autoSearchedParamRef.current = param;
    setCodigoBusqueda(param);
    buscarIncidenciaPorCodigo(param);
  }, [searchParams, buscarIncidenciaPorCodigo]);

  function handleDesvincular() {
    setLinkedIncidencia(null);
    setCodigoBusqueda("");
    setBusquedaError(null);
    setData((d) => ({
      ...d,
      incidencia_id: null,
      incidencia_codigo: null,
      departamento: "",
      departamentoId: "",
      provincia: "",
      provinciaId: "",
      distrito: "",
      distritoId: "",
      centro_poblado: "",
      centro_poblado_modo: "",
      region_eclesiastica: "",
    }));
  }

  const linkedRegionesDepto = useMemo(() => {
    if (!linkedIncidencia?.departamento) return [];
    return getRegionesPorUbicacion(
      linkedIncidencia.departamento,
      linkedIncidencia.provincia || undefined,
    );
  }, [linkedIncidencia]);

  const linkedOtrasRegiones = useMemo(
    () => TODAS_LAS_REGIONES.filter((r) => !linkedRegionesDepto.includes(r)),
    [linkedRegionesDepto],
  );

  const linkedDeptoCanonico = useMemo(() => {
    if (!linkedIncidencia?.departamento) return "";
    return normalizeDepartamentoCanonico(
      linkedIncidencia.departamento,
      linkedIncidencia.provincia || undefined,
    );
  }, [linkedIncidencia]);

  const linkedHasCompleteTerritory = Boolean(
    linkedIncidencia && linkedIncidencia.distrito,
  );

  function nextDisabled() {
    switch (step) {
      case 1:
        return (
          !data.distrito ||
          !data.region_eclesiastica ||
          (!linkedHasCompleteTerritory && data.centro_poblado_modo === "")
        );
      case 2:
        return (
          !data.categoria_ayuda ||
          (Boolean(CATEGORIA_DETALLE[data.categoria_ayuda]) &&
            !data.categoria_ayuda_otro.trim())
        );
      case 3:
        if (!data.tipo_organizacion) return true;
        if (
          data.tipo_organizacion === "Otros" &&
          data.organizacion.trim().length < 2
        ) {
          return true;
        }
        return !Number.isInteger(data.num_personas) || data.num_personas < 1;
      case 4:
        return !data.fecha_entrega;
      default:
        return false;
    }
  }

  const [{ today, yesterday }] = useState(() => {
    const now = Date.now();
    return {
      today: new Date(now).toISOString().split("T")[0],
      yesterday: new Date(now - 86400000).toISOString().split("T")[0],
    };
  });

  function handleNext() {
    if (step < TOTAL_STEPS) setStep(step + 1);
  }
  function handleBack() {
    if (step > 1) setStep(step - 1);
  }

  const handleTerritorialChange = useCallback((sel: TerritorialSelection) => {
    setData((d) => ({
      ...d,
      departamento: sel.departamento,
      departamentoId: sel.departamentoId,
      provincia: sel.provincia,
      provinciaId: sel.provinciaId,
      distrito: sel.distrito,
      distritoId: sel.distritoId,
      centro_poblado: sel.centroPoblado,
      centro_poblado_modo: sel.centroPobladoModo,
      region_eclesiastica: sel.regionEclesiastica,
    }));
  }, []);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    const supabase = createClient();
    const categoriaFinal = formatCategoria(
      data.categoria_ayuda,
      data.categoria_ayuda_otro,
    );

    const organizacionFinal =
      data.tipo_organizacion === "LADP" ? "LADP" : data.organizacion.trim();

    const { data: result, error: insertError } = await supabase
      .from("ayudas")
      .insert({
        departamento: data.departamento || null,
        provincia: data.provincia || null,
        distrito: data.distrito || null,
        centro_poblado: data.centro_poblado.trim() || null,
        region_eclesiastica: data.region_eclesiastica || null,
        incidencia_id: data.incidencia_id,
        incidencia_codigo: data.incidencia_codigo,
        categoria_ayuda: categoriaFinal,
        organizacion: organizacionFinal,
        fecha_entrega: data.fecha_entrega,
        num_personas: data.num_personas,
        observaciones: data.observaciones.trim() || null,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Error al guardar ayuda:", insertError);
      setError(
        `Error al guardar: ${insertError.message || "Verifica tu conexión e intenta de nuevo."}`,
      );
      setSubmitting(false);
      return;
    }

    setAuditCode(result.codigo_auditoria);
    setStep(6);
    setSubmitting(false);
  }

  function copyCode() {
    if (!auditCode) return;
    navigator.clipboard.writeText(auditCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const stepLabels = ["Destino", "Categoría", "Organización", "Fecha", "Resumen"];

  if (step === 6 && auditCode) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 bg-fg/5">
        <div className="w-full max-w-md bg-card rounded-2xl border border-edge p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-fg mb-2">Ayuda registrada</h2>
          {data.incidencia_codigo && (
            <p className="text-xs font-medium text-accent bg-accent/10 border border-accent/30 rounded-full px-3 py-1 inline-block mb-3">
              Vinculada a la incidencia {data.incidencia_codigo}
            </p>
          )}
          <p className="text-sm text-dim mb-6">
            Guarda este código para hacer seguimiento:
          </p>
          <div className="bg-accent/10 rounded-xl p-4 mb-6">
            <p className="text-2xl font-bold text-accent font-mono tracking-wider">
              {auditCode}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={copyCode}
              className="flex items-center justify-center gap-2 bg-accent text-fg font-semibold rounded-lg py-2.5 px-6 hover:bg-hover hover:text-base transition-colors"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copiado" : "Copiar código"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/panel")}
              className="border border-edge text-fg font-semibold rounded-lg py-2.5 px-6 hover:bg-hover hover:text-base transition-colors"
            >
              Volver al panel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Progress bar */}
      <div className="bg-card border-b border-edge px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          {stepLabels.map((label, i) => (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i + 1 <= step ? "bg-accent text-fg" : "bg-fg/10 text-dim"}`}
                >
                  {i + 1}
                </div>
                <span
                  className={`text-xs hidden sm:inline ${i + 1 <= step ? "text-accent font-medium" : "text-dim"}`}
                >
                  {label}
                </span>
              </div>
              {i < stepLabels.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 ${i + 1 < step ? "bg-accent" : "bg-fg/10"}`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          {/* STEP 1 — Destino */}
          {step === 1 && (
            <div className="flex flex-col gap-6">
              {/* Tarjeta de vinculación con incidencia */}
              <div className="bg-card border border-edge rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-accent" />
                  <h4 className="text-sm font-semibold text-fg">
                    Vincular con incidencia registrada (opcional)
                  </h4>
                </div>
                <p className="text-xs text-fg/60">
                  Si esta ayuda responde a una incidencia ya registrada, ingresa su
                  código para cargar automáticamente la ubicación y los datos del caso.
                </p>

                {!linkedIncidencia ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-dim absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={codigoBusqueda}
                          onChange={(e) => {
                            setCodigoBusqueda(e.target.value);
                            if (busquedaError) setBusquedaError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              buscarIncidenciaPorCodigo(codigoBusqueda);
                            }
                          }}
                          placeholder="Ej. INC-2026-00001"
                          className="w-full pl-9 bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => buscarIncidenciaPorCodigo(codigoBusqueda)}
                        disabled={buscandoIncidencia || !codigoBusqueda.trim()}
                        className="bg-accent text-fg font-semibold rounded-lg px-4 py-2 text-sm hover:bg-hover hover:text-base disabled:opacity-40 transition-colors whitespace-nowrap"
                      >
                        {buscandoIncidencia ? "Buscando…" : "Buscar"}
                      </button>
                    </div>
                    {busquedaError && (
                      <p className="text-xs text-red-500 bg-red-500/10 rounded-lg px-3 py-2">
                        {busquedaError}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="bg-accent/10 border border-accent/30 rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block text-xs font-mono font-bold text-accent bg-base/70 border border-accent/30 px-2.5 py-0.5 rounded">
                          {linkedIncidencia.codigo_auditoria}
                        </span>
                        <p className="text-sm font-semibold text-fg mt-2">
                          {linkedHasCompleteTerritory
                            ? `${linkedIncidencia.departamento} > ${linkedIncidencia.provincia} > ${linkedIncidencia.distrito}`
                            : "Ubicación territorial pendiente de completar"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDesvincular}
                        className="flex items-center gap-1 text-xs font-medium text-fg/70 hover:text-red-400 border border-edge rounded-lg px-2.5 py-1.5 transition-colors"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        Desvincular
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-fg/80">
                      <p>
                        <span className="text-fg/50">Zona / Centro poblado: </span>
                        {data.centro_poblado.trim() ||
                          "No especificado (ver Detalle del suceso)"}
                      </p>
                      <p>
                        <span className="text-fg/50">Región Eclesiástica: </span>
                        {data.region_eclesiastica || "Pendiente de seleccionar"}
                      </p>
                      <p>
                        <span className="text-fg/50">Afectación: </span>
                        {linkedIncidencia.tipo_afectacion}
                      </p>
                      <p>
                        <span className="text-fg/50">Necesidades: </span>
                        {linkedIncidencia.necesidad_principal}
                      </p>
                      <p>
                        <span className="text-fg/50">Hogares afectados: </span>
                        {linkedIncidencia.cantidad_hogares}
                      </p>
                      <p>
                        <span className="text-fg/50">Fecha del evento: </span>
                        {linkedIncidencia.fecha_evento}
                      </p>
                    </div>

                    {/* Si es registro antiguo sin región, permitir completarla sin re-elegir Dept/Prov/Dist */}
                    {linkedHasCompleteTerritory &&
                      !linkedIncidencia.region_eclesiastica && (
                        <div className="flex flex-col gap-1 pt-2 border-t border-edge">
                          <label className="text-xs font-medium text-fg">
                            Región Eclesiástica *{" "}
                            <span className="text-fg/60 font-normal">
                              (la incidencia vinculada no tiene región registrada)
                            </span>
                          </label>
                          <select
                            value={data.region_eclesiastica}
                            onChange={(e) =>
                              setData((d) => ({
                                ...d,
                                region_eclesiastica: e.target.value,
                              }))
                            }
                            className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                          >
                            <option value="">Selecciona una región eclesiástica…</option>
                            {linkedRegionesDepto.length > 0 && (
                              <optgroup
                                label={`Regiones eclesiásticas de ${linkedDeptoCanonico}`}
                              >
                                {linkedRegionesDepto.map((reg) => (
                                  <option key={reg} value={reg}>
                                    {reg}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {linkedOtrasRegiones.length > 0 && (
                              <optgroup label="Otras regiones eclesiásticas">
                                {linkedOtrasRegiones.map((reg) => (
                                  <option key={reg} value={reg}>
                                    {reg}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </div>
                      )}

                    {/* Permitir completar centro poblado opcionalmente si la incidencia no lo traía */}
                    {linkedHasCompleteTerritory &&
                      !linkedIncidencia.centro_poblado && (
                        <div className="flex flex-col gap-1 pt-2 border-t border-edge">
                          <label className="text-xs font-medium text-fg/80">
                            Zona / Centro poblado (referencia en ubicación)
                          </label>
                          <input
                            type="text"
                            value={data.centro_poblado}
                            onChange={(e) =>
                              setData((d) => ({
                                ...d,
                                centro_poblado: e.target.value,
                              }))
                            }
                            placeholder="Ej. Anexo, caserío o sector…"
                            className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                          />
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* Selector territorial manual cuando no hay incidencia vinculada con territorio completo */}
              {!linkedHasCompleteTerritory && (
                <TerritorialSelector
                  label="Destino"
                  subtitle="¿A dónde se entregó?"
                  value={{
                    departamento: data.departamento,
                    departamentoId: data.departamentoId,
                    provincia: data.provincia,
                    provinciaId: data.provinciaId,
                    distrito: data.distrito,
                    distritoId: data.distritoId,
                    centroPoblado: data.centro_poblado,
                    centroPobladoModo: data.centro_poblado_modo,
                    regionEclesiastica: data.region_eclesiastica,
                  }}
                  onChange={handleTerritorialChange}
                />
              )}
            </div>
          )}

          {/* STEP 2 — Categoría de Ayuda */}
          {step === 2 && (
            <div className="flex flex-col gap-5">
              <h3 className="text-lg font-bold text-fg">
                ¿Qué tipo de ayuda se entregó?
              </h3>

              <div className="flex flex-col gap-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-fg/60">
                  Eventos
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CATEGORIAS_AYUDA_EVENTOS.map((cat) => {
                    const Icon = CATEGORIA_ICONS[cat];
                    return (
                      <OptionCard
                        key={cat}
                        icon={Icon ? <Icon className="w-8 h-8" /> : null}
                        label={cat}
                        selected={data.categoria_ayuda === cat}
                        onClick={() =>
                          setData((d) => ({
                            ...d,
                            categoria_ayuda: cat,
                            categoria_ayuda_otro:
                              cat === d.categoria_ayuda
                                ? d.categoria_ayuda_otro
                                : "",
                          }))
                        }
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-fg/60">
                  Necesidades
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CATEGORIAS_AYUDA_NECESIDADES.map((cat) => {
                    const Icon = CATEGORIA_ICONS[cat];
                    return (
                      <OptionCard
                        key={cat}
                        icon={Icon ? <Icon className="w-8 h-8" /> : null}
                        label={cat}
                        selected={data.categoria_ayuda === cat}
                        onClick={() =>
                          setData((d) => ({
                            ...d,
                            categoria_ayuda: cat,
                            categoria_ayuda_otro:
                              cat === d.categoria_ayuda
                                ? d.categoria_ayuda_otro
                                : "",
                          }))
                        }
                      />
                    );
                  })}
                </div>
              </div>

              {CATEGORIA_DETALLE[data.categoria_ayuda] && (
                <div className="flex flex-col gap-1 mt-2">
                  <label className="text-sm font-medium text-fg">
                    {CATEGORIA_DETALLE[data.categoria_ayuda].label}
                  </label>
                  <input
                    type="text"
                    required
                    value={data.categoria_ayuda_otro}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        categoria_ayuda_otro: e.target.value,
                      }))
                    }
                    placeholder={CATEGORIA_DETALLE[data.categoria_ayuda].placeholder}
                    className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 3 — Organización y Alcance */}
          {step === 3 && (
            <div className="flex flex-col gap-5">
              <h3 className="text-lg font-bold text-fg">Organización y alcance</h3>

              <div className="grid grid-cols-2 gap-3">
                {(["LADP", "Otros"] as const).map((opcion) => {
                  const selected = data.tipo_organizacion === opcion;
                  const Icon = opcion === "LADP" ? Building2 : MoreHorizontal;
                  return (
                    <button
                      key={opcion}
                      type="button"
                      onClick={() =>
                        setData((d) => ({
                          ...d,
                          tipo_organizacion: opcion,
                          organizacion: opcion === "LADP" ? "" : d.organizacion,
                        }))
                      }
                      className={`group flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border-2 transition-all min-h-[120px] ${
                        selected
                          ? "border-[#0066CC] bg-[#0066CC]/15 text-[#FFFFFF]"
                          : "border-edge bg-card text-[#FFFFFF] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] hover:border-[#F5F5F7]"
                      }`}
                    >
                      <Icon
                        className={`w-8 h-8 transition-colors ${
                          selected
                            ? "text-[#0066CC]"
                            : "text-[#FFFFFF] group-hover:text-[#1D1D1F]"
                        }`}
                      />
                      <span className="text-sm font-semibold text-center leading-tight">
                        {opcion}
                      </span>
                    </button>
                  );
                })}
              </div>

              {data.tipo_organizacion === "Otros" && (
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-fg">
                    Nombre de la organización que brinda la ayuda *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={data.organizacion}
                    onChange={(e) =>
                      setData((d) => ({ ...d, organizacion: e.target.value }))
                    }
                    placeholder="Ej: Municipio, Cruz Roja, ONG…"
                    className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              )}

              {data.tipo_organizacion !== "" && (
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-fg">
                    Número de personas alcanzadas *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={data.num_personas > 0 ? String(data.num_personas) : ""}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      setData((d) => ({
                        ...d,
                        num_personas: digits ? parseInt(digits, 10) : 0,
                      }));
                    }}
                    placeholder="Ej: 50"
                    className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent w-full max-w-xs"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 4 — Fecha y Detalle del suceso */}
          {step === 4 && (
            <div className="flex flex-col gap-5">
              <h3 className="text-lg font-bold text-fg">
                Fecha de recepción / entrega y detalle del suceso
              </h3>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-fg">
                  ¿Cuándo se entregó o recepcionó?
                </label>
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() =>
                      setData((d) => ({ ...d, fecha_entrega: today }))
                    }
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${data.fecha_entrega === today ? "bg-accent text-fg" : "bg-fg/10 text-dim hover:bg-fg/20"}`}
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setData((d) => ({ ...d, fecha_entrega: yesterday }))
                    }
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${data.fecha_entrega === yesterday ? "bg-accent text-fg" : "bg-fg/10 text-dim hover:bg-fg/20"}`}
                  >
                    Ayer
                  </button>
                </div>
                <input
                  type="date"
                  max={today}
                  value={data.fecha_entrega}
                  onChange={(e) =>
                    setData((d) => ({ ...d, fecha_entrega: e.target.value }))
                  }
                  className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent w-full max-w-xs"
                />
              </div>

              {!data.centro_poblado.trim() && (
                <div className="flex items-start gap-2.5 bg-accent/10 border border-accent/30 rounded-xl p-3.5 text-xs text-fg/80">
                  <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <p>
                    No indicaste un centro poblado en el destino. Puedes detallar
                    aquí la zona, anexo, punto de entrega o referencia exacta.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-fg">
                  Detalle del suceso (opcional)
                </label>
                <textarea
                  maxLength={500}
                  rows={4}
                  value={data.observaciones}
                  onChange={(e) =>
                    setData((d) => ({ ...d, observaciones: e.target.value }))
                  }
                  placeholder="Describe detalles del suceso, entrega, zona o referencia…"
                  className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                />
                <span className="text-xs text-dim text-right">
                  {data.observaciones.length}/500
                </span>
              </div>
            </div>
          )}

          {/* STEP 5 — Resumen */}
          {step === 5 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-bold text-fg">
                Revisa los datos antes de guardar
              </h3>
              {error && (
                <p className="text-sm text-red-500 bg-red-500/10 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
              <div className="flex flex-col gap-3">
                <SummaryBlock
                  title="Destino"
                  onEdit={() => setStep(1)}
                  value={`${data.departamento} > ${data.provincia} > ${data.distrito}`}
                  lines={[
                    ...(data.incidencia_codigo
                      ? [`Incidencia vinculada: ${data.incidencia_codigo}`]
                      : []),
                    `Zona / Centro poblado: ${data.centro_poblado.trim() || "No especificado (ver Detalle del suceso)"}`,
                    `Región Eclesiástica: ${data.region_eclesiastica}`,
                  ]}
                />
                <SummaryBlock
                  title="Categoría de ayuda"
                  onEdit={() => setStep(2)}
                  value={
                    formatCategoria(data.categoria_ayuda, data.categoria_ayuda_otro)
                  }
                />
                <SummaryBlock
                  title="Organización"
                  onEdit={() => setStep(3)}
                  value={
                    data.tipo_organizacion === "LADP"
                      ? "LADP"
                      : data.organizacion.trim()
                  }
                  lines={[`${data.num_personas} personas alcanzadas`]}
                />
                <SummaryBlock
                  title="Fecha y detalle del suceso"
                  onEdit={() => setStep(4)}
                  value={data.fecha_entrega}
                  lines={[
                    data.observaciones.trim()
                      ? `Detalle del suceso: ${data.observaciones.trim()}`
                      : "Sin detalle adicional",
                  ]}
                />
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="mt-2 bg-accent text-fg font-bold rounded-lg py-3 hover:bg-hover hover:text-base transition-colors disabled:opacity-50"
              >
                {submitting ? "Guardando…" : "Confirmar y guardar"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      {step < 5 && (
        <div className="sticky bottom-0 bg-card border-t border-edge px-4 py-3">
          <div className="max-w-2xl mx-auto flex justify-between">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className="flex items-center gap-1 text-dim font-medium text-sm hover:text-fg disabled:opacity-30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Atrás
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={nextDisabled()}
              className="flex items-center gap-1 bg-accent text-fg font-semibold rounded-lg px-6 py-2 text-sm hover:bg-hover hover:text-base disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Siguiente <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {step === 5 && (
        <div className="sticky bottom-0 bg-card border-t border-edge px-4 py-3">
          <div className="max-w-2xl mx-auto">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1 text-dim font-medium text-sm hover:text-fg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Atrás
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryBlock({
  title,
  value,
  lines,
  onEdit,
}: {
  title: string;
  value: string;
  lines?: string[];
  onEdit: () => void;
}) {
  return (
    <div className="flex items-start justify-between p-4 rounded-xl border border-edge bg-card">
      <div className="flex-1">
        <p className="text-xs text-fg/60 font-medium uppercase tracking-wide">
          {title}
        </p>
        <p className="text-sm font-semibold text-fg mt-1">{value || "—"}</p>
        {lines?.map((line, idx) => (
          <p key={idx} className="text-xs text-fg/70 mt-1">
            {line}
          </p>
        ))}
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="p-2 text-dim hover:text-accent transition-colors"
        aria-label="Editar"
      >
        <Pencil className="w-4 h-4" />
      </button>
    </div>
  );
}
