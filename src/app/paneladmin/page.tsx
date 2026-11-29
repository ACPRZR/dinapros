import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  HeartHandshake,
  LayoutDashboard,
  Search,
  Users,
} from "lucide-react";
import QuickActivityPanel from "@/components/quick-activity-panel";

const ACTIONS = [
  {
    title: "Registrar Incidencia",
    description:
      "Reporta daños, eventos críticos, hogares afectados y necesidades urgentes.",
    href: "/panel/incidencias",
    icon: AlertTriangle,
    badge: "Reporte",
    iconBox: "bg-rose-50 text-rose-600 border-rose-200/80",
    badgeClass: "text-rose-700 bg-rose-50",
  },
  {
    title: "Registrar Ayuda",
    description:
      "Registra entregas humanitarias y vincúlalas con una incidencia existente.",
    href: "/panel/ayudas",
    icon: HeartHandshake,
    badge: "Asistencia",
    iconBox: "bg-emerald-50 text-emerald-600 border-emerald-200/80",
    badgeClass: "text-emerald-700 bg-emerald-50",
  },
  {
    title: "Agenda de Brigadas",
    description:
      "Administra y consulta brigadas, responsables y miembros activos por región.",
    href: "/panel/brigadas",
    icon: Users,
    badge: "Directorio",
    iconBox: "bg-blue-50 text-blue-600 border-blue-200/80",
    badgeClass: "text-blue-700 bg-blue-50",
  },
  {
    title: "Buscar registros",
    description:
      "Consulta incidencias (INC), ayudas (AYU) y brigadas (BRI) con filtros de 1 toque.",
    href: "/panel/buscar",
    icon: Search,
    badge: "Consulta",
    iconBox: "bg-sky-50 text-sky-600 border-sky-200/80",
    badgeClass: "text-sky-700 bg-sky-50",
  },
];

export default function PanelAdminPage() {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      {/* Hero Royal Blue Card for Panel de Control */}
      <section aria-label="Tablero ejecutivo">
        <Link
          href="/panel-de-control"
          className="group flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-gradient-to-r from-[#0F2C59] via-[#174691] to-[#1E58B8] text-white rounded-2xl p-6 sm:p-7 shadow-md shadow-blue-900/20 hover:shadow-lg transition-all"
        >
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-15 h-15 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0">
              <LayoutDashboard className="w-8 h-8" />
            </div>
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-100 bg-white/15 border border-white/20 rounded-full px-3 py-0.5 mb-1.5">
                Panel de administración
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                Panel de Control
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/95 mt-1 max-w-2xl leading-relaxed">
                Métricas consolidadas, gráficos de tendencia, tablas filtrables por región, cobertura de brigadas y gestión de roles.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center justify-center gap-2 bg-white text-[#123A7E] font-bold text-sm rounded-xl px-5 py-3 shadow-sm group-hover:bg-blue-50 transition-colors shrink-0">
            Abrir tablero
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>
      </section>

      {/* 4 Crisp White Tactile Action Cards */}
      <section
        aria-label="Módulos operativos"
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-4 bg-white border border-edge rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 transition-all"
            >
              <div
                className={`w-13 h-13 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${action.iconBox}`}
              >
                <Icon className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0">
                <span
                  className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${action.badgeClass}`}
                >
                  {action.badge}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug mt-1">
                  {action.title}
                </h2>
                <p className="text-xs sm:text-sm text-dim mt-1 leading-relaxed">
                  {action.description}
                </p>
              </div>

              <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#1D5FD6] group-hover:text-white group-hover:border-[#1D5FD6] group-hover:translate-x-0.5 transition-all shrink-0">
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Quick 1-Tap Activity Panel */}
      <QuickActivityPanel />
    </main>
  );
}
