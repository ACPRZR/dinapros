"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";

type OptionCardProps = {
  icon: ReactNode;
  label: string;
  selected: boolean;
  multi?: boolean;
  onClick: () => void;
};

export default function OptionCard({
  icon,
  label,
  selected,
  multi = false,
  onClick,
}: OptionCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`group relative flex flex-col items-center justify-center gap-3 p-4 sm:p-5 rounded-2xl border-2 transition-all min-h-[112px] cursor-pointer ${
        selected
          ? "bg-[#EFF6FF] border-blue-600 ring-4 ring-blue-100 text-[#0F2C59] shadow-sm"
          : "bg-white border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-blue-50/40 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      }`}
    >
      {multi ? (
        <span
          aria-hidden="true"
          className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
            selected
              ? "bg-[#1D5FD6] text-white"
              : "border border-slate-300 bg-white group-hover:border-blue-400"
          }`}
        >
          {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
        </span>
      ) : (
        selected && (
          <span
            aria-hidden="true"
            className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#1D5FD6] text-white flex items-center justify-center"
          >
            <Check className="w-3.5 h-3.5" strokeWidth={3} />
          </span>
        )
      )}

      <div
        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
          selected
            ? "bg-[#1D5FD6] text-white shadow-sm shadow-blue-600/25"
            : "bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-700"
        }`}
      >
        {icon}
      </div>

      <span
        className={`text-sm text-center leading-tight ${
          selected ? "font-bold text-[#0F2C59]" : "font-semibold text-slate-800"
        }`}
      >
        {label}
      </span>
    </button>
  );
}
