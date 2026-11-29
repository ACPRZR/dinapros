"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Shield, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function RegistrarPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/ingresar`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-[#E5F0FD] via-[#EFF5FC] to-[#F8FBFF] px-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-blue-100/90 p-8 text-center shadow-xl shadow-blue-900/10">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 mb-2">
            Registro exitoso
          </h1>
          <p className="text-sm text-dim mb-6 leading-relaxed">
            Revisa tu correo para confirmar tu cuenta. Luego podrás ingresar a la plataforma.
          </p>
          <Link
            href="/ingresar"
            className="inline-block w-full bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3.5 px-6 shadow-sm shadow-blue-600/25 transition-colors"
          >
            Ir a Ingresar
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-gradient-to-b from-[#E5F0FD] via-[#EFF5FC] to-[#F8FBFF]">
      <header className="px-5 sm:px-6 py-4 max-w-5xl w-full mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-semibold text-accent-text text-sm hover:text-[#123A7E] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a LADP te ayuda
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-blue-100/90 shadow-xl shadow-blue-900/10 p-7 sm:p-8">
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#164185] to-[#1D5FD6] text-white flex items-center justify-center shadow-md shadow-blue-600/25 mb-4">
              <Shield className="w-7 h-7" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-accent-text">
              Nueva cuenta
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
              Registrarse
            </h1>
            <p className="text-sm text-dim mt-1">
              Crea tu acceso para registrar incidencias y entregas de ayuda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                className="text-sm font-semibold text-slate-700"
                htmlFor="email"
              >
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@ejemplo.com"
                className="bg-slate-50/70 focus:bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                className="text-sm font-semibold text-slate-700"
                htmlFor="password"
              >
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="bg-slate-50/70 focus:bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                className="text-sm font-semibold text-slate-700"
                htmlFor="confirm"
              >
                Confirmar contraseña
              </label>
              <input
                id="confirm"
                type="password"
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repite tu contraseña"
                className="bg-slate-50/70 focus:bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1D5FD6] focus:ring-4 focus:ring-blue-100 transition-all"
              />
            </div>

            {error && (
              <p className="text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex items-center justify-center gap-2 bg-[#1D5FD6] hover:bg-[#174DB3] text-white font-bold rounded-xl py-3.5 text-sm shadow-sm shadow-blue-600/25 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {loading ? "Registrando…" : "Registrarse"}
            </button>
          </form>

          <p className="mt-6 text-sm text-dim text-center">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/ingresar"
              className="text-accent-text font-semibold hover:underline"
            >
              Ingresar
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
