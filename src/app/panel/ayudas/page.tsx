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
  Package, Droplets, Tent, HeartPulse, Wrench,
  ShowerHead, HeartHandshake, HardHat, MoreHorizontal,
  Building2, Search, Link2, Unlink, Info,
  Pencil, Copy, Check, ArrowLeft, ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIAS_AYUDA } from "@/types/database";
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
  "Alimentos y raciones": Package,
  "Agua y saneamiento": Droplets,
  "Techo y abrigo": Tent,
  "Salud y medicamentos": HeartPulse,
  "Herramientas y kits de limpieza": Wrench,
  "Higiene personal": ShowerHead,
  "Contención emocional": HeartHandshake,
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
  const [recentIncidencias, setRecentIncidencias] = useState<LinkedIncidencia[]>(
    [],
  );
  const [loadingRecents, setLoadingRecents] = useState(true);
  const autoSearchedParamRef = useRef<string | null>(null);

  const applyLinkedIncidencia = useCallback((inc: LinkedIncidencia) => {
    const regionesDepto = getRegionesPorUbicacion(
      inc.departamento || "",
      inc.provincia || undefined,
    );
    const regionResuelta =
      inc.region_eclesiastica ||
      (regionesDepto.length === 1 ? regionesDepto[0] : "");

    setLinkedIncidencia(inc);
    setCodigoBusqueda(inc.codigo_auditoria);
    setBusquedaError(null);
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
  }, []);

  // Cargar las 6 incidencias más recientes para selección de 1 toque
  useEffect(() => {
    let cancelled = false;

    async function loadRecentIncidencias() {
      const supabase = createClient();
      const { data: rows } = await supabase
        .from("incidencias")
        .select(
          "id, codigo_auditoria, departamento, provincia, distrito, centro_poblado, region_eclesiastica, tipo_afectacion, necesidad_principal, cantidad_hogares, fecha_evento",
        )
        .order("created_at", { ascending: false })
        .limit(6);

      if (cancelled) return;
      setRecentIncidencias((rows as LinkedIncidencia[]) || []);
      setLoadingRecents(false);
    }

    loadRecentIncidencias();
    return () => {
      cancelled = true;
    };
  }, []);

  const buscarIncidenciaPorCodigo = useCallback(
    async (rawCode: string) => {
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
          setBusquedaError(
            "No se pudo consultar la incidencia. Intenta de nuevo.",
          );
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

        applyLinkedIncidencia(found as LinkedIncidencia);
      } catch {
        setBusquedaError("Error de conexión al buscar la incidencia.");
      } finally {
        setBuscandoIncidencia(false);
      }
    },
    [applyLinkedIncidencia],
  );

  // Auto-buscar si viene ?incidencia=INC-...
  useEffect(() => {
    const param = searchParams.get("incidencia")?.trim();
    if (!param) return;
    if (autoSearchedParamRef.current === param) return;
    autoSearchedParamRef.current = param;

    let cancelled = false;
    async function autoLookup(code: string) {
      const supabase = createClient();
      const { data: found } = await supabase
        .from("incidencias")
        .select(
          "id, codigo_auditoria, departamento, provincia, distrito, centro_poblado, region_eclesiastica, tipo_afectacion, necesidad_principal, cantidad_hogares, fecha_evento",
        )
        .ilike("codigo_auditoria", code)
        .maybeSingle();

      if (cancelled) return;
      if (found) {
        applyLinkedIncidencia(found as LinkedIncidencia);
      } else {
        setCodigoBusqueda(code);
        setBusquedaError(
          `No se encontró ninguna incidencia con el código "${code}".`,
        );
      }
    }

    autoLookup(param);
    return () => {
      cancelled = true;
    };
  }, [searchParams, applyLinkedIncidencia]);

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

  function getMissingHint(): string | null {
    switch (step) {
      case 1:
        if (!data.distrito) {
          return "Vincula una incidencia o selecciona departamento, provincia y distrito.";
        }
        if (!linkedHasCompleteTerritory && data.centro_poblado_modo === "") {
          return "Selecciona un centro poblado o zona para continuar.";
        }
        if (!data.region_eclesiastica) {
          return "Selecciona la región para continuar.";
        }
        return null;
      case 2:
        if (!data.categoria_ayuda) {
          return "Selecciona una categoría de ayuda para continuar.";
        }
        if (
          Boolean(CATEGORIA_DETALLE[data.categoria_ayuda]) &&
          !data.categoria_ayuda_otro.trim()
        ) {
          return "Completa el detalle obligatorio para continuar.";
        }
        return null;
      case 3:
        if (!data.tipo_organizacion) {
          return "Selecciona la organización que entrega la ayuda.";
        }
        if (
          data.tipo_organizacion === "Otros" &&
          data.organizacion.trim().length < 2
        ) {
          return "Ingresa el nombre de la organización para continuar.";
        }
        if (!Number.isInteger(data.num_personas) || data.num_personas < 1) {
          return "Indica el número de personas alcanzadas (mínimo 1).";
        }
        return null;
      case 4:
        if (!data.fecha_entrega) {
          return "Selecciona la fecha de recepción o entrega para continuar.";
        }
        return null;
      default:
        return null;
    }
  }

  const missingHint = getMissingHint();
  const isNextDisabled = missingHint !== null;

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
  const PERSONAS_PRESETS = [10, 25, 50, 100, 200];
  const inputClass =
    "bg-slate-50/60 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all";

  if (step === 6 && auditCode) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-emerald-200 p-8 text-center shadow-xl shadow-blue-900/10">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">
            Ayuda registrada
          </h2>
          {data.incidencia_codigo && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-full px-3 py-1 inline-block mb-3">
              Vinculada a la incidencia {data.incidencia_codigo}
            </p>
          )}
          <p className="text-sm text-dim mb-6">
            Guarda este código para hacer seguimiento:
          </p>
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6">
            <p className="text-2xl font-extrabold text-emerald-800 font-mono tracking-wider">
              {auditCode}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={copyCode}
              className="flex items-center justify-center gap-2 bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3 px-6 shadow-sm shadow-blue-600/25 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copiado" : "Copiar código"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/panel")}
              className="border border-slate-200 bg-white text-slate-700 font-semibold rounded-xl py-3 px-6 hover:bg-slate-50 transition-colors cursor-pointer"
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
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto flex flex-col gap-5">
          {/* Progress stepper card with clickable completed steps */}
          <div className="bg-white rounded-2xl border border-edge p-4 shadow-sm">
            <div className="flex items-center gap-2">
              {stepLabels.map((label, i) => {
                const stepNum = i + 1;
                const isCompleted = stepNum < step;
                const isCurrent = stepNum === step;
                return (
                  <div key={i} className="flex items-center flex-1 last:flex-none">
                    {isCompleted ? (
                      <button
                        type="button"
                        onClick={() => setStep(stepNum)}
                        className="group flex items-center gap-2 rounded-full pr-2 py-0.5 hover:bg-blue-50 transition-colors cursor-pointer"
                        title={`Volver al paso ${stepNum}: ${label}`}
                      >
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-[#1D5FD6] text-white shadow-xs group-hover:bg-[#174DB3] transition-colors">
                          <Check className="w-3.5 h-3.5" strokeWidth={3} />
                        </div>
                        <span className="text-xs hidden sm:inline text-accent-text font-semibold group-hover:text-[#0F2C59] transition-colors">
                          {label}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            isCurrent
                              ? "bg-[#1D5FD6] text-white ring-4 ring-blue-100"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          {stepNum}
                        </div>
                        <span
                          className={`text-xs hidden sm:inline ${
                            isCurrent
                              ? "text-slate-900 font-bold"
                              : "text-slate-500 font-medium"
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                    )}
                    {i < stepLabels.length - 1 && (
                      <div
                        className={`flex-1 h-0.5 mx-2 rounded-full ${
                          stepNum < step ? "bg-[#1D5FD6]" : "bg-slate-200"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Step Card */}
          <div className="bg-white rounded-2xl border border-edge p-5 sm:p-7 shadow-sm">
            {/* STEP 1 — Destino */}
            {step === 1 && (
              <div className="flex flex-col gap-6">
                {/* Tarjeta de vinculación con incidencia */}
                <div className="bg-[#F4F8FF] border border-blue-200/80 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#1D5FD6] text-white flex items-center justify-center shrink-0">
                      <Link2 className="w-4 h-4" />
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      Vincular con incidencia registrada (opcional)
                    </h4>
                  </div>
                  <p className="text-xs text-dim">
                    Toca una incidencia reciente o ingresa su código para cargar automáticamente la ubicación y los datos del caso.
                  </p>

                  {!linkedIncidencia ? (
                    <div className="flex flex-col gap-3.5">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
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
                            className="w-full pl-10 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => buscarIncidenciaPorCodigo(codigoBusqueda)}
                          disabled={buscandoIncidencia || !codigoBusqueda.trim()}
                          className="bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-semibold rounded-xl px-4 py-2.5 text-sm disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer shadow-xs"
                        >
                          {buscandoIncidencia ? "Buscando…" : "Buscar"}
                        </button>
                      </div>
                      {busquedaError && (
                        <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                          {busquedaError}
                        </p>
                      )}

                      {/* 1-tap quick-select recent incidencias */}
                      <div className="pt-3 border-t border-blue-200/70 flex flex-col gap-2">
                        <p className="text-xs font-bold text-accent-text uppercase tracking-wide">
                          Incidencias recientes (selección en 1 toque)
                        </p>
                        {loadingRecents ? (
                          <p className="text-xs text-dim py-1">
                            Cargando incidencias recientes…
                          </p>
                        ) : recentIncidencias.length === 0 ? (
                          <p className="text-xs text-dim py-1">
                            No hay incidencias recientes registradas.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {recentIncidencias.map((inc) => {
                              const loc = [
                                inc.distrito || inc.departamento || "Sin distrito",
                                inc.centro_poblado ? `(${inc.centro_poblado})` : null,
                              ]
                                .filter(Boolean)
                                .join(" ");
                              return (
                                <button
                                  key={inc.id}
                                  type="button"
                                  onClick={() => applyLinkedIncidencia(inc)}
                                  className="text-left bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 hover:border-blue-400 hover:bg-blue-50/60 hover:shadow-xs transition-all cursor-pointer flex flex-col gap-0.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200/70 px-1.5 py-0.5 rounded">
                                      {inc.codigo_auditoria}
                                    </span>
                                    <span className="text-[11px] text-muted">
                                      {inc.fecha_evento}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-slate-800 truncate mt-0.5">
                                    {loc}
                                    {inc.region_eclesiastica
                                      ? ` · ${inc.region_eclesiastica}`
                                      : ""}
                                  </p>
                                  <p className="text-[11px] text-dim truncate">
                                    {inc.tipo_afectacion}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white border border-blue-200 rounded-xl p-4 flex flex-col gap-3 shadow-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block text-xs font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-md">
                            {linkedIncidencia.codigo_auditoria}
                          </span>
                          <p className="text-sm font-bold text-slate-900 mt-2">
                            {linkedHasCompleteTerritory
                              ? `${linkedIncidencia.departamento} > ${linkedIncidencia.provincia} > ${linkedIncidencia.distrito}`
                              : "Ubicación territorial pendiente de completar"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleDesvincular}
                          className="flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-50 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 border border-slate-200 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          Desvincular
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-800">
                        <p>
                          <span className="text-muted">Zona / Centro poblado: </span>
                          {data.centro_poblado.trim() ||
                            "No especificado (ver Detalle del suceso)"}
                        </p>
                        <p>
                          <span className="text-muted">Región: </span>
                          {data.region_eclesiastica || "Pendiente de seleccionar"}
                        </p>
                        <p>
                          <span className="text-muted">Afectación: </span>
                          {linkedIncidencia.tipo_afectacion}
                        </p>
                        <p>
                          <span className="text-muted">Necesidades: </span>
                          {linkedIncidencia.necesidad_principal}
                        </p>
                        <p>
                          <span className="text-muted">Hogares afectados: </span>
                          {linkedIncidencia.cantidad_hogares}
                        </p>
                        <p>
                          <span className="text-muted">Fecha del evento: </span>
                          {linkedIncidencia.fecha_evento}
                        </p>
                      </div>

                      {/* Si es registro antiguo sin región, permitir completarla sin re-elegir Dept/Prov/Dist */}
                      {linkedHasCompleteTerritory &&
                        !linkedIncidencia.region_eclesiastica && (
                          <div className="flex flex-col gap-1.5 pt-3 border-t border-slate-100">
                            <label className="text-xs font-semibold text-slate-700">
                              Región *{" "}
                              <span className="text-dim font-normal">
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
                              className={inputClass}
                            >
                              <option value="">Selecciona una región…</option>
                              {linkedRegionesDepto.length > 0 && (
                                <optgroup
                                  label={`Regiones de ${linkedDeptoCanonico}`}
                                >
                                  {linkedRegionesDepto.map((reg) => (
                                    <option key={reg} value={reg}>
                                      {reg}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              {linkedOtrasRegiones.length > 0 && (
                                <optgroup label="Otras regiones">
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
                          <div className="flex flex-col gap-1.5 pt-3 border-t border-slate-100">
                            <label className="text-xs font-semibold text-slate-700">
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
                              className={inputClass}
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
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    ¿Qué tipo de ayuda se entregó?
                  </h3>
                  <p className="text-sm text-dim mt-0.5">
                    Selecciona la categoría principal de asistencia humanitaria.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CATEGORIAS_AYUDA.map((cat) => {
                    const Icon = CATEGORIA_ICONS[cat];
                    return (
                      <OptionCard
                        key={cat}
                        icon={Icon ? <Icon className="w-6 h-6" /> : null}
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
                {CATEGORIA_DETALLE[data.categoria_ayuda] && (
                  <div className="flex flex-col gap-1.5 mt-2 bg-[#F7FAFF] border border-blue-200 rounded-xl p-4">
                    <label className="text-sm font-semibold text-slate-700">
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
                      placeholder={
                        CATEGORIA_DETALLE[data.categoria_ayuda].placeholder
                      }
                      className={inputClass}
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 — Organización y Alcance */}
            {step === 3 && (
              <div className="flex flex-col gap-5">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Organización y alcance
                  </h3>
                  <p className="text-sm text-dim mt-0.5">
                    Indica quién brindó la ayuda y cuántas personas fueron alcanzadas.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {(["LADP", "Otros"] as const).map((opcion) => {
                    const selected = data.tipo_organizacion === opcion;
                    const Icon = opcion === "LADP" ? Building2 : MoreHorizontal;
                    return (
                      <OptionCard
                        key={opcion}
                        icon={<Icon className="w-6 h-6" />}
                        label={opcion}
                        selected={selected}
                        onClick={() =>
                          setData((d) => ({
                            ...d,
                            tipo_organizacion: opcion,
                            organizacion:
                              opcion === "LADP" ? "" : d.organizacion,
                          }))
                        }
                      />
                    );
                  })}
                </div>

                {data.tipo_organizacion === "Otros" && (
                  <div className="bg-[#F7FAFF] border border-blue-200 rounded-2xl p-4 flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-slate-700">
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
                      className={inputClass}
                    />
                  </div>
                )}

                {data.tipo_organizacion !== "" && (
                  <div className="bg-[#F7FAFF] border border-blue-100 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
                    <label className="text-sm font-semibold text-slate-800">
                      Número de personas alcanzadas *
                    </label>
                    {/* 1-tap quick numeric presets */}
                    <div className="flex flex-wrap gap-2">
                      {PERSONAS_PRESETS.map((preset) => {
                        const active = data.num_personas === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setData((d) => ({ ...d, num_personas: preset }))
                            }
                            className={`min-w-[56px] px-3.5 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                              active
                                ? "bg-[#1D5FD6] text-white border-[#1D5FD6] shadow-sm shadow-blue-600/25"
                                : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50"
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={
                        data.num_personas > 0 ? String(data.num_personas) : ""
                      }
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        setData((d) => ({
                          ...d,
                          num_personas: digits ? parseInt(digits, 10) : 0,
                        }));
                      }}
                      placeholder="O escribe otra cantidad (Ej: 50)…"
                      className={`${inputClass} w-full max-w-xs`}
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 4 — Fecha y Detalle del suceso */}
            {step === 4 && (
              <div className="flex flex-col gap-5">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Fecha de recepción / entrega y detalle del suceso
                  </h3>
                  <p className="text-sm text-dim mt-0.5">
                    Confirma la fecha y agrega notas sobre el punto de entrega o beneficiarios.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <label className="text-sm font-semibold text-slate-700">
                    ¿Cuándo se entregó o recepcionó?
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setData((d) => ({ ...d, fecha_entrega: today }))
                      }
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                        data.fecha_entrega === today
                          ? "bg-[#1D5FD6] text-white border-[#1D5FD6] shadow-sm shadow-blue-600/20"
                          : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50"
                      }`}
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setData((d) => ({ ...d, fecha_entrega: yesterday }))
                      }
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                        data.fecha_entrega === yesterday
                          ? "bg-[#1D5FD6] text-white border-[#1D5FD6] shadow-sm shadow-blue-600/20"
                          : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50"
                      }`}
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
                    className={`${inputClass} w-full max-w-xs`}
                  />
                </div>

                {!data.centro_poblado.trim() && (
                  <div className="flex items-start gap-2.5 bg-[#EFF6FF] border border-blue-200 rounded-xl p-3.5 text-xs text-slate-700">
                    <Info className="w-4 h-4 text-[#1D5FD6] shrink-0 mt-0.5" />
                    <p>
                      No indicaste un centro poblado en el destino. Puedes detallar
                      aquí la zona, anexo, punto de entrega o referencia exacta.
                    </p>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-slate-700">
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
                    className={`${inputClass} resize-none`}
                  />
                  <span className="text-xs text-muted text-right">
                    {data.observaciones.length}/500
                  </span>
                </div>
              </div>
            )}

            {/* STEP 5 — Resumen */}
            {step === 5 && (
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Revisa los datos antes de guardar
                  </h3>
                  <p className="text-sm text-dim mt-0.5">
                    Verifica que toda la información sea correcta antes de confirmar.
                  </p>
                </div>

                {error && (
                  <p className="text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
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
                      `Región: ${data.region_eclesiastica}`,
                    ]}
                  />
                  <SummaryBlock
                    title="Categoría de ayuda"
                    onEdit={() => setStep(2)}
                    value={formatCategoria(
                      data.categoria_ayuda,
                      data.categoria_ayuda_otro,
                    )}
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
                  className="mt-2 bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3.5 transition-colors disabled:opacity-50 shadow-sm shadow-blue-600/25 cursor-pointer"
                >
                  {submitting ? "Guardando…" : "Confirmar y guardar"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky White Footer Bar */}
      {step < 5 && (
        <div className="sticky bottom-0 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] px-4 py-3">
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={step === 1}
                className="inline-flex items-center gap-1.5 text-slate-700 bg-white border border-slate-200 font-semibold text-sm rounded-xl px-4 py-2 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Atrás
              </button>

              {missingHint && (
                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 sm:hidden text-right">
                  {missingHint}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3">
              {missingHint && (
                <p className="hidden sm:block text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 text-right">
                  {missingHint}
                </p>
              )}
              <button
                type="button"
                onClick={handleNext}
                disabled={isNextDisabled}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl px-6 py-2.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
              >
                Siguiente <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
      {step === 5 && (
        <div className="sticky bottom-0 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] px-4 py-3">
          <div className="max-w-2xl mx-auto">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 text-slate-700 bg-white border border-slate-200 font-semibold text-sm rounded-xl px-4 py-2 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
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
    <div className="flex items-start justify-between gap-3 p-4 rounded-xl border border-blue-100 bg-[#F7FAFF]">
      <div className="flex-1 min-w-0">
        <p className="text-xs text-accent-text font-bold uppercase tracking-wide">
          {title}
        </p>
        <p className="text-sm font-bold text-slate-900 mt-1">{value || "—"}</p>
        {lines?.map((line, idx) => (
          <p key={idx} className="text-xs text-dim mt-1">
            {line}
          </p>
        ))}
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 hover:bg-[#1D5FD6] hover:text-white hover:border-[#1D5FD6] transition-colors cursor-pointer shrink-0"
        aria-label="Editar"
      >
        <Pencil className="w-3.5 h-3.5" />
        Editar
      </button>
    </div>
  );
}
