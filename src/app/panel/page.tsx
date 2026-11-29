import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  HeartHandshake,
  Search,
  Users,
} from "lucide-react";
import QuickActivityPanel from "@/components/quick-activity-panel";

const ACTIONS = [
  {
    title: "Registrar Incidencia",
    description:
      "Reporta daños, eventos críticos, hogares afectados y necesidades urgentes de la zona.",
    href: "/panel/incidencias",
    icon: AlertTriangle,
    badge: "Reporte",
    iconBox: "bg-rose-50 text-rose-600 border-rose-200/80",
    badgeClass: "text-rose-700 bg-rose-50",
  },
  {
    title: "Registrar Ayuda",
    description:
      "Registra entregas humanitarias y vincúlalas directamente con una incidencia existente.",
    href: "/panel/ayudas",
    icon: HeartHandshake,
    badge: "Asistencia",
    iconBox: "bg-emerald-50 text-emerald-600 border-emerald-200/80",
    badgeClass: "text-emerald-700 bg-emerald-50",
  },
  {
    title: "Agenda de Brigadas",
    description:
      "Consulta responsables, teléfonos y miembros activos por departamento y región.",
    href: "/panel/brigadas",
    icon: Users,
    badge: "Directorio",
    iconBox: "bg-blue-50 text-blue-600 border-blue-200/80",
    badgeClass: "text-blue-700 bg-blue-50",
  },
  {
    title: "Buscar registros",
    description:
      "Encuentra incidencias (INC), ayudas (AYU) y brigadas (BRI) en segundos con filtros de 1 toque.",
    href: "/panel/buscar",
    icon: Search,
    badge: "Consulta",
    iconBox: "bg-sky-50 text-sky-600 border-sky-200/80",
    badgeClass: "text-sky-700 bg-sky-50",
  },
];

export default function PanelPage() {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      {/* Sleek Royal Blue Welcome Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#11336B] via-[#174691] to-[#1F5BC2] text-white p-6 shadow-md shadow-blue-900/15">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-100 bg-white/15 border border-white/20 rounded-full px-3 py-1 mb-2.5">
          Centro operativo de campo
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          ¿Qué necesitas hacer ahora?
        </h1>
        <p className="text-sm sm:text-base text-blue-100/95 mt-1 max-w-2xl">
          Selecciona un módulo para registrar un reporte o presiona un botón abajo para consultar los datos recientes.
        </p>
      </section>

      {/* 4 Crisp White Tactile Action Cards */}
      <section
        aria-label="Acciones principales"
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
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${action.iconBox}`}
              >
                <Icon className="w-7 h-7" />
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
