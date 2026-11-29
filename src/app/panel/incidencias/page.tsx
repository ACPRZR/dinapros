"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Waves, Mountain, Home, Route, Zap, Droplets,
  Droplet, Package, Tent, HeartPulse, Wrench,
  LifeBuoy, ShowerHead, MoreHorizontal,
  Pencil, Copy, Check, ArrowLeft, ArrowRight,
  Info, HeartHandshake,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  TIPOS_AFECTACION,
  NECESIDADES_PRINCIPALES,
  NECESIDADES_URGENTES,
} from "@/types/database";
import type { Brigada } from "@/types/database";
import { normalizeDepartamentoCanonico } from "@/data/regiones_eclesiasticas";
import OptionCard from "@/components/option-card";
import TerritorialSelector, {
  type CentroPobladoModo,
  type TerritorialSelection,
} from "@/components/territorial-selector";

const TOTAL_STEPS = 5;

const AFECTACION_ICONS: Record<string, LucideIcon> = {
  "Inundación": Waves,
  "Huaico / Deslizamiento": Mountain,
  "Colapso de vivienda": Home,
  "Aislamiento vial": Route,
  "Corte de servicios básicos": Zap,
  "Desborde de río/quebrada": Droplets,
  "Otros": MoreHorizontal,
};

const NECESIDAD_ICONS: Record<string, LucideIcon> = {
  "Agua potable": Droplet,
  "Alimentos no perecibles": Package,
  "Carpas y abrigo": Tent,
  "Atención médica": HeartPulse,
  "Maquinaria de limpieza": Wrench,
  "Evacuación y rescate": LifeBuoy,
  "Kits de higiene": ShowerHead,
  "Otros": MoreHorizontal,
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
  tipos_afectacion: string[];
  tipo_afectacion_otro: string;
  cantidad_hogares: number;
  necesidades_principales: string[];
  necesidad_principal_otro: string;
  fecha_evento: string;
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
  tipos_afectacion: [],
  tipo_afectacion_otro: "",
  cantidad_hogares: 0,
  necesidades_principales: [],
  necesidad_principal_otro: "",
  fecha_evento: "",
  observaciones: "",
};

function expandSelection(items: string[], otroText: string): string[] {
  const otroTrimmed = otroText.trim();
  return items.map((item) =>
    item === "Otros" && otroTrimmed ? `Otros: ${otroTrimmed}` : item,
  );
}

