"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Brigada, MiembroBrigada } from "@/types/database";
import {
  DEPARTAMENTOS_LIST,
  REGIONES_ECLESIASTICAS,
} from "@/data/regiones_eclesiasticas";
import { Search, Phone, Copy, Check, Plus, Users, X } from "lucide-react";

type BrigadaWithRelations = Brigada & {
  miembros_brigada: MiembroBrigada[];
};

export default function BrigadasPage() {
  const router = useRouter();
  const [brigadas, setBrigadas] = useState<BrigadaWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("brigadas")
        .select("*, miembros_brigada(*)")
        .order("created_at");
      if (cancelled) return;
      setBrigadas((data || []) as BrigadaWithRelations[]);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const presentDepts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of brigadas) {
      if (!b.departamento) continue;
      counts.set(b.departamento, (counts.get(b.departamento) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "es"),
    );
  }, [brigadas]);

  const availableRegions = useMemo(
    () => (deptFilter ? REGIONES_ECLESIASTICAS[deptFilter] || [] : []),
    [deptFilter],
  );

  const filteredBrigadas = useMemo(() => {
    let result = brigadas;
    if (deptFilter) result = result.filter((b) => b.departamento === deptFilter);
    if (regionFilter)
      result = result.filter((b) => b.region_eclesiastica === regionFilter);
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (b) =>
          b.nombre_responsable.toLowerCase().includes(term) ||
          b.nombre_brigada.toLowerCase().includes(term) ||
          b.telefono_responsable.includes(term) ||
          (b.codigo_brigada || "").toLowerCase().includes(term) ||
          b.departamento?.toLowerCase().includes(term) ||
          b.region_eclesiastica?.toLowerCase().includes(term) ||
          b.miembros_brigada.some(
            (m) =>
              m.nombre_completo.toLowerCase().includes(term) ||
              m.telefono.includes(term),
          ),
      );
    }
    return result;
  }, [brigadas, deptFilter, regionFilter, searchTerm]);

  const grouped = useMemo(() => {
    const map = new Map<string, BrigadaWithRelations[]>();
    for (const b of filteredBrigadas) {
      const key = b.departamento || "Sin departamento";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(b);
    }
    return Array.from(map.entries());
  }, [filteredBrigadas]);

  function copyPhone(phone: string) {
    navigator.clipboard.writeText(phone);
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(null), 2000);
  }

  function clearFilters() {
    setDeptFilter("");
    setRegionFilter("");
    setSearchTerm("");
  }

  const hasActiveFilters = Boolean(deptFilter || regionFilter || searchTerm);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <p className="text-accent-text text-sm font-semibold">
          Cargando brigadas…
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col px-4 py-6">
      <div className="max-w-5xl w-full mx-auto flex flex-col gap-6">
        {/* Crisp White Search & Filter Card */}
        <div className="bg-white border border-edge rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 text-[#1D5FD6] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </span>
                Agenda de Brigadas
              </h1>
              <p className="text-xs sm:text-sm text-dim mt-0.5">
                {filteredBrigadas.length} de {brigadas.length} brigadas activas
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push("/panel/brigadas/nueva")}
              className="flex items-center gap-1.5 bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl px-4 py-2.5 text-sm transition-colors whitespace-nowrap shadow-sm shadow-blue-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva brigada</span>
            </button>
          </div>

          {/* 1-tap department pills */}
          {presentDepts.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setDeptFilter("");
                  setRegionFilter("");
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  deptFilter === ""
                    ? "bg-[#1D5FD6] text-white border-[#1D5FD6] shadow-xs"
                    : "bg-slate-100 text-slate-700 border-transparent hover:bg-blue-50 hover:text-accent-text"
                }`}
              >
                Todos ({brigadas.length})
              </button>
              {presentDepts.map(([dept, count]) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => {
                    setDeptFilter(dept);
                    setRegionFilter("");
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                    deptFilter === dept
                      ? "bg-[#1D5FD6] text-white border-[#1D5FD6] shadow-xs"
                      : "bg-slate-100 text-slate-700 border-transparent hover:bg-blue-50 hover:text-accent-text"
                  }`}
                >
                  {dept} ({count})
                </button>
              ))}
            </div>
          )}

          {/* Search input + dropdown filters */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por responsable, miembro, teléfono o código BRI…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 bg-slate-50/70 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setRegionFilter("");
              }}
              aria-label="Filtrar por departamento"
              className="bg-slate-50/70 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 sm:w-52"
            >
              <option value="">Todos los departamentos</option>
              {DEPARTAMENTOS_LIST.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {availableRegions.length > 0 && (
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                aria-label="Filtrar por región"
                className="bg-slate-50/70 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 sm:w-52"
              >
                <option value="">Todas las regiones</option>
                {availableRegions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-accent-text bg-accent-soft border border-blue-200 rounded-xl px-3.5 py-2.5 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Brigade cards grouped by departamento */}
        <div>
          {grouped.length === 0 && (
            <div className="bg-white border border-edge rounded-2xl p-10 text-center shadow-sm">
              <p className="text-sm text-dim">
                No se encontraron brigadas con los filtros actuales.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 text-xs font-bold bg-[#1D5FD6] hover:bg-[#174DB3] text-white rounded-xl px-4 py-2 transition-colors cursor-pointer"
                >
                  Ver todas las brigadas
                </button>
              )}
            </div>
          )}

          {grouped.map(([deptName, brigadasList]) => (
            <div key={deptName} className="mb-8">
              <h2 className="text-xs font-extrabold text-accent-text uppercase tracking-wider mb-3 flex items-center gap-2 px-1">
                <span>{deptName}</span>
                <span className="text-xs font-mono bg-accent-soft border border-blue-200 text-accent-text px-2 py-0.5 rounded-full">
                  {brigadasList.length}
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {brigadasList.map((b) => (
                  <BrigadaCard
                    key={b.id}
                    brigada={b}
                    copiedPhone={copiedPhone}
                    onCopyPhone={copyPhone}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BrigadaCard({
  brigada,
  copiedPhone,
  onCopyPhone,
}: {
  brigada: BrigadaWithRelations;
  copiedPhone: string | null;
  onCopyPhone: (phone: string) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-edge border-l-4 border-l-[#1D5FD6] p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3.5">
      {/* Header: departamento + nombre */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">{brigada.departamento}</p>
          {brigada.region_eclesiastica && (
            <p className="text-xs font-bold text-accent-text">
              {brigada.region_eclesiastica}
            </p>
          )}
          <h3 className="font-bold text-slate-900 text-base mt-1">
            {brigada.nombre_brigada}
          </h3>
        </div>
        {brigada.codigo_brigada && (
          <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md shrink-0">
            {brigada.codigo_brigada}
          </span>
        )}
      </div>

      {/* Responsable */}
      <div className="bg-[#F7FAFF] border border-blue-100 rounded-xl p-3.5">
        <p className="text-[11px] font-bold text-accent-text uppercase tracking-wider mb-1">
          Responsable
        </p>
        <p className="font-bold text-slate-900 text-sm">
          {brigada.nombre_responsable}
        </p>
        {brigada.documento_responsable && (
          <p className="text-xs text-dim">
            DNI: {brigada.documento_responsable}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 mt-2.5">
          <a
            href={`tel:${brigada.telefono_responsable}`}
            className="inline-flex items-center gap-1.5 bg-[#1D5FD6] hover:bg-[#174DB3] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors shadow-xs"
          >
            <Phone className="w-3.5 h-3.5" />
            Llamar ({brigada.telefono_responsable})
          </a>
          <button
            type="button"
            onClick={() => onCopyPhone(brigada.telefono_responsable)}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-blue-50 hover:border-blue-300 hover:text-accent-text transition-colors cursor-pointer"
          >
            {copiedPhone === brigada.telefono_responsable ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#1D5FD6]" /> Copiar
              </>
            )}
          </button>
        </div>
        {brigada.contacto_secundario && (
          <p className="text-xs text-dim mt-2">
            Contacto secundario: {brigada.contacto_secundario}
          </p>
        )}
      </div>

      {/* Miembros */}
      <div>
        <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
          Miembros ({brigada.miembros_brigada.length})
        </p>
        {brigada.miembros_brigada.length === 0 ? (
          <p className="text-xs text-dim">Sin miembros registrados.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {brigada.miembros_brigada.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {m.nombre_completo}
                  </p>
                  {(m.documento || m.rol) && (
                    <p className="text-xs text-dim truncate">
                      {m.documento ? `DNI: ${m.documento}` : ""}
                      {m.documento && m.rol ? " · " : ""}
                      {m.rol || ""}
                    </p>
                  )}
                </div>
                <a
                  href={`tel:${m.telefono}`}
                  className="text-accent-text hover:bg-[#1D5FD6] hover:text-white text-xs font-mono font-semibold shrink-0 bg-accent-soft border border-blue-200 px-2.5 py-1 rounded-lg transition-colors"
                >
                  {m.telefono}
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
