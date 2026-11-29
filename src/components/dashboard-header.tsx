"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";

type NavItem = {
  href: string;
  label: string;
  icon: typeof AlertTriangle;
  adminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/panel/incidencias", label: "Incidencias", icon: AlertTriangle },
  { href: "/panel/ayudas", label: "Ayudas", icon: HeartHandshake },
  { href: "/panel/brigadas", label: "Brigadas", icon: Users },
  { href: "/panel/buscar", label: "Buscar", icon: Search },
  {
    href: "/panel-de-control",
    label: "Panel de control",
    icon: LayoutDashboard,
    adminOnly: true,
  },
];

export default function DashboardHeader({
  role = "usuario",
}: {
  role?: UserRole;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const homeHref = role === "admin" ? "/paneladmin" : "/panel";

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || role === "admin",
  );

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0F2C59] via-[#164185] to-[#1D56B3] text-white shadow-md shadow-blue-950/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Top row: brand + mobile logout */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href={homeHref}
            className="inline-flex items-center gap-2.5 font-bold text-white text-sm sm:text-base tracking-tight hover:text-blue-100 transition-colors shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-sm">
              <Shield className="w-4 h-4" />
            </span>
            <span>LADP te ayuda</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="lg:hidden inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl px-3 py-1.5 transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>

        {/* 1-tap module navigation buttons */}
        <nav
          aria-label="Navegación principal"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0 -mx-1 px-1"
        >
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm whitespace-nowrap transition-all shrink-0 border ${
                  isActive
                    ? "bg-white text-[#123A7E] font-bold shadow-sm border-white"
                    : "text-blue-100 font-medium border-transparent hover:text-white hover:bg-white/12"
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop logout button */}
        <button
          type="button"
          onClick={handleLogout}
          className="hidden lg:inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl px-3.5 py-2 transition-colors shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
