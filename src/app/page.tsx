import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  HelpCircle,
  LogIn,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";

const WORKFLOW_PREVIEW = [
  {
    step: "01",
    title: "Reporte de incidencias guiado",
    desc: "Ubicación territorial, tipo de afectación, hogares y necesidades en 5 pasos rápidos.",
    icon: AlertTriangle,
    iconBox: "bg-rose-50 text-rose-600 border-rose-200",
  },
  {
    step: "02",
    title: "Ayuda vinculada en 1 toque",
    desc: "Selecciona una incidencia reciente sin escribir códigos y registra la entrega.",
    icon: HeartHandshake,
    iconBox: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
  {
    step: "03",
    title: "Brigadas y tablero en tiempo real",
    desc: "Directorio por región con llamada directa y control operativo consolidado.",
    icon: Users,
    iconBox: "bg-blue-50 text-blue-600 border-blue-200",
  },
];

const FEATURE_CARDS = [
  {
    title: "Incidencias",
    desc: "Documenta inundaciones, huaicos, daños en viviendas y necesidades prioritarias con código de auditoría único (INC).",
    icon: AlertTriangle,
    iconBox: "bg-rose-50 text-rose-600 border-rose-200/80",
    tag: "Registro guiado",
    tagColor: "text-rose-700 bg-rose-50 border-rose-200/70",
  },
  {
    title: "Ayudas humanitarias",
    desc: "Registra entregas de alimentos, agua, abrigo, salud o contención emocional vinculadas a cada incidencia (AYU).",
    icon: HeartHandshake,
    iconBox: "bg-emerald-50 text-emerald-600 border-emerald-200/80",
    tag: "Trazabilidad completa",
    tagColor: "text-emerald-700 bg-emerald-50 border-emerald-200/70",
  },
  {
    title: "Agenda de brigadas",
    desc: "Ubica al instante a los equipos activos por departamento y región eclesiástica para coordinar respuestas urgentes (BRI).",
    icon: Users,
    iconBox: "bg-blue-50 text-blue-600 border-blue-200/80",
    tag: "Respuesta en campo",
    tagColor: "text-blue-700 bg-blue-50 border-blue-200/70",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col bg-surface">
      {/* Top Royal Blue Hero Band */}
      <section className="relative bg-gradient-to-br from-[#0D2752] via-[#153F82] to-[#1E58B8] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-[32rem] h-[32rem] rounded-full bg-sky-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 w-[26rem] h-[26rem] rounded-full bg-blue-300/10 blur-3xl"
        />

        {/* Top bar */}
        <header className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-sm">
              <Shield className="w-5 h-5" />
            </span>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-white leading-none">
                LADP te ayuda
              </span>
              <span className="text-[11px] font-medium text-blue-200 mt-0.5 hidden sm:inline">
                Red Nacional de Emergencias
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/ayuda"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-blue-100 hover:text-white px-3 py-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              Ayuda del sitio
            </Link>
            <Link
              href="/ingresar"
              className="inline-flex items-center gap-1.5 bg-white text-[#123A7E] hover:bg-blue-50 font-bold text-sm rounded-xl px-4 py-2 shadow-sm transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Ingresar
            </Link>
          </div>
        </header>

        {/* 2-Column Hero */}
        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pt-8 pb-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="inline-flex items-center gap-2 self-start bg-white/12 border border-white/25 rounded-full px-3.5 py-1.5 text-xs font-semibold text-blue-50 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Plataforma Operativa · Fenómeno El Niño
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
              Reporta incidencias y coordina ayuda humanitaria en segundos
            </h1>

            <p className="text-base sm:text-lg text-blue-100/95 max-w-xl leading-relaxed">
              Diseñada para equipos en campo: registra daños, vincula entregas de asistencia y consulta brigadas activas con botones rápidos de 1 toque.
            </p>

            {/* Tactile buttons */}
            <nav
              aria-label="Accesos principales"
              className="flex flex-wrap items-center gap-3 pt-2"
            >
              <Link
                href="/ingresar"
                className="inline-flex items-center justify-center gap-2 bg-white text-[#123A7E] hover:bg-blue-50 font-bold text-sm sm:text-base rounded-xl px-6 py-3.5 shadow-lg shadow-blue-950/20 transition-all"
              >
                Ingresar al sistema
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/registrar"
                className="inline-flex items-center justify-center gap-2 bg-white/12 hover:bg-white/20 text-white border border-white/30 font-semibold text-sm sm:text-base rounded-xl px-6 py-3.5 backdrop-blur-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Crear cuenta
              </Link>

              <Link
                href="/ayuda"
                className="inline-flex items-center justify-center gap-1.5 text-blue-100 hover:text-white font-semibold text-sm px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
                Ayuda del sitio
              </Link>
            </nav>
          </div>

          {/* Right column: Sleek white workflow preview card */}
          <div className="lg:col-span-5">
            <div className="bg-white/95 backdrop-blur-md text-fg rounded-3xl border border-white/60 p-6 shadow-2xl shadow-blue-950/25">
              <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-accent-text">
                    Flujo de campo
                  </p>
                  <h2 className="text-base font-bold text-fg mt-0.5">
                    Operación simple en 1 toque
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Activo
                </span>
              </div>

              <div className="flex flex-col gap-3.5">
                {WORKFLOW_PREVIEW.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-3.5 p-3 rounded-2xl bg-[#F7FAFF] border border-blue-100/80"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBox}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-fg leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-dim mt-0.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Luminous Feature Strip */}
      <section className="flex-1 bg-surface py-10 sm:py-12 px-5 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <h2 className="text-lg sm:text-xl font-bold text-fg">
              Todo lo necesario para responder con rapidez
            </h2>
            <p className="text-sm text-dim mt-0.5">
              Información organizada por departamento, provincia, distrito, centro poblado y región eclesiástica.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-edge p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col gap-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${card.iconBox}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${card.tagColor}`}
                    >
                      {card.tag}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-fg">
                      {card.title}
                    </h3>
                    <p className="text-sm text-dim mt-1.5 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
