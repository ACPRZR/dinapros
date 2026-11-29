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
      className={`relative flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border-2 transition-all min-h-[120px] ${
        selected
          ? "border-accent bg-accent/10"
          : "border-edge bg-card hover:border-accent/50"
      }`}
    >
      {multi && (
        <span
          aria-hidden="true"
          className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
            selected
              ? "bg-accent text-fg"
              : "border border-edge bg-base/60"
          }`}
        >
          {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
        </span>
      )}
      <div className={selected ? "text-accent" : "text-dim"}>
        {icon}
      </div>
      <span
        className={`text-sm font-medium text-center leading-tight ${
          selected ? "text-fg" : "text-dim"
        }`}
      >
        {label}
      </span>
    </button>
  );
}