export default function IncidenciasWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auditCode, setAuditCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [data, setData] = useState<FormData>(EMPTY_FORM);
  const [brigadaContact, setBrigadaContact] = useState<Brigada | null>(null);

  const hasUrgentNeed = data.necesidades_principales.some((n) =>
    NECESIDADES_URGENTES.includes(n),
  );

  // ---- Brigada contact for urgent needs ----
  useEffect(() => {
    let cancelled = false;

    async function loadBrigada() {
      if (!hasUrgentNeed || !data.departamento) {
        setBrigadaContact(null);
        return;
      }

      const supabase = createClient();

      if (data.region_eclesiastica) {
        const { data: byRegion } = await supabase
          .from("brigadas")
          .select("*")
          .eq("region_eclesiastica", data.region_eclesiastica)
          .limit(1)
          .maybeSingle();

        if (cancelled) return;
        if (byRegion) {
          setBrigadaContact(byRegion as Brigada);
          return;
        }
      }

      const deptCanonico = normalizeDepartamentoCanonico(
        data.departamento,
        data.provincia,
      );
      const { data: byDept } = await supabase
        .from("brigadas")
        .select("*")
        .eq("departamento", deptCanonico)
        .limit(1)
        .maybeSingle();

      if (cancelled) return;
      setBrigadaContact((byDept as Brigada | null) ?? null);
    }

    loadBrigada();
    return () => {
      cancelled = true;
    };
  }, [hasUrgentNeed, data.region_eclesiastica, data.departamento, data.provincia]);

  // ---- Step completion & inline hint ----
  function getMissingHint(): string | null {
    switch (step) {
      case 1:
        if (!data.distrito) {
          return "Selecciona departamento, provincia y distrito para continuar.";
        }
        if (data.centro_poblado_modo === "") {
          return "Selecciona un centro poblado o zona para continuar.";
        }
        if (!data.region_eclesiastica) {
          return "Selecciona la región para continuar.";
        }
        return null;
      case 2:
        if (data.tipos_afectacion.length === 0) {
          return "Marca al menos una afectación o problema para continuar.";
        }
        if (
          data.tipos_afectacion.includes("Otros") &&
          !data.tipo_afectacion_otro.trim()
        ) {
          return "Completa el detalle obligatorio de «Otros» para continuar.";
        }
        return null;
      case 3:
        if (data.cantidad_hogares < 0) {
          return "Ingresa una cantidad válida de hogares afectados.";
        }
        if (data.necesidades_principales.length === 0) {
          return "Marca al menos una necesidad principal para continuar.";
        }
        if (
          data.necesidades_principales.includes("Otros") &&
          !data.necesidad_principal_otro.trim()
        ) {
          return "Completa el detalle obligatorio de «Otros» para continuar.";
        }
        return null;
      case 4:
        if (!data.fecha_evento) {
          return "Selecciona la fecha del evento para continuar.";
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

  function toggleAfectacion(tipo: string) {
    setData((d) => {
      const exists = d.tipos_afectacion.includes(tipo);
      const next = exists
        ? d.tipos_afectacion.filter((item) => item !== tipo)
        : [...d.tipos_afectacion, tipo];
      return {
        ...d,
        tipos_afectacion: next,
        tipo_afectacion_otro: next.includes("Otros")
          ? d.tipo_afectacion_otro
          : "",
      };
    });
  }

  function toggleNecesidad(nec: string) {
    setData((d) => {
      const exists = d.necesidades_principales.includes(nec);
      const next = exists
        ? d.necesidades_principales.filter((item) => item !== nec)
        : [...d.necesidades_principales, nec];
      return {
        ...d,
        necesidades_principales: next,
        necesidad_principal_otro: next.includes("Otros")
          ? d.necesidad_principal_otro
          : "",
      };
    });
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    const supabase = createClient();

    const afectacionesExpandidas = expandSelection(
      data.tipos_afectacion,
      data.tipo_afectacion_otro,
    );
    const necesidadesExpandidas = expandSelection(
      data.necesidades_principales,
      data.necesidad_principal_otro,
    );

    const { data: result, error: insertError } = await supabase
      .from("incidencias")
      .insert({
        departamento: data.departamento || null,
        provincia: data.provincia || null,
        distrito: data.distrito || null,
        centro_poblado: data.centro_poblado.trim() || null,
        region_eclesiastica: data.region_eclesiastica || null,
        tipo_afectacion: afectacionesExpandidas.join(", "),
        tipos_afectacion: afectacionesExpandidas,
        cantidad_hogares: data.cantidad_hogares,
        necesidad_principal: necesidadesExpandidas.join(", "),
        necesidades_principales: necesidadesExpandidas,
        fecha_evento: data.fecha_evento,
        observaciones: data.observaciones.trim() || null,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Error al guardar incidencia:", insertError);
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

  const stepLabels = ["Ubicación", "Afectación", "Magnitud", "Fecha", "Resumen"];

  const afectacionesResumen = expandSelection(
    data.tipos_afectacion,
    data.tipo_afectacion_otro,
  );
  const necesidadesResumen = expandSelection(
    data.necesidades_principales,
    data.necesidad_principal_otro,
  );

  const HOGARES_PRESETS = [1, 5, 10, 25, 50, 100];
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
            Incidencia registrada
          </h2>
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
            <Link
              href={`/panel/ayudas?incidencia=${encodeURIComponent(auditCode)}`}
              className="flex items-center justify-center gap-2 border border-blue-200 bg-accent-soft text-accent-text font-semibold rounded-xl py-3 px-6 hover:bg-[#1D5FD6] hover:text-white hover:border-[#1D5FD6] transition-colors"
            >
              <HeartHandshake className="w-4 h-4" />
              Registrar ayuda para esta incidencia
            </Link>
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
            {/* STEP 1 — Ubicación */}
            {step === 1 && (
              <TerritorialSelector
                label="Ubicación"
                subtitle="¿Dónde ocurrió?"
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

            {/* STEP 2 — Tipo de Afectación (Multiselección) */}
            {step === 2 && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Afectación / Problemas
                    </h3>
                    <p className="text-sm text-dim mt-0.5">
                      ¿Qué ocurrió? Puedes seleccionar una o más opciones.
                    </p>
                  </div>
                  {data.tipos_afectacion.length > 0 && (
                    <span className="text-xs font-bold text-accent-text bg-accent-soft border border-blue-200 px-3 py-1 rounded-full">
                      {data.tipos_afectacion.length}{" "}
                      {data.tipos_afectacion.length === 1
                        ? "seleccionada"
                        : "seleccionadas"}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TIPOS_AFECTACION.map((tipo) => {
                    const Icon = AFECTACION_ICONS[tipo];
                    return (
                      <OptionCard
                        key={tipo}
                        icon={Icon ? <Icon className="w-6 h-6" /> : null}
                        label={tipo}
                        selected={data.tipos_afectacion.includes(tipo)}
                        multi
                        onClick={() => toggleAfectacion(tipo)}
                      />
                    );
                  })}
                </div>

                {data.tipos_afectacion.includes("Otros") && (
                  <div className="flex flex-col gap-1.5 mt-2 bg-[#F7FAFF] border border-blue-200 rounded-xl p-4">
                    <label className="text-sm font-semibold text-slate-700">
                      Especifique el detalle *
                    </label>
                    <input
                      type="text"
                      required
                      value={data.tipo_afectacion_otro}
                      onChange={(e) =>
                        setData((d) => ({
                          ...d,
                          tipo_afectacion_otro: e.target.value,
                        }))
                      }
                      placeholder="Describa cuál es la otra afectación…"
                      className={inputClass}
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 — Magnitud y Necesidades (Multiselección) */}
            {step === 3 && (
              <div className="flex flex-col gap-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Magnitud y necesidades prioritarias
                  </h3>
                  <p className="text-sm text-dim mt-0.5">
                    Estima los hogares afectados y marca las necesidades urgentes.
                  </p>
                </div>

                <div className="bg-[#F7FAFF] border border-blue-100 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
                  <label className="text-sm font-semibold text-slate-800">
                    Cantidad de hogares afectados
                  </label>
                  {/* 1-tap quick numeric presets */}
                  <div className="flex flex-wrap gap-2">
                    {HOGARES_PRESETS.map((preset) => {
                      const active = data.cantidad_hogares === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setData((d) => ({ ...d, cantidad_hogares: preset }))
                          }
                          className={`min-w-[52px] px-3.5 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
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
                    type="number"
                    min={0}
                    value={data.cantidad_hogares || ""}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        cantidad_hogares: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    placeholder="O escribe otra cantidad…"
                    className={`${inputClass} w-full max-w-xs`}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="text-sm font-semibold text-slate-800">
                        Necesidades principales de la zona
                      </label>
                      <p className="text-xs text-dim mt-0.5">
                        Puedes seleccionar una o más opciones.
                      </p>
                    </div>
                    {data.necesidades_principales.length > 0 && (
                      <span className="text-xs font-bold text-accent-text bg-accent-soft border border-blue-200 px-3 py-1 rounded-full">
                        {data.necesidades_principales.length}{" "}
                        {data.necesidades_principales.length === 1
                          ? "seleccionada"
                          : "seleccionadas"}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-1">
                    {NECESIDADES_PRINCIPALES.map((nec) => {
                      const Icon = NECESIDAD_ICONS[nec];
                      return (
                        <OptionCard
                          key={nec}
                          icon={Icon ? <Icon className="w-6 h-6" /> : null}
                          label={nec}
                          selected={data.necesidades_principales.includes(nec)}
                          multi
                          onClick={() => toggleNecesidad(nec)}
                        />
                      );
                    })}
                  </div>

                  {data.necesidades_principales.includes("Otros") && (
                    <div className="flex flex-col gap-1.5 mt-2 bg-[#F7FAFF] border border-blue-200 rounded-xl p-4">
                      <label className="text-sm font-semibold text-slate-700">
                        Especifique el detalle *
                      </label>
                      <input
                        type="text"
                        required
                        value={data.necesidad_principal_otro}
                        onChange={(e) =>
                          setData((d) => ({
                            ...d,
                            necesidad_principal_otro: e.target.value,
                          }))
                        }
                        placeholder="Describa cuál es la otra necesidad…"
                        className={inputClass}
                      />
                    </div>
                  )}
                </div>

                {brigadaContact && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                    <p className="text-sm font-bold text-amber-800 mb-1">
                      Necesidad urgente detectada
                    </p>
                    <p className="text-sm text-amber-900/90">
                      Contacta al responsable de la brigada de{" "}
                      {brigadaContact.region_eclesiastica ||
                        data.region_eclesiastica ||
                        data.departamento}
                      :
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {brigadaContact.nombre_responsable}
                      </p>
                      <a
                        href={`tel:${brigadaContact.telefono_responsable}`}
                        className="inline-flex items-center gap-1.5 text-sm bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-semibold px-4 py-2 rounded-xl transition-colors shadow-xs"
                      >
                        Llamar: {brigadaContact.telefono_responsable}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4 — Fecha y Detalle del suceso */}
            {step === 4 && (
              <div className="flex flex-col gap-5">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Fecha y detalle del suceso
                  </h3>
                  <p className="text-sm text-dim mt-0.5">
                    Indica cuándo ocurrió y agrega referencias útiles para el equipo de campo.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <label className="text-sm font-semibold text-slate-700">
                    ¿Cuándo sucedió?
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setData((d) => ({ ...d, fecha_evento: today }))
                      }
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                        data.fecha_evento === today
                          ? "bg-[#1D5FD6] text-white border-[#1D5FD6] shadow-sm shadow-blue-600/20"
                          : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50"
                      }`}
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setData((d) => ({ ...d, fecha_evento: yesterday }))
                      }
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                        data.fecha_evento === yesterday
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
                    value={data.fecha_evento}
                    onChange={(e) =>
                      setData((d) => ({ ...d, fecha_evento: e.target.value }))
                    }
                    className={`${inputClass} w-full max-w-xs`}
                  />
                </div>

                {!data.centro_poblado.trim() && (
                  <div className="flex items-start gap-2.5 bg-[#EFF6FF] border border-blue-200 rounded-xl p-3.5 text-xs text-slate-700">
                    <Info className="w-4 h-4 text-[#1D5FD6] shrink-0 mt-0.5" />
                    <p>
                      No indicaste un centro poblado en el paso de ubicación. Puedes
                      especificar aquí la zona, anexo, caserío o referencia exacta del
                      suceso.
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
                    placeholder="Describe detalles del suceso, zona, centro poblado o referencia…"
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
                    Puedes editar cualquier sección antes de confirmar el registro.
                  </p>
                </div>

                {error && (
                  <p className="text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <div className="flex flex-col gap-3">
                  <SummaryBlock
                    title="Ubicación"
                    onEdit={() => setStep(1)}
                    value={`${data.departamento} > ${data.provincia} > ${data.distrito}`}
                    lines={[
                      `Zona / Centro poblado: ${data.centro_poblado.trim() || "No especificado (ver Detalle del suceso)"}`,
                      `Región: ${data.region_eclesiastica}`,
                    ]}
                  />
                  <SummaryBlock
                    title="Afectación / Problemas"
                    onEdit={() => setStep(2)}
                    value={afectacionesResumen.join(", ")}
                  />
                  <SummaryBlock
                    title="Magnitud y necesidades"
                    onEdit={() => setStep(3)}
                    value={`${data.cantidad_hogares} hogares afectados`}
                    lines={[`Necesidades: ${necesidadesResumen.join(", ")}`]}
                  />
                  <SummaryBlock
                    title="Fecha y detalle del suceso"
                    onEdit={() => setStep(4)}
                    value={data.fecha_evento}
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
