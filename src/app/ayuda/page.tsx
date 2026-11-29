import Link from "next/link";
import { ArrowLeft, LogIn, Shield, UserPlus } from "lucide-react";

const items = [
  {
    title: "Registrar una incidencia",
    desc: "Cuando ocurra un evento adverso (inundación, huaico, derrumbe, etc.), ingresa al sistema y selecciona «Registrar Incidencia». El asistente te guía paso a paso: ubicación (departamento, provincia, distrito, centro poblado y región), uno o más tipos de afectación, hogares afectados y necesidades principales, fecha y detalle del suceso.",
  },
  {
    title: "Registrar entrega de ayuda",
    desc: "Cuando se entregue o recepcione asistencia humanitaria, selecciona «Registrar Ayuda». Puedes elegir en 1 toque una incidencia reciente o ingresar su código (para cargar automáticamente su ubicación y región), o indicar el destino manualmente, junto con la categoría de ayuda, organización, personas alcanzadas, fecha y detalle del suceso.",
  },
  {
    title: "Consultar la Agenda de Brigadas",
    desc: "Accede desde la barra superior o el panel principal a «Brigadas». Puedes filtrar en 1 toque por departamento o región, o buscar por nombre, teléfono o código BRI para llamar al responsable y ver a los miembros de cada brigada.",
  },
  {
    title: "Código de Auditoría y Consulta Rápida",
    desc: "Al guardar cada registro, el sistema genera automáticamente un código único (INC-2026-NNNNN para incidencias, AYU-2026-NNNNN para ayudas, BRI-2026-NNNNN para brigadas). Puedes revisar registros recientes en 1 toque desde el panel o desde «Buscar».",
  },
];

export default function AyudaPage() {
  return (
    <main className="min-h-screen flex flex-col bg-gradient-to-b from-[#E5F0FD] via-[#EFF5FC] to-[#F8FBFF]">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-edge px-5 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-semibold text-accent-text text-sm hover:text-[#123A7E] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al inicio
          </Link>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-800">
            <Shield className="w-4 h-4 text-[#1D5FD6]" />
            LADP te ayuda
          </span>
        </div>
      </header>

      <div className="flex-1 px-4 sm:px-6 py-10 max-w-3xl mx-auto w-full">
        <div className="mb-8">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-accent-text bg-accent-soft border border-blue-200 rounded-full px-3 py-1 mb-2">
            Guía rápida de uso
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Ayuda del sitio
          </h1>
          <p className="text-sm sm:text-base text-dim mt-1.5">
            Instrucciones claras para reportar emergencias y coordinar asistencia en campo.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {items.map((item, i) => (
            <div
              key={i}
              className="bg-white border border-edge rounded-2xl p-5 sm:p-6 shadow-sm flex items-start gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#1D5FD6] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/20">
                {i + 1}
              </span>
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900 mb-1 text-base">
                  {item.title}
                </h2>
                <p className="text-sm text-dim leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-3 flex-wrap">
          <Link
            href="/ingresar"
            className="inline-flex items-center gap-2 bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3 px-6 text-sm shadow-sm shadow-blue-600/25 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Ingresar al sistema
          </Link>
          <Link
            href="/registrar"
            className="inline-flex items-center gap-2 bg-white border border-blue-200 text-accent-text font-semibold rounded-xl py-3 px-6 text-sm hover:bg-blue-50 hover:border-blue-300 transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Crear cuenta
          </Link>
        </div>
      </div>
    </main>
  );
}
