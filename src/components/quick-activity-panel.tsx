"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  HeartHandshake,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ActivityTab = "incidencias" | "ayudas" | "brigadas";

type QuickIncidencia = {
  id: string;
  codigo_auditoria: string;
  tipo_afectacion: string;
  cantidad_hogares: number;
  necesidad_principal: string;
  fecha_evento: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  centro_poblado: string | null;
  region_eclesiastica: string | null;
};

type QuickAyuda = {
  id: string;
  codigo_auditoria: string;
  categoria_ayuda: string;
  organizacion: string;
  num_personas: number;
  fecha_entrega: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  centro_poblado: string | null;
  region_eclesiastica: string | null;
  incidencia_codigo: string | null;
};

type QuickBrigada = {
  id: string;
  codigo_brigada: string;
  nombre_brigada: string;
  nombre_responsable: string;
  telefono_responsable: string;
  departamento: string | null;
  region_eclesiastica: string | null;
};

function buildLocationLine(item: {
  distrito?: string | null;
  provincia?: string | null;
  departamento?: string | null;
  centro_poblado?: string | null;
  region_eclesiastica?: string | null;
}): string {
  const geo = [item.distrito, item.centro_poblado, item.region_eclesiastica]
    .filter(Boolean)
    .join(" · ");
  if (geo) return geo;
  const fallback = [item.departamento, item.provincia]
    .filter(Boolean)
    .join(" > ");
  return fallback || "Ubicación sin especificar";
}

