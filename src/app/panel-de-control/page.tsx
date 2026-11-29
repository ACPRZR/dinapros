"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Package,
  RefreshCw,
  Search,
  Shield,
  X,
} from "lucide-react";

type Stats = {
  totalIncidencias: number;
  totalAyudas: number;
  totalBrigadas: number;
  totalSectores: number;
  criticalIncidencias: number;
  coveredSectores: number;
};

type UserRow = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  created_at: string;
};

type TabKey = "resumen" | "incidencias" | "ayuda" | "brigadas" | "usuarios";

const TABS: { key: TabKey; label: string }[] = [
  { key: "resumen", label: "Resumen" },
  { key: "incidencias", label: "Incidencias" },
  { key: "ayuda", label: "Ayuda" },
  { key: "brigadas", label: "Brigadas" },
  { key: "usuarios", label: "Usuarios y Roles" },
];

async function fetchDashboardData() {
  const supabase = createClient();

  const [incRes, ayuRes, briRes, secRes] = await Promise.all([
    supabase.from("incidencias").select("*", { count: "exact", head: true }),
    supabase.from("ayudas").select("*", { count: "exact", head: true }),
    supabase.from("brigadas").select("*", { count: "exact", head: true }),
    supabase.from("sectores").select("*", { count: "exact", head: true }),
  ]);

  const [critRes, brigadaSectorsRes, recentRes, userListRes] =
    await Promise.all([
      supabase
        .from("incidencias")
        .select("*", { count: "exact", head: true })
        .or(
          "necesidad_principal.ilike.%Evacuación y rescate%,necesidad_principal.ilike.%Atención médica%",
        ),
      supabase.from("brigadas").select("sector_id"),
      supabase
        .from("incidencias")
        .select("created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.rpc("get_users_with_roles"),
    ]);

  const covered = new Set(
    (brigadaSectorsRes.data || [])
      .map((b) => b.sector_id)
      .filter((id): id is string => Boolean(id)),
  ).size;

  return {
    stats: {
      totalIncidencias: incRes.count || 0,
      totalAyudas: ayuRes.count || 0,
      totalBrigadas: briRes.count || 0,
      totalSectores: secRes.count || 0,
      criticalIncidencias: critRes.count || 0,
      coveredSectores: covered,
    } satisfies Stats,
    recentInc: (recentRes.data || []) as { created_at: string }[],
    users: ((userListRes.data as UserRow[]) || []) as UserRow[],
  };
}

export default function PanelDeControlPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("resumen");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentInc, setRecentInc] = useState<{ created_at: string }[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roleError, setRoleError] = useState<string | null>(null);

  const [last14Dates] = useState<string[]>(() => {
    const days: string[] = [];
    const now = Date.now();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      days.push(d.toISOString().split("T")[0]);
    }
    return days;
  });

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const result = await fetchDashboardData();
      if (cancelled) return;
      setStats(result.stats);
      setRecentInc(result.recentInc);
      setUsers(result.users);
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefreshDashboard = useCallback(async () => {
    setRefreshing(true);
    const result = await fetchDashboardData();
    setStats(result.stats);
    setRecentInc(result.recentInc);
    setUsers(result.users);
    setRefreshing(false);
  }, []);

  async function toggleRole(userId: string, currentRole: string) {
    setRoleError(null);
    const newRole = currentRole === "admin" ? "usuario" : "admin";
    const supabase = createClient();
    const { error } = await supabase
      .from("user_roles")
      .update({ role: newRole })
      .eq("user_id", userId);

    if (error) {
      setRoleError(
        error.message.includes("No autorizado") ||
          error.message.includes("policy")
          ? "No tienes permiso o es el último administrador."
          : "Error al cambiar el rol.",
      );
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.user_id === userId ? { ...u, role: newRole } : u)),
    );
  }

  // --- Derived values ---
  const coberturaBrigadas =
    stats && stats.totalSectores > 0
      ? Math.round((stats.coveredSectores / stats.totalSectores) * 100)
      : 0;

  const healthScore = stats
    ? Math.min(
        100,
        Math.round(
          (stats.totalSectores > 0
            ? (stats.coveredSectores / stats.totalSectores) * 60
            : 0) +
            (stats.totalIncidencias > 0
              ? (1 - stats.criticalIncidencias / stats.totalIncidencias) * 40
              : 40),
        ),
      )
    : 0;

  const adminCount = users.filter((u) => u.role === "admin").length;

  // --- Trend data (last 14 days) ---
  const trendData = useMemo(() => {
    return last14Dates.map((dateStr) => ({
      date: dateStr,
      count: recentInc.filter((r) => r.created_at?.startsWith(dateStr)).length,
    }));
  }, [last14Dates, recentInc]);

  const maxTrend = Math.max(...trendData.map((d) => d.count), 1);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <p className="text-accent-text text-sm font-semibold">
          Cargando panel de control…
        </p>
      </div>
    );
  }

  const slaPercent =
    stats && stats.totalIncidencias > 0
      ? Math.round(
          ((stats.totalIncidencias - stats.criticalIncidencias) /
            stats.totalIncidencias) *
            100,
        )
      : 100;

  return (
    <div className="flex-1 flex flex-col">
      {/* Royal Blue Gradient Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0F2C59] via-[#164185] to-[#1D56B3] text-white shadow-md shadow-blue-950/15 px-4 sm:px-6 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/paneladmin"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-white/12 hover:bg-white/22 border border-white/25 rounded-xl px-3 py-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Panel
          </Link>

          <Link
            href="/paneladmin"
            className="inline-flex items-center gap-2 font-bold text-white text-sm sm:text-base hover:text-blue-100 transition-colors"
          >
            <span className="w-7 h-7 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </span>
            LADP te ayuda
          </Link>

          <div className="flex items-center gap-2 pl-2.5 border-l border-white/20">
            <div className="flex -space-x-2">
              {users
                .filter((u) => u.role === "admin")
                .slice(0, 3)
                .map((u) => (
                  <div
                    key={u.user_id}
                    className="w-7 h-7 rounded-full bg-white text-[#123A7E] flex items-center justify-center text-xs font-bold border-2 border-[#164185]"
                  >
                    {(u.email || "?").charAt(0).toUpperCase()}
                  </div>
                ))}
              {adminCount > 3 && (
                <div className="w-7 h-7 rounded-full bg-white/20 text-white flex items-center justify-center text-xs font-semibold border-2 border-[#164185]">
                  +{adminCount - 3}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTab("usuarios")}
              className="text-xs font-semibold text-blue-100 hover:text-white transition-colors cursor-pointer"
            >
              + Gestionar roles
            </button>
          </div>
        </div>

        {/* White Active Pill Tabs + Refresh */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 lg:pb-0">
          <nav className="flex items-center gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm whitespace-nowrap border transition-all cursor-pointer ${
                  tab === t.key
                    ? "bg-white text-[#123A7E] font-bold border-white shadow-sm"
                    : "text-blue-100 font-medium border-transparent hover:text-white hover:bg-white/12"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {tab === "resumen" && (
            <button
              type="button"
              onClick={handleRefreshDashboard}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/22 border border-white/25 rounded-xl px-3 py-1.5 transition-colors cursor-pointer shrink-0"
              title="Actualizar métricas"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Actualizar
            </button>
          )}
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {/* TAB: Resumen */}
        {tab === "resumen" && stats && (
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-6">
            {/* Left column (60%) */}
            <div className="lg:w-3/5 flex flex-col gap-5">
              {/* Hero block */}
              <div className="bg-white rounded-2xl border border-edge p-6 shadow-sm border-t-4 border-t-[#1D5FD6]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-accent-text mb-2">
                      Incidencias Activas
                    </p>
                    <p className="text-5xl font-extrabold text-slate-900 tabular-nums">
                      {stats.totalIncidencias}
                    </p>
                    <p className="text-xs text-dim mt-1.5">
                      Total de casos registrados en seguimiento
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => router.push("/panel/incidencias")}
                      className="bg-[#1D5FD6] hover:bg-[#174DB3] text-white text-sm font-bold rounded-xl px-4 py-2.5 transition-colors whitespace-nowrap shadow-sm shadow-blue-600/20 cursor-pointer"
                    >
                      + Nuevo reporte
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("incidencias")}
                      className="bg-accent-soft border border-blue-200 text-accent-text text-xs font-bold rounded-xl px-4 py-2 hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Ver tabla completa →
                    </button>
                  </div>
                </div>
              </div>

              {/* KPI cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <KpiCard
                  icon={<Clock className="w-4 h-4" />}
                  iconBox="bg-slate-100 text-slate-600"
                  label="Tiempo prom. respuesta"
                  value="—"
                  hint="Sin datos"
                />
                <KpiCard
                  icon={<Package className="w-4 h-4" />}
                  iconBox="bg-emerald-50 text-emerald-600"
                  label="Ayudas registradas"
                  value={String(stats.totalAyudas)}
                  hint="Total acumulado"
                />
                <KpiCard
                  icon={<AlertTriangle className="w-4 h-4" />}
                  iconBox={
                    stats.criticalIncidencias > 0
                      ? "bg-rose-50 text-rose-600"
                      : "bg-blue-50 text-blue-600"
                  }
                  label="Casos críticos"
                  value={String(stats.criticalIncidencias)}
                  hint={
                    stats.criticalIncidencias > 0
                      ? "Atención urgente"
                      : "Sin críticos"
                  }
                  urgent={stats.criticalIncidencias > 0}
                />
                <KpiCard
                  icon={<Shield className="w-4 h-4" />}
                  iconBox="bg-blue-50 text-[#1D5FD6]"
                  label="Cobertura brigadas"
                  value={`${coberturaBrigadas}%`}
                  hint={`${stats.coveredSectores}/${stats.totalSectores} sectores`}
                />
              </div>

              {/* Health index */}
              <div className="bg-white rounded-2xl border border-edge p-6 shadow-sm">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Índice de Salud Operativa
                    </p>
                    <p className="text-xs text-dim mt-0.5">
                      Capacidad de respuesta, atención de incidencias y cobertura de
                      ayuda en los últimos 30 días
                    </p>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums shrink-0">
                    {healthScore}
                    <span className="text-sm font-semibold text-muted">/100</span>
                  </p>
                </div>

                <div className="flex items-end gap-1.5 h-32">
                  {Array.from({ length: 20 }).map((_, i) => {
                    const range = i * 5;
                    const active = range <= healthScore;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-t-md transition-colors ${
                          active && range >= 70
                            ? "bg-[#1D5FD6]"
                            : active
                              ? "bg-blue-400"
                              : "bg-slate-200"
                        }`}
                        style={{ height: `${20 + i * 4}%` }}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between mt-2.5 text-[11px] font-medium text-slate-500">
                  <span>Crítico</span>
                  <span>En riesgo</span>
                  <span>Estable</span>
                  <span>Fuerte</span>
                  <span className="text-accent-text font-bold">Óptimo</span>
                </div>
              </div>
            </div>

            {/* Right column (40%) */}
            <div className="lg:w-2/5 flex flex-col gap-5">
              {/* SLA */}
              <div className="bg-white rounded-2xl border border-edge p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm font-semibold text-slate-700">
                    Nivel de Resolución dentro del SLA
                  </p>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Estable
                  </span>
                </div>
                <p className="text-4xl font-extrabold text-slate-900 tabular-nums">
                  {slaPercent}%
                </p>
                <div className="mt-3.5 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                  <div
                    className="h-full bg-gradient-to-r from-[#1D5FD6] to-sky-500 rounded-full transition-all"
                    style={{ width: `${slaPercent}%` }}
                  />
                </div>
              </div>

              {/* Brigade capacity gauge */}
              <div className="bg-white rounded-2xl border border-edge p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-700 mb-2">
                  Capacidad de Brigadas en Campo
                </p>
                <div className="flex justify-center my-3">
                  <Gauge percent={coberturaBrigadas} />
                </div>
                <div className="flex justify-around text-xs text-dim pt-2 border-t border-slate-100">
                  <span>
                    Desplegadas:{" "}
                    <strong className="text-slate-900 tabular-nums">
                      {stats.totalBrigadas}
                    </strong>
                  </span>
                  <span>
                    Sectores:{" "}
                    <strong className="text-slate-900 tabular-nums">
                      {stats.totalSectores}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Trend chart */}
              <div className="bg-white rounded-2xl border border-edge p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Tendencia de Atenciones
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {recentInc.length}
                      <span className="text-xs text-muted font-medium ml-2">
                        últimos 14 días
                      </span>
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-xl bg-accent-soft text-[#1D5FD6] flex items-center justify-center">
                    <ArrowUpRight className="w-5 h-5" />
                  </span>
                </div>
                <svg viewBox="0 0 280 84" className="w-full h-22">
                  {/* Subtle light horizontal guide lines */}
                  <line
                    x1="0"
                    y1="20"
                    x2="280"
                    y2="20"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="0"
                    y1="48"
                    x2="280"
                    y2="48"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="0"
                    y1="76"
                    x2="280"
                    y2="76"
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                  <polyline
                    fill="none"
                    stroke="#1D5FD6"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={trendData
                      .map((d, i) => {
                        const x = 6 + (i / (trendData.length - 1)) * 268;
                        const y = 74 - (d.count / maxTrend) * 60;
                        return `${x},${y}`;
                      })
                      .join(" ")}
                  />
                  {trendData.map((d, i) => {
                    const x = 6 + (i / (trendData.length - 1)) * 268;
                    const y = 74 - (d.count / maxTrend) * 60;
                    return (
                      <circle
                        key={d.date}
                        cx={x}
                        cy={y}
                        r="3.2"
                        fill="#FFFFFF"
                        stroke="#1D5FD6"
                        strokeWidth="2"
                      />
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* TAB: Usuarios y Roles */}
        {tab === "usuarios" && (
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Usuarios y Roles
              </h2>
              <span className="text-xs font-bold text-accent-text bg-white border border-blue-200 px-3 py-1 rounded-full shadow-xs">
                {users.length} usuarios registrados
              </span>
            </div>

            {roleError && (
              <p className="text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 mb-3">
                {roleError}
              </p>
            )}

            <div className="bg-white rounded-2xl border border-edge overflow-hidden shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-edge bg-[#F4F8FD] text-slate-600 text-xs uppercase">
                    <th className="text-left p-4 font-semibold">Usuario</th>
                    <th className="text-left p-4 font-semibold hidden sm:table-cell">
                      Registrado
                    </th>
                    <th className="text-center p-4 font-semibold">Rol</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-dim">
                        No hay usuarios registrados.
                      </td>
                    </tr>
                  )}
                  {users.map((u) => (
                    <tr
                      key={u.user_id}
                      className="border-b border-slate-100 last:border-0 hover:bg-blue-50/50 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#1D5FD6] text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {(u.email || "?").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-slate-900 font-semibold">
                              {u.email || "—"}
                            </p>
                            {u.full_name && (
                              <p className="text-dim text-xs">{u.full_name}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-dim hidden sm:table-cell">
                        {new Date(u.created_at).toLocaleDateString("es-PE")}
                      </td>
                      <td className="p-4 text-center">
                        <button
                          type="button"
                          onClick={() => toggleRole(u.user_id, u.role)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            u.role === "admin"
                              ? "bg-[#1D5FD6] text-white hover:bg-[#174DB3] shadow-xs"
                              : "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-accent-text hover:border-blue-300"
                          }`}
                        >
                          {u.role === "admin" ? "Admin" : "Usuario"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-dim mt-3">
              Haz clic en el botón de rol para alternar entre Usuario y Admin.
              No puedes quitarte el rol de Admin si eres el último
              administrador.
            </p>
          </div>
        )}

        {/* TAB: Incidencias */}
        {tab === "incidencias" && (
          <SimpleList key="incidencias" table="incidencias" />
        )}

        {/* TAB: Ayuda */}
        {tab === "ayuda" && <SimpleList key="ayudas" table="ayudas" />}

        {/* TAB: Brigadas */}
        {tab === "brigadas" && <SimpleList key="brigadas" table="brigadas" />}
      </div>
    </div>
  );
}

// --- KPI Card ---
function KpiCard({
  icon,
  iconBox,
  label,
  value,
  hint,
  urgent,
}: {
  icon: React.ReactNode;
  iconBox: string;
  label: string;
  value: string;
  hint: string;
  urgent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm ${
        urgent
          ? "bg-rose-50/60 border-rose-200"
          : "bg-white border-edge"
      }`}
    >
      <div
        className={`w-8 h-8 rounded-xl flex items-center justify-center mb-3 ${iconBox}`}
      >
        {icon}
      </div>
      <p className="text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
        {value}
      </p>
      <p className="text-xs font-medium text-dim mt-2">{label}</p>
      <p
        className={`text-[11px] mt-0.5 font-semibold ${urgent ? "text-rose-600" : "text-accent-text"}`}
      >
        {hint}
      </p>
    </div>
  );
}

// --- Semicircular Gauge (Light Mode) ---
function Gauge({ percent }: { percent: number }) {
  const angle = (180 - (percent / 100) * 180) * (Math.PI / 180);
  const x = 100 + 90 * Math.cos(angle);
  const y = 90 - 90 * Math.sin(angle);
  const largeArc = percent > 50 ? 1 : 0;
  const path =
    percent > 0
      ? `M 10 90 A 90 90 0 ${largeArc} 1 ${x.toFixed(1)} ${y.toFixed(1)}`
      : "";

  return (
    <svg viewBox="0 0 200 110" className="w-48 h-28">
      <path
        d="M 10 90 A 90 90 0 0 1 190 90"
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="12"
        strokeLinecap="round"
      />
      {path && (
        <path
          d={path}
          fill="none"
          stroke="#1D5FD6"
          strokeWidth="12"
          strokeLinecap="round"
        />
      )}
      <text
        x="100"
        y="82"
        textAnchor="middle"
        className="fill-[#0F172A] text-2xl font-extrabold"
      >
        {percent}%
      </text>
    </svg>
  );
}

const HIDDEN_COLUMNS = new Set([
  "id",
  "created_by",
  "centro_poblado_id",
  "incidencia_id",
  "sector_id",
  "tipos_afectacion",
  "necesidades_principales",
]);

const COLUMN_LABELS: Record<string, string> = {
  codigo_auditoria: "Código",
  codigo_brigada: "Código",
  incidencia_codigo: "Incidencia vinculada",
  region_eclesiastica: "Región",
  departamento: "Departamento",
  provincia: "Provincia",
  distrito: "Distrito",
  centro_poblado: "Centro poblado",
  tipo_afectacion: "Afectación",
  cantidad_hogares: "Hogares",
  necesidad_principal: "Necesidades",
  fecha_evento: "Fecha evento",
  categoria_ayuda: "Categoría",
  organizacion: "Organización",
  num_personas: "Personas",
  fecha_entrega: "Fecha entrega",
  observaciones: "Detalle del suceso",
  nombre_brigada: "Brigada",
  nombre_responsable: "Responsable",
  telefono_responsable: "Teléfono",
  created_at: "Registrado",
};

const TABLE_COLUMN_ORDER: Record<string, string[]> = {
  incidencias: [
    "codigo_auditoria",
    "region_eclesiastica",
    "departamento",
    "provincia",
    "distrito",
    "centro_poblado",
    "tipo_afectacion",
    "cantidad_hogares",
    "necesidad_principal",
    "fecha_evento",
    "observaciones",
  ],
  ayudas: [
    "codigo_auditoria",
    "incidencia_codigo",
    "region_eclesiastica",
    "departamento",
    "provincia",
    "distrito",
    "centro_poblado",
    "categoria_ayuda",
    "organizacion",
    "num_personas",
    "fecha_entrega",
    "observaciones",
  ],
  brigadas: [
    "codigo_brigada",
    "nombre_brigada",
    "departamento",
    "region_eclesiastica",
    "nombre_responsable",
    "telefono_responsable",
    "contacto_secundario",
  ],
};

function formatCellValue(col: string, val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  if (col === "created_at" && typeof val === "string") {
    return new Date(val).toLocaleDateString("es-PE");
  }
  const str = String(val);
  return str.length > 60 ? `${str.slice(0, 60)}…` : str;
}

function getCodePillStyle(col: string, table: string): string {
  if (col === "incidencia_codigo" || (col === "codigo_auditoria" && table === "incidencias")) {
    return "text-rose-700 bg-rose-50 border-rose-200";
  }
  if (col === "codigo_auditoria" && table === "ayudas") {
    return "text-emerald-700 bg-emerald-50 border-emerald-200";
  }
  return "text-blue-700 bg-blue-50 border-blue-200";
}

// --- Data table with 1-tap Region filter pills, quick search & refresh ---
function SimpleList({ table }: { table: string }) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [searchText, setSearchText] = useState("");

  const fetchRows = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from(table)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    return (data as Record<string, unknown>[]) || [];
  }, [table]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const data = await fetchRows();
      if (cancelled) return;
      setRows(data);
      setLoadingList(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [fetchRows]);

  async function handleRefresh() {
    setRefreshing(true);
    const data = await fetchRows();
    setRows(data);
    setRefreshing(false);
  }

  const regionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) {
      const reg =
        typeof row.region_eclesiastica === "string"
          ? row.region_eclesiastica.trim()
          : "";
      if (!reg) continue;
      map.set(reg, (map.get(reg) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "es"),
    );
  }, [rows]);

  const filteredRows = useMemo(() => {
    let result = rows;
    if (selectedRegion) {
      result = result.filter(
        (r) =>
          typeof r.region_eclesiastica === "string" &&
          r.region_eclesiastica.trim() === selectedRegion,
      );
    }
    const q = searchText.trim().toLowerCase();
    if (q) {
      result = result.filter((r) =>
        Object.entries(r).some(([key, value]) => {
          if (HIDDEN_COLUMNS.has(key) || value === null || value === undefined) {
            return false;
          }
          return String(value).toLowerCase().includes(q);
        }),
      );
    }
    return result;
  }, [rows, selectedRegion, searchText]);

  if (loadingList) {
    return (
      <div className="max-w-6xl mx-auto py-12 text-center">
        <p className="text-accent-text text-sm font-semibold">
          Cargando registros…
        </p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="max-w-4xl mx-auto bg-white border border-edge rounded-2xl text-center py-12 px-4 shadow-sm">
        <p className="text-dim text-sm">No hay registros.</p>
      </div>
    );
  }

  const availableKeys = Object.keys(rows[0]).filter(
    (k) => !HIDDEN_COLUMNS.has(k),
  );
  const preferredOrder = TABLE_COLUMN_ORDER[table] || [];
  const orderedPreferred = preferredOrder.filter((k) =>
    availableKeys.includes(k),
  );
  const remaining = availableKeys.filter((k) => !preferredOrder.includes(k));
  const columns = [...orderedPreferred, ...remaining];

  const hasFilters = Boolean(selectedRegion || searchText.trim());

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-4">
      {/* Crisp White 1-Tap Filter Bar */}
      <div className="bg-white border border-edge rounded-2xl p-4 flex flex-col gap-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filtrar por código, distrito, categoría o responsable…"
              className="w-full pl-10 pr-8 bg-slate-50/70 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText("")}
                aria-label="Limpiar texto"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-dim">
              {filteredRows.length} de {rows.length} registros
            </span>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion("");
                  setSearchText("");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text bg-accent-soft border border-blue-200 rounded-xl px-3 py-2 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Limpiar
              </button>
            )}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 hover:bg-blue-50 hover:border-blue-300 hover:text-accent-text transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#1D5FD6] ${refreshing ? "animate-spin" : ""}`}
              />
              Actualizar
            </button>
          </div>
        </div>

        {/* 1-tap Region filter pills */}
        {regionCounts.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedRegion("")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedRegion === ""
                  ? "bg-[#1D5FD6] text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-accent-text"
              }`}
            >
              Todas las regiones ({rows.length})
            </button>
            {regionCounts.map(([reg, count]) => (
              <button
                key={reg}
                type="button"
                onClick={() => setSelectedRegion(reg)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedRegion === reg
                    ? "bg-[#1D5FD6] text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-accent-text"
                }`}
              >
                {reg} ({count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Crisp White Table */}
      <div className="bg-white rounded-2xl border border-edge overflow-hidden overflow-x-auto shadow-sm">
        {filteredRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-dim">
              No hay registros que coincidan con el filtro aplicado.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-edge bg-[#F4F8FD] text-slate-600 text-xs uppercase">
                {columns.map((col) => (
                  <th
                    key={col}
                    className="text-left p-3.5 font-semibold whitespace-nowrap"
                  >
                    {COLUMN_LABELS[col] || col.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, i) => (
                <tr
                  key={String(row.id ?? i)}
                  className="border-b border-slate-100 last:border-0 hover:bg-blue-50/50 transition-colors"
                >
                  {columns.map((col) => (
                    <td
                      key={col}
                      className="p-3.5 text-slate-800 whitespace-nowrap"
                    >
                      {(col === "incidencia_codigo" ||
                        col === "codigo_auditoria" ||
                        col === "codigo_brigada") &&
                      row[col] ? (
                        <span
                          className={`text-xs font-mono font-bold border px-2 py-0.5 rounded-md ${getCodePillStyle(col, table)}`}
                        >
                          {String(row[col])}
                        </span>
                      ) : (
                        formatCellValue(col, row[col])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
