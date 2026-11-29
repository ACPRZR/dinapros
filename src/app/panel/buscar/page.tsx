"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  AlertCircle,
  ArrowRight,
  Heart,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";

type RecordTipo = "incidencia" | "ayuda" | "brigada";
type CategoryFilter = "todos" | RecordTipo;

type SearchResult = {
  id: string;
  tipo: RecordTipo;
  codigo: string;
  titulo: string;
  detalle: string;
  subdetalle?: string;
  incidenciaCodigo?: string | null;
  fecha: string;
  createdAt: string;
};

function formatUbicacion(row: {
  departamento?: string | null;
  provincia?: string | null;
  distrito?: string | null;
  centro_poblado?: string | null;
  region_eclesiastica?: string | null;
  legacyName?: string | null;
}): { ubicacion: string; extra?: string } {
  const parts = [row.departamento, row.provincia, row.distrito].filter(Boolean);
  const baseUbicacion =
    parts.length > 0 ? parts.join(" > ") : row.legacyName || "—";

  const extraParts: string[] = [];
  if (row.centro_poblado) {
    extraParts.push(`Zona: ${row.centro_poblado}`);
  }
  if (row.region_eclesiastica) {
    extraParts.push(`Región: ${row.region_eclesiastica}`);
  }

  return {
    ubicacion: baseUbicacion,
    extra: extraParts.length > 0 ? extraParts.join(" · ") : undefined,
  };
}

async function queryRecords(term?: string): Promise<SearchResult[]> {
  const supabase = createClient();
  const cleanTerm = term?.trim() || "";
  const isFiltered = cleanTerm.length > 0;

  let incQuery = supabase
    .from("incidencias")
    .select(
      "id, codigo_auditoria, tipo_afectacion, fecha_evento, departamento, provincia, distrito, centro_poblado, region_eclesiastica, created_at, centros_poblados(nombre)",
    )
    .order("created_at", { ascending: false })
    .limit(isFiltered ? 30 : 12);

  let ayuQuery = supabase
    .from("ayudas")
    .select(
      "id, codigo_auditoria, categoria_ayuda, organizacion, fecha_entrega, departamento, provincia, distrito, centro_poblado, region_eclesiastica, incidencia_codigo, created_at, centros_poblados(nombre)",
    )
    .order("created_at", { ascending: false })
    .limit(isFiltered ? 30 : 12);

  let briQuery = supabase
    .from("brigadas")
    .select(
      "id, codigo_brigada, nombre_brigada, nombre_responsable, departamento, region_eclesiastica, created_at, sectores(nombre)",
    )
    .order("created_at", { ascending: false })
    .limit(isFiltered ? 30 : 12);

  if (isFiltered) {
    const safe = cleanTerm.replace(/,/g, " ");
    incQuery = incQuery.or(
      `codigo_auditoria.ilike.%${safe}%,distrito.ilike.%${safe}%,departamento.ilike.%${safe}%,region_eclesiastica.ilike.%${safe}%,tipo_afectacion.ilike.%${safe}%`,
    );
    ayuQuery = ayuQuery.or(
      `codigo_auditoria.ilike.%${safe}%,incidencia_codigo.ilike.%${safe}%,distrito.ilike.%${safe}%,departamento.ilike.%${safe}%,region_eclesiastica.ilike.%${safe}%,organizacion.ilike.%${safe}%,categoria_ayuda.ilike.%${safe}%`,
    );
    briQuery = briQuery.or(
      `codigo_brigada.ilike.%${safe}%,nombre_brigada.ilike.%${safe}%,nombre_responsable.ilike.%${safe}%,departamento.ilike.%${safe}%,region_eclesiastica.ilike.%${safe}%`,
    );
  }

  const [incRes, ayuRes, briRes] = await Promise.all([
    incQuery,
    ayuQuery,
    briQuery,
  ]);

  const found: SearchResult[] = [];

  for (const r of incRes.data || []) {
    const cp = Array.isArray(r.centros_poblados)
      ? r.centros_poblados[0]
      : r.centros_poblados;
    const { ubicacion, extra } = formatUbicacion({
      departamento: r.departamento,
      provincia: r.provincia,
      distrito: r.distrito,
      centro_poblado: r.centro_poblado,
      region_eclesiastica: r.region_eclesiastica,
      legacyName: (cp as { nombre: string } | null)?.nombre,
    });
    found.push({
      id: `inc-${r.id}`,
      tipo: "incidencia",
      codigo: r.codigo_auditoria,
      titulo: r.tipo_afectacion,
      detalle: ubicacion,
      subdetalle: extra,
      fecha: r.fecha_evento,
      createdAt: r.created_at || "",
    });
  }

  for (const r of ayuRes.data || []) {
    const cp = Array.isArray(r.centros_poblados)
      ? r.centros_poblados[0]
      : r.centros_poblados;
    const { ubicacion, extra } = formatUbicacion({
      departamento: r.departamento,
      provincia: r.provincia,
      distrito: r.distrito,
      centro_poblado: r.centro_poblado,
      region_eclesiastica: r.region_eclesiastica,
      legacyName: (cp as { nombre: string } | null)?.nombre,
    });
    found.push({
      id: `ayu-${r.id}`,
      tipo: "ayuda",
      codigo: r.codigo_auditoria,
      titulo: r.categoria_ayuda,
      detalle: `${r.organizacion} → ${ubicacion}`,
      subdetalle: extra,
      incidenciaCodigo: r.incidencia_codigo,
      fecha: r.fecha_entrega,
      createdAt: r.created_at || "",
    });
  }

  for (const r of briRes.data || []) {
    const sec = Array.isArray(r.sectores) ? r.sectores[0] : r.sectores;
    const territoryParts = [
      r.departamento,
      r.region_eclesiastica ? `Región: ${r.region_eclesiastica}` : null,
    ].filter(Boolean);
    const territory =
      territoryParts.length > 0
        ? territoryParts.join(" · ")
        : (sec as { nombre: string } | null)?.nombre || "—";
    found.push({
      id: `bri-${r.id}`,
      tipo: "brigada",
      codigo: r.codigo_brigada || "BRIGADA",
      titulo: r.nombre_brigada,
      detalle: `${r.nombre_responsable} · ${territory}`,
      fecha: "",
      createdAt: r.created_at || "",
    });
  }

  found.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return found;
}

