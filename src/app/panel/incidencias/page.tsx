"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity, Waves, Mountain, Layers, CloudRain, Sun, Flame,
  Home, Route, Zap, Droplets,
  Droplet, Package, Tent, ShowerHead, HeartPulse,
  HeartHandshake, Heart, Building2, Users, Wrench, LifeBuoy,
  MoreHorizontal,
  Pencil, Copy, Check, ArrowLeft, ArrowRight,
  Info,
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
  "Sismo": Activity,
  "Inundación": Waves,
  "Huayco": Mountain,
  "Deslizamiento": Layers,
  "Lluvias intensas": CloudRain,
  "Deficiencia hídrica": Sun,
  "Incendio forestal": Flame,
  "Colapso de vivienda": Home,
  "Aislamiento vial": Route,
  "Corte de servicios básicos": Zap,
  "Desborde de río/quebrada": Droplets,
  "Otros": MoreHorizontal,
};

const NECESIDAD_ICONS: Record<string, LucideIcon> = {
  "Agua segura": Droplet,
  "Alimentos": Package,
  "Alojamiento y abrigo": Tent,
  "Higiene y saneamiento": ShowerHead,
  "Salud": HeartPulse,
  "Apoyo psicosocial": HeartHandshake,
  "Acompañamiento espiritual": Heart,
  "Infraestructura": Building2,
  "Voluntariado": Users,
  "Maquinaria de limpieza": Wrench,
  "Evacuación y rescate": LifeBuoy,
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

  // ---- Step completion ----
  function nextDisabled() {
    switch (step) {
      case 1:
        return (
          !data.distrito ||
          !data.region_eclesiastica ||
          data.centro_poblado_modo === ""
        );
      case 2:
        return (
          data.tipos_afectacion.length === 0 ||
          (data.tipos_afectacion.includes("Otros") &&
            !data.tipo_afectacion_otro.trim())
        );
      case 3:
        return (
          data.cantidad_hogares < 0 ||
          data.necesidades_principales.length === 0 ||
          (data.necesidades_principales.includes("Otros") &&
            !data.necesidad_principal_otro.trim())
        );
      case 4:
        return !data.fecha_evento;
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

  if (step === 6 && auditCode) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 bg-fg/5">
        <div className="w-full max-w-md bg-card rounded-2xl border border-edge p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-fg mb-2">Incidencia registrada</h2>
          <p className="text-sm text-dim mb-6">Guarda este código para hacer seguimiento:</p>
          <div className="bg-accent/10 rounded-xl p-4 mb-6">
            <p className="text-2xl font-bold text-accent font-mono tracking-wider">{auditCode}</p>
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
            <Link
              href={`/panel/ayudas?incidencia=${encodeURIComponent(auditCode)}`}
              className="flex items-center justify-center gap-2 border border-accent/50 bg-accent/10 text-accent font-semibold rounded-lg py-2.5 px-6 hover:bg-accent hover:text-fg transition-colors"
            >
              <HeartHandshake className="w-4 h-4" />
              Registrar ayuda para esta incidencia
            </Link>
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
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i + 1 <= step ? "bg-accent text-fg" : "bg-fg/10 text-dim"}`}>
                  {i + 1}
                </div>
                <span className={`text-xs hidden sm:inline ${i + 1 <= step ? "text-accent font-medium" : "text-dim"}`}>{label}</span>
              </div>
              {i < stepLabels.length - 1 && <div className={`flex-1 h-0.5 mx-2 ${i + 1 < step ? "bg-accent" : "bg-fg/10"}`} />}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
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
                  <h3 className="text-lg font-bold text-fg">Afectación / Eventos</h3>
                  <p className="text-sm text-fg/60 mt-0.5">
                    ¿Qué ocurrió? Puedes seleccionar una o más opciones.
                  </p>
                </div>
                {data.tipos_afectacion.length > 0 && (
                  <span className="text-xs font-semibold text-accent bg-accent/10 border border-accent/30 px-2.5 py-1 rounded-full">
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
                      icon={Icon ? <Icon className="w-8 h-8" /> : null}
                      label={tipo}
                      selected={data.tipos_afectacion.includes(tipo)}
                      multi
                      onClick={() => toggleAfectacion(tipo)}
                    />
                  );
                })}
              </div>

              {data.tipos_afectacion.includes("Otros") && (
                <div className="flex flex-col gap-1 mt-2">
                  <label className="text-sm font-medium text-fg">Especifique el detalle *</label>
                  <input
                    type="text"
                    required
                    value={data.tipo_afectacion_otro}
                    onChange={(e) =>
                      setData((d) => ({ ...d, tipo_afectacion_otro: e.target.value }))
                    }
                    placeholder="Describa cuál es la otra afectación…"
                    className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 3 — Magnitud y Necesidades (Multiselección) */}
          {step === 3 && (
            <div className="flex flex-col gap-5">
              <h3 className="text-lg font-bold text-fg">Magnitud y necesidades prioritarias</h3>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-fg">Cantidad de hogares afectados</label>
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
                  className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent w-full max-w-xs"
                />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-sm font-medium text-fg">
                      Necesidades principales de la zona
                    </label>
                    <p className="text-xs text-fg/60 mt-0.5">
                      ¿Cuáles son las necesidades principales? Puedes seleccionar una o más opciones.
                    </p>
                  </div>
                  {data.necesidades_principales.length > 0 && (
                    <span className="text-xs font-semibold text-accent bg-accent/10 border border-accent/30 px-2.5 py-1 rounded-full">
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
                        icon={Icon ? <Icon className="w-8 h-8" /> : null}
                        label={nec}
                        selected={data.necesidades_principales.includes(nec)}
                        multi
                        onClick={() => toggleNecesidad(nec)}
                      />
                    );
                  })}
                </div>

                {data.necesidades_principales.includes("Otros") && (
                  <div className="flex flex-col gap-1 mt-2">
                    <label className="text-sm font-medium text-fg">Especifique el detalle *</label>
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
                      className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                )}
              </div>

              {brigadaContact && (
                <div className="bg-accent/10 border border-accent/30 rounded-xl p-4">
                  <p className="text-sm font-bold text-accent mb-1">⚠ Necesidad urgente detectada</p>
                  <p className="text-sm text-fg/70">
                    Contacta al responsable de la brigada de{" "}
                    {brigadaContact.region_eclesiastica ||
                      data.region_eclesiastica ||
                      data.departamento}
                    :
                  </p>
                  <div className="mt-2 flex flex-col gap-1">
                    <p className="text-sm font-semibold text-fg">
                      {brigadaContact.nombre_responsable}
                    </p>
                    <a
                      href={`tel:${brigadaContact.telefono_responsable}`}
                      className="text-sm text-accent font-medium hover:underline"
                    >
                      📞 {brigadaContact.telefono_responsable}
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4 — Fecha y Detalle del suceso */}
          {step === 4 && (
            <div className="flex flex-col gap-5">
              <h3 className="text-lg font-bold text-fg">Fecha y detalle del suceso</h3>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-fg">¿Cuándo sucedió?</label>
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setData((d) => ({ ...d, fecha_evento: today }))}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${data.fecha_evento === today ? "bg-accent text-fg" : "bg-fg/10 text-dim hover:bg-fg/20"}`}
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    onClick={() => setData((d) => ({ ...d, fecha_evento: yesterday }))}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${data.fecha_evento === yesterday ? "bg-accent text-fg" : "bg-fg/10 text-dim hover:bg-fg/20"}`}
                  >
                    Ayer
                  </button>
                </div>
                <input
                  type="date"
                  max={today}
                  value={data.fecha_evento}
                  onChange={(e) => setData((d) => ({ ...d, fecha_evento: e.target.value }))}
                  className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent w-full max-w-xs"
                />
              </div>

              {!data.centro_poblado.trim() && (
                <div className="flex items-start gap-2.5 bg-accent/10 border border-accent/30 rounded-xl p-3.5 text-xs text-fg/80">
                  <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <p>
                    No indicaste un centro poblado en el paso de ubicación. Puedes
                    especificar aquí la zona, anexo, caserío o referencia exacta del
                    suceso.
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
                  onChange={(e) => setData((d) => ({ ...d, observaciones: e.target.value }))}
                  placeholder="Describe detalles del suceso, zona, centro poblado o referencia…"
                  className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                />
                <span className="text-xs text-dim text-right">{data.observaciones.length}/500</span>
              </div>
            </div>
          )}

          {/* STEP 5 — Resumen */}
          {step === 5 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-bold text-fg">Revisa los datos antes de guardar</h3>
              {error && <p className="text-sm text-red-500 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}
              <div className="flex flex-col gap-3">
                <SummaryBlock
                  title="Ubicación"
                  onEdit={() => setStep(1)}
                  value={`${data.departamento} > ${data.provincia} > ${data.distrito}`}
                  lines={[
                    `Zona / Centro poblado: ${data.centro_poblado.trim() || "No especificado (ver Detalle del suceso)"}`,
                    `Región Eclesiástica: ${data.region_eclesiastica}`,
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
        <p className="text-xs text-fg/60 font-medium uppercase tracking-wide">{title}</p>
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
