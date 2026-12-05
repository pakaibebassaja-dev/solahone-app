"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { getSegmentMeta } from "@/lib/format";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeStore,
    profile,
    availableStores,
    customers,
    switchStoreForSuperAdmin,
    signOut,
  } = useBarberPulse();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const meta = useMemo(() => getSegmentMeta(activeStore?.business_type), [activeStore?.business_type]);

  if (!activeStore) {
    return null;
  }

  const isPlatformTeam = profile?.role === "super_admin" || profile?.role === "admin";
  const isOwnerOrAdmin = profile?.role === "owner" || isPlatformTeam;

  const navItems = [
    ...(isPlatformTeam
      ? [
          {
            href: "/admin",
            label: "Pusat Admin & Rekap Toko",
            description: "Grafik & omzet seluruh toko",
            icon: ShieldCheck,
          },
        ]
      : []),
    {
      href: "/",
      label: "Kasir & Transaksi",
      description: "Operasional harian",
      icon: LayoutDashboard,
    },
    {
      href: "/pelanggan",
      label: "Pelanggan & Loyalitas",
      description: `${customers.length} terdaftar`,
      icon: Users,
    },
    ...(isOwnerOrAdmin
      ? [
          {
            href: "/laporan",
            label: "Laporan Keuangan",
            description: "Omzet & komisi owner",
            icon: BarChart3,
          },
          {
            href: "/pengaturan",
            label: `${meta.staffLabel} & Layanan`,
            description: "Aset pegawai & tarif",
            icon: Settings,
          },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  const otherStores = isPlatformTeam
    ? availableStores.filter((s) => s.id !== activeStore.id)
    : [];

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#18181B] text-zinc-100">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/20 bg-[#0B0D10] p-1 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/solahone-shield.png"
                alt="SolahOne"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="font-serif text-lg font-bold tracking-tight text-white">
                SolahOne
              </span>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                Operations &amp; Loyalty Hub
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-4 mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#059669]">
              <span className="h-2 w-2 rounded-full bg-[#059669]" />
              {meta.label}
            </span>
            <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {activeStore.id}
            </span>
          </div>
          <p className="mt-1.5 font-serif text-base font-bold text-white">{activeStore.name}</p>
          <div className="mt-1 flex items-center justify-between text-xs text-zinc-400">
            <span className="truncate">{profile?.full_name || "Pengguna"}</span>
            <span className="text-[11px] font-semibold uppercase text-amber-400/80">
              {profile?.role || "owner"}
            </span>
          </div>
        </div>

        <nav className="mt-5 space-y-1.5 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[52px] items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-[#B45309] text-white shadow-sm"
                    : "text-zinc-300 hover:bg-zinc-800/80 hover:text-white"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-white" : "text-zinc-400"}`} />
                <div className="min-w-0">
                  <div className="truncate">{item.label}</div>
                  <div
                    className={`truncate text-[11px] font-normal ${
                      isActive ? "text-amber-100" : "text-zinc-500"
                    }`}
                  >
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-zinc-800 p-4">
        {otherStores.slice(0, 3).map((store) => (
          <button
            key={store.id}
            type="button"
            onClick={async () => {
              await switchStoreForSuperAdmin(store.id);
              setMobileMenuOpen(false);
            }}
            className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-left text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
          >
            <span className="truncate">Pindah ke {store.name}</span>
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          </button>
        ))}

        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-800/80 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-red-950/60 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          Keluar Akun
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <aside className="hidden w-72 shrink-0 border-r border-zinc-800 lg:block">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{sidebarBody}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-[#18181B] px-4 py-3 text-white lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-serif text-base font-bold leading-tight text-white">
                {activeStore.name}
              </p>
              <p className="text-[11px] text-amber-400">
                {meta.label} • {activeStore.id}
              </p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