export default function BuscarPage() {
  const [query, setQuery] = useState("");
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("todos");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      const recent = await queryRecords();
      if (cancelled) return;
      setResults(recent);
      setLoading(false);
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = useCallback(async () => {
    const trimmed = query.trim();
    setLoading(true);
    setActiveSearchTerm(trimmed);
    const found = await queryRecords(trimmed);
    setResults(found);
    setLoading(false);
  }, [query]);

  const handleResetToRecent = useCallback(async () => {
    setQuery("");
    setActiveSearchTerm("");
    setCategory("todos");
    setLoading(true);
    const recent = await queryRecords();
    setResults(recent);
    setLoading(false);
  }, []);

  const counts = useMemo(() => {
    let incidencia = 0;
    let ayuda = 0;
    let brigada = 0;
    for (const r of results) {
      if (r.tipo === "incidencia") incidencia += 1;
      else if (r.tipo === "ayuda") ayuda += 1;
      else brigada += 1;
    }
    return {
      todos: results.length,
      incidencia,
      ayuda,
      brigada,
    };
  }, [results]);

  const visibleResults = useMemo(() => {
    if (category === "todos") return results;
    return results.filter((r) => r.tipo === category);
  }, [results, category]);

  const typeConfig = {
    incidencia: {
      label: "INCIDENCIA",
      icon: AlertCircle,
      color: "text-rose-600",
      bg: "bg-rose-50 border border-rose-200",
      codePill: "text-rose-700 bg-rose-50 border-rose-200",
      borderAccent: "border-l-4 border-l-rose-500",
    },
    ayuda: {
      label: "AYUDA",
      icon: Heart,
      color: "text-emerald-600",
      bg: "bg-emerald-50 border border-emerald-200",
      codePill: "text-emerald-700 bg-emerald-50 border-emerald-200",
      borderAccent: "border-l-4 border-l-emerald-500",
    },
    brigada: {
      label: "BRIGADA",
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50 border border-blue-200",
      codePill: "text-blue-700 bg-blue-50 border-blue-200",
      borderAccent: "border-l-4 border-l-blue-600",
    },
  };

  const categoryButtons: {
    key: CategoryFilter;
    label: string;
    count: number;
  }[] = [
    { key: "todos", label: "Todos", count: counts.todos },
    { key: "incidencia", label: "Incidencias", count: counts.incidencia },
    { key: "ayuda", label: "Ayudas", count: counts.ayuda },
    { key: "brigada", label: "Brigadas", count: counts.brigada },
  ];

  return (
    <div className="flex-1 flex flex-col px-4 py-6">
      <div className="max-w-3xl w-full mx-auto flex flex-col gap-5">
        {/* Crisp White Search & Filter Card */}
        <div className="bg-white border border-edge rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Buscador de registros
              </h1>
              <p className="text-xs sm:text-sm text-dim mt-0.5">
                {activeSearchTerm
                  ? `Mostrando coincidencias para «${activeSearchTerm}»`
                  : "Mostrando registros recientes — filtra con 1 toque o busca por código."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetToRecent}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3.5 py-2 hover:bg-blue-50 hover:border-blue-300 hover:text-accent-text transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#1D5FD6] ${loading ? "animate-spin" : ""}`}
              />
              {activeSearchTerm ? "Limpiar / Ver recientes" : "Actualizar"}
            </button>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por código (INC, AYU, BRI), distrito o región…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="w-full pl-10 pr-9 bg-slate-50/70 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
              />
              {query && (
                <button
                  type="button"
                  onClick={handleResetToRecent}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading}
              className="bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl px-5 py-2.5 text-sm disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              {loading ? "Buscando…" : "Buscar"}
            </button>
          </div>

          {/* Segmented 1-tap category filter buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto bg-[#EBF2FC] p-1.5 rounded-xl">
            {categoryButtons.map((btn) => {
              const active = category === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setCategory(btn.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    active
                      ? "bg-white text-[#133A7C] font-bold shadow-sm"
                      : "text-slate-600 font-medium hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  <span>{btn.label}</span>
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                      active
                        ? "bg-[#E8F1FD] text-[#1D4ED8]"
                        : "bg-white/75 text-slate-600"
                    }`}
                  >
                    {loading ? "…" : btn.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-white border border-edge animate-pulse"
                />
              ))}
            </div>
          ) : visibleResults.length === 0 ? (
            <div className="bg-white border border-edge rounded-2xl p-10 text-center shadow-sm">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-900 font-bold mb-1">
                No se encontraron registros
              </p>
              <p className="text-xs text-dim mb-4">
                Prueba otro código, cambia la categoría o vuelve a ver los registros recientes.
              </p>
              {(activeSearchTerm || category !== "todos") && (
                <button
                  type="button"
                  onClick={handleResetToRecent}
                  className="bg-[#1D5FD6] hover:bg-[#174DB3] text-white text-xs font-bold rounded-xl px-4 py-2.5 transition-colors cursor-pointer"
                >
                  Limpiar / Ver recientes
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-dim mb-3 px-1">
                {visibleResults.length} registro
                {visibleResults.length !== 1 ? "s" : ""}{" "}
                {activeSearchTerm ? "encontrado" : "reciente"}
                {visibleResults.length !== 1 ? "s" : ""}
              </p>
              <div className="flex flex-col gap-3">
                {visibleResults.map((r) => {
                  const cfg = typeConfig[r.tipo];
                  const Icon = cfg.icon;
                  return (
                    <div
                      key={r.id}
                      className={`flex flex-col sm:flex-row sm:items-start gap-3.5 bg-white rounded-2xl border border-edge ${cfg.borderAccent} p-4 shadow-sm hover:shadow-md hover:border-blue-300 transition-all`}
                    >
                      <div
                        className={`p-2.5 rounded-xl shrink-0 self-start ${cfg.bg}`}
                      >
                        <Icon className={`w-5 h-5 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span
                            className={`text-[11px] font-bold tracking-wide ${cfg.color}`}
                          >
                            {cfg.label}
                          </span>
                          <span
                            className={`text-xs font-mono font-bold border px-2.5 py-0.5 rounded-md ${cfg.codePill}`}
                          >
                            {r.codigo}
                          </span>
                          {r.incidenciaCodigo && (
                            <span className="text-xs font-mono font-medium text-rose-700 bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-md">
                              Incidencia: {r.incidenciaCodigo}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-900">
                          {r.titulo}
                        </p>
                        <p className="text-xs text-slate-700 mt-0.5">
                          {r.detalle}
                        </p>
                        {r.subdetalle && (
                          <p className="text-xs text-dim mt-0.5">
                            {r.subdetalle}
                          </p>
                        )}
                        {r.fecha && (
                          <p className="text-xs text-muted mt-1">
                            Fecha: {r.fecha}
                          </p>
                        )}
                      </div>

                      {r.tipo === "incidencia" && (
                        <div className="sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <Link
                            href={`/panel/ayudas?incidencia=${encodeURIComponent(r.codigo)}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#1D5FD6] hover:bg-[#174DB3] text-white rounded-xl px-3.5 py-2 transition-colors whitespace-nowrap shadow-xs"
                          >
                            Registrar ayuda
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
