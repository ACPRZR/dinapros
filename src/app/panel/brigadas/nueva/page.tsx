"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ArrowLeft, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEPARTAMENTOS_LIST,
  REGIONES_ECLESIASTICAS,
} from "@/data/regiones_eclesiasticas";

type Miembro = {
  nombre_completo: string;
  documento: string;
  telefono: string;
  rol: string;
};

const EMPTY_MIEMBRO: Miembro = {
  nombre_completo: "",
  documento: "",
  telefono: "",
  rol: "",
};

const FIELD_CLASS =
  "bg-slate-50/70 focus:bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-all";

export default function NuevaBrigadaPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [departamento, setDepartamento] = useState("");
  const [regionEclesiastica, setRegionEclesiastica] = useState("");
  const [nombreResponsable, setNombreResponsable] = useState("");
  const [documentoResponsable, setDocumentoResponsable] = useState("");
  const [telefonoResponsable, setTelefonoResponsable] = useState("");
  const [contactoSecundario, setContactoSecundario] = useState("");
  const [miembros, setMiembros] = useState<Miembro[]>([{ ...EMPTY_MIEMBRO }]);
  const [triedSubmit, setTriedSubmit] = useState(false);

  function sanitizeDigits(value: string, maxLen: number) {
    return value.replace(/\D/g, "").slice(0, maxLen);
  }

  const availableRegions = useMemo(
    () => (departamento ? REGIONES_ECLESIASTICAS[departamento] || [] : []),
    [departamento],
  );

  function handleDepartamentoChange(nextDept: string) {
    setDepartamento(nextDept);
    const nextRegions = nextDept ? REGIONES_ECLESIASTICAS[nextDept] || [] : [];
    if (nextRegions.length === 1) {
      setRegionEclesiastica(nextRegions[0]);
    } else if (!nextRegions.includes(regionEclesiastica)) {
      setRegionEclesiastica("");
    }
  }

  function addMiembro() {
    setMiembros([...miembros, { ...EMPTY_MIEMBRO }]);
  }

  function removeMiembro(index: number) {
    setMiembros(miembros.filter((_, i) => i !== index));
  }

  function updateMiembro(index: number, field: keyof Miembro, value: string) {
    const updated = [...miembros];
    let sanitized = value;
    if (field === "documento") sanitized = sanitizeDigits(value, 8);
    if (field === "telefono") sanitized = sanitizeDigits(value, 9);
    updated[index] = { ...updated[index], [field]: sanitized };
    setMiembros(updated);
  }

  function validateForm(): string | null {
    if (!departamento || !regionEclesiastica) {
      return "Selecciona el departamento y la región eclesiástica.";
    }
    if (!nombreResponsable.trim()) {
      return "Ingresa el nombre completo del responsable.";
    }
    if (!/^\d{8}$/.test(documentoResponsable)) {
      return "El DNI del responsable debe tener exactamente 8 dígitos numéricos.";
    }
    if (!/^\d{9}$/.test(telefonoResponsable)) {
      return "El teléfono del responsable debe tener exactamente 9 dígitos numéricos.";
    }
    for (let i = 0; i < miembros.length; i++) {
      const m = miembros[i];
      if (!m.nombre_completo.trim()) {
        return `Ingresa el nombre completo del miembro ${i + 1}.`;
      }
      if (!/^\d{8}$/.test(m.documento)) {
        return `El DNI del miembro ${i + 1} debe tener exactamente 8 dígitos numéricos.`;
      }
      if (!/^\d{9}$/.test(m.telefono)) {
        return `El teléfono del miembro ${i + 1} debe tener exactamente 9 dígitos numéricos.`;
      }
    }
    return null;
  }

  async function handleSubmit() {
    setTriedSubmit(true);
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    const supabase = createClient();

    const { data: brigada, error: brigadaError } = await supabase
      .from("brigadas")
      .insert({
        departamento,
        region_eclesiastica: regionEclesiastica,
        nombre_brigada: `Brigada ${departamento}`,
        nombre_responsable: nombreResponsable.trim(),
        documento_responsable: documentoResponsable,
        telefono_responsable: telefonoResponsable,
        contacto_secundario: contactoSecundario.trim() || null,
      })
      .select()
      .single();

    if (brigadaError || !brigada) {
      setError("Error al crear la brigada. Intenta de nuevo.");
      setSubmitting(false);
      return;
    }

    const miembrosData = miembros
      .filter((m) => m.nombre_completo.trim() && m.telefono.trim())
      .map((m) => ({
        brigada_id: brigada.id,
        nombre_completo: m.nombre_completo,
        documento: m.documento || null,
        telefono: m.telefono,
        rol: m.rol || null,
      }));

    if (miembrosData.length > 0) {
      const { error: miembrosError } = await supabase
        .from("miembros_brigada")
        .insert(miembrosData);

      if (miembrosError) {
        setError(
          "La brigada se creó pero hubo un error al guardar algunos miembros.",
        );
        setSubmitting(false);
        return;
      }
    }

    setSuccess(true);
    setSubmitting(false);
  }

  if (success) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-emerald-200 p-8 text-center shadow-xl shadow-blue-900/10">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">
            Brigada registrada
          </h2>
          <p className="text-sm text-dim mb-6">
            La brigada y sus miembros se guardaron correctamente.
          </p>
          <button
            type="button"
            onClick={() => router.push("/panel/brigadas")}
            className="bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3 px-6 shadow-sm shadow-blue-600/25 transition-colors cursor-pointer"
          >
            Ver agenda de brigadas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col px-4 py-6">
      <div className="max-w-2xl w-full mx-auto flex flex-col gap-5">
        {/* Top bar card */}
        <div className="bg-white border border-edge rounded-2xl px-4 py-3.5 shadow-sm flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 text-accent-text hover:bg-blue-50 bg-accent-soft border border-blue-200 rounded-xl transition-colors cursor-pointer"
            aria-label="Volver"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-extrabold text-slate-900 text-base sm:text-lg leading-tight">
              Nueva brigada
            </h1>
            <p className="text-xs text-dim">
              Registra al responsable y los integrantes del equipo en campo.
            </p>
          </div>
        </div>

        {error && (
          <p className="text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        {/* Departamento + Región */}
        <section className="bg-white rounded-2xl border border-edge p-5 sm:p-6 shadow-sm">
          <h2 className="text-xs font-extrabold text-accent-text uppercase tracking-wider mb-4">
            Datos de la brigada
          </h2>
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Departamento *
              </label>
              <select
                value={departamento}
                onChange={(e) => handleDepartamentoChange(e.target.value)}
                className={FIELD_CLASS}
              >
                <option value="">Selecciona un departamento…</option>
                {DEPARTAMENTOS_LIST.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Región Eclesiástica *
              </label>
              <select
                value={regionEclesiastica}
                disabled={!departamento}
                onChange={(e) => setRegionEclesiastica(e.target.value)}
                className={FIELD_CLASS}
              >
                <option value="">Selecciona una región…</option>
                {availableRegions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Responsable */}
        <section className="bg-white rounded-2xl border border-edge p-5 sm:p-6 shadow-sm">
          <h2 className="text-xs font-extrabold text-accent-text uppercase tracking-wider mb-4">
            Responsable
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Nombre completo *
              </label>
              <input
                type="text"
                value={nombreResponsable}
                onChange={(e) => setNombreResponsable(e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">
                DNI * (8 dígitos)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={documentoResponsable}
                onChange={(e) =>
                  setDocumentoResponsable(sanitizeDigits(e.target.value, 8))
                }
                placeholder="12345678"
                className={FIELD_CLASS}
              />
              {(triedSubmit || documentoResponsable.length > 0) &&
                documentoResponsable.length < 8 && (
                  <span className="text-xs font-medium text-rose-600">
                    Debe tener exactamente 8 dígitos.
                  </span>
                )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Teléfono de contacto * (9 dígitos)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={9}
                value={telefonoResponsable}
                onChange={(e) =>
                  setTelefonoResponsable(sanitizeDigits(e.target.value, 9))
                }
                placeholder="999888777"
                className={FIELD_CLASS}
              />
              {(triedSubmit || telefonoResponsable.length > 0) &&
                telefonoResponsable.length < 9 && (
                  <span className="text-xs font-medium text-rose-600">
                    Debe tener exactamente 9 dígitos.
                  </span>
                )}
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Contacto secundario (opcional)
              </label>
              <input
                type="text"
                value={contactoSecundario}
                onChange={(e) => setContactoSecundario(e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
          </div>
        </section>

        {/* Miembros */}
        <section className="bg-white rounded-2xl border border-edge p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-extrabold text-accent-text uppercase tracking-wider">
              Miembros ({miembros.length})
            </h2>
            <button
              type="button"
              onClick={addMiembro}
              className="inline-flex items-center gap-1 text-xs font-bold text-accent-text bg-accent-soft border border-blue-200 rounded-xl px-3 py-1.5 hover:bg-[#1D5FD6] hover:text-white hover:border-[#1D5FD6] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Agregar miembro
            </button>
          </div>
          <div className="flex flex-col gap-4">
            {miembros.map((m, i) => (
              <div
                key={i}
                className="bg-[#F7FAFF] border border-blue-100 rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-accent-text">
                    MIEMBRO {i + 1}
                  </span>
                  {miembros.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMiembro(i)}
                      className="text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
                      aria-label="Eliminar miembro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      value={m.nombre_completo}
                      onChange={(e) =>
                        updateMiembro(i, "nombre_completo", e.target.value)
                      }
                      className={FIELD_CLASS}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">
                      DNI * (8 dígitos)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={m.documento}
                      onChange={(e) =>
                        updateMiembro(i, "documento", e.target.value)
                      }
                      placeholder="12345678"
                      className={FIELD_CLASS}
                    />
                    {(triedSubmit || m.documento.length > 0) &&
                      m.documento.length < 8 && (
                        <span className="text-xs font-medium text-rose-600">
                          Debe tener exactamente 8 dígitos.
                        </span>
                      )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Teléfono * (9 dígitos)
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={9}
                      value={m.telefono}
                      onChange={(e) =>
                        updateMiembro(i, "telefono", e.target.value)
                      }
                      placeholder="999888777"
                      className={FIELD_CLASS}
                    />
                    {(triedSubmit || m.telefono.length > 0) &&
                      m.telefono.length < 9 && (
                        <span className="text-xs font-medium text-rose-600">
                          Debe tener exactamente 9 dígitos.
                        </span>
                      )}
                  </div>
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Rol o función (opcional)
                    </label>
                    <input
                      type="text"
                      value={m.rol}
                      onChange={(e) => updateMiembro(i, "rol", e.target.value)}
                      className={FIELD_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm shadow-blue-600/25 cursor-pointer"
        >
          {submitting ? "Guardando…" : "Guardar brigada"}
        </button>
      </div>
    </div>
  );
}