export default function QuickActivityPanel() {
  const [activeTab, setActiveTab] = useState<ActivityTab>("incidencias");
  const [incidencias, setIncidencias] = useState<QuickIncidencia[]>([]);
  const [ayudas, setAyudas] = useState<QuickAyuda[]>([]);
  const [brigadas, setBrigadas] = useState<QuickBrigada[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async () => {
    const supabase = createClient();
    const [incRes, ayuRes, briRes] = await Promise.all([
      supabase
        .from("incidencias")
        .select(
          "id, codigo_auditoria, tipo_afectacion, cantidad_hogares, necesidad_principal, fecha_evento, departamento, provincia, distrito, centro_poblado, region_eclesiastica",
        )
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("ayudas")
        .select(
          "id, codigo_auditoria, categoria_ayuda, organizacion, num_personas, fecha_entrega, departamento, provincia, distrito, centro_poblado, region_eclesiastica, incidencia_codigo",
        )
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("brigadas")
        .select(
          "id, codigo_brigada, nombre_brigada, nombre_responsable, telefono_responsable, departamento, region_eclesiastica",
        )
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    return {
      incidencias: (incRes.data as QuickIncidencia[]) || [],
      ayudas: (ayuRes.data as QuickAyuda[]) || [],
      brigadas: (briRes.data as QuickBrigada[]) || [],
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      const data = await fetchAll();
      if (cancelled) return;
      setIncidencias(data.incidencias);
      setAyudas(data.ayudas);
      setBrigadas(data.brigadas);
      setLoading(false);
    }

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [fetchAll]);

  async function handleRefresh() {
    setRefreshing(true);
    const data = await fetchAll();
    setIncidencias(data.incidencias);
    setAyudas(data.ayudas);
    setBrigadas(data.brigadas);
    setLoading(false);
    setRefreshing(false);
  }

  const tabs: {
    key: ActivityTab;
    label: string;
    count: number;
    icon: typeof AlertTriangle;
  }[] = [
    {
      key: "incidencias",
      label: "Incidencias recientes",
      count: incidencias.length,
      icon: AlertTriangle,
    },
    {
      key: "ayudas",
      label: "Ayudas recientes",
      count: ayudas.length,
      icon: HeartHandshake,
    },
    {
      key: "brigadas",
      label: "Brigadas activas",
      count: brigadas.length,
      icon: Users,
    },
  ];

  return (
    <section className="bg-white border border-edge rounded-2xl shadow-sm overflow-hidden">
      {/* Soft blue-tinted header */}
      <div className="bg-[#F7FAFF] border-b border-edge px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Consulta rápida (1 toque)
          </h2>
          <p className="text-xs sm:text-sm text-dim">
            Presiona una pestaña para revisar los últimos registros sin escribir.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3.5 py-2 hover:bg-blue-50 hover:border-blue-300 hover:text-accent-text transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#1D5FD6] ${refreshing ? "animate-spin" : ""}`}
            />
            Actualizar
          </button>

          <Link
            href="/panel/buscar"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-accent-text bg-accent-soft border border-blue-200 rounded-xl px-3.5 py-2 hover:bg-[#1D5FD6] hover:text-white hover:border-[#1D5FD6] transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            Ver buscador completo
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="p-5">
        {/* Clean segmented 1-tap category tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 bg-[#EBF2FC] p-1.5 rounded-xl mb-5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer ${
                  active
                    ? "bg-white text-[#133A7C] font-bold shadow-sm"
                    : "text-slate-600 font-medium hover:text-slate-900 hover:bg-white/60"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? "text-[#1D5FD6]" : "text-slate-500"}`}
                  />
                  <span className="truncate">{t.label}</span>
                </span>
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    active
                      ? "bg-[#E8F1FD] text-[#1D4ED8]"
                      : "bg-white/70 text-slate-600"
                  }`}
                >
                  {loading ? "…" : t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Data cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 rounded-xl bg-slate-100 border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Incidencias list */}
            {activeTab === "incidencias" &&
              (incidencias.length === 0 ? (
                <p className="text-sm text-dim text-center py-8">
                  Aún no hay incidencias registradas.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {incidencias.map((inc) => (
                    <div
                      key={inc.id}
                      className="bg-white hover:bg-[#F7FAFF] border border-slate-200/80 hover:border-blue-300 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-md">
                            {inc.codigo_auditoria}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-muted">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {inc.fecha_evento}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-slate-900 leading-snug">
                          {inc.tipo_afectacion}
                        </p>

                        <p className="inline-flex items-start gap-1.5 text-xs text-dim">
                          <MapPin className="w-3.5 h-3.5 text-[#1D5FD6] shrink-0 mt-0.5" />
                          <span>{buildLocationLine(inc)}</span>
                        </p>

                        <p className="text-xs text-dim">
                          <span className="font-semibold text-slate-800">
                            {inc.cantidad_hogares} hogares
                          </span>{" "}
                          · {inc.necesidad_principal}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 flex justify-end">
                        <Link
                          href={`/panel/ayudas?incidencia=${encodeURIComponent(inc.codigo_auditoria)}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#1D5FD6] hover:bg-[#174DB3] text-white rounded-lg px-3.5 py-1.5 transition-colors shadow-xs"
                        >
                          Registrar ayuda
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {/* Ayudas list */}
            {activeTab === "ayudas" &&
              (ayudas.length === 0 ? (
                <p className="text-sm text-dim text-center py-8">
                  Aún no hay entregas de ayuda registradas.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ayudas.map((ayu) => (
                    <div
                      key={ayu.id}
                      className="bg-white hover:bg-[#F7FAFF] border border-slate-200/80 hover:border-blue-300 rounded-xl p-4 flex flex-col gap-1.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                            {ayu.codigo_auditoria}
                          </span>
                          {ayu.incidencia_codigo && (
                            <span className="text-xs font-mono font-medium text-rose-700 bg-rose-50 border border-rose-200/70 px-2 py-0.5 rounded-md">
                              Caso: {ayu.incidencia_codigo}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {ayu.fecha_entrega}
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-900 leading-snug">
                        {ayu.categoria_ayuda}
                      </p>

                      <p className="inline-flex items-start gap-1.5 text-xs text-dim">
                        <MapPin className="w-3.5 h-3.5 text-[#1D5FD6] shrink-0 mt-0.5" />
                        <span>{buildLocationLine(ayu)}</span>
                      </p>

                      <p className="text-xs text-dim">
                        <span className="font-semibold text-slate-800">
                          {ayu.organizacion}
                        </span>{" "}
                        · {ayu.num_personas} personas alcanzadas
                      </p>
                    </div>
                  ))}
                </div>
              ))}

            {/* Brigadas list */}
            {activeTab === "brigadas" &&
              (brigadas.length === 0 ? (
                <p className="text-sm text-dim text-center py-8">
                  Aún no hay brigadas registradas.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {brigadas.map((bri) => (
                    <div
                      key={bri.id}
                      className="bg-white hover:bg-[#F7FAFF] border border-slate-200/80 hover:border-blue-300 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          {bri.codigo_brigada ? (
                            <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md">
                              {bri.codigo_brigada}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                              Brigada activa
                            </span>
                          )}
                          {bri.region_eclesiastica && (
                            <span className="text-xs font-semibold text-accent-text">
                              {bri.region_eclesiastica}
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold text-slate-900">
                          {bri.nombre_brigada}
                        </p>

                        <p className="text-xs text-dim">
                          Responsable:{" "}
                          <span className="font-semibold text-slate-800">
                            {bri.nombre_responsable}
                          </span>
                          {bri.departamento ? ` · ${bri.departamento}` : ""}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-medium text-slate-700">
                          {bri.telefono_responsable}
                        </span>
                        <a
                          href={`tel:${bri.telefono_responsable}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#1D5FD6] hover:bg-[#174DB3] text-white rounded-lg px-3.5 py-1.5 transition-colors shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Llamar
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
          </>
        )}
      </div>
    </section>
  );
}
