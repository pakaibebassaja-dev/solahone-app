"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { CashierDashboard } from "@/components/CashierDashboard";
import { LoginView } from "@/components/LoginView";
import { useBarberPulse } from "@/context/BarberPulseContext";

export default function HomePage() {
  const { hydrated, loadingData, activeStore, profile } = useBarberPulse();
  const router = useRouter();

  // Super admin auto-redirect to control center
  useEffect(() => {
    if (hydrated && profile?.role === "super_admin") {
      router.replace("/super-admin");
    }
  }, [hydrated, profile?.role, router]);

  if (!hydrated || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4]">
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-4 text-sm font-semibold text-zinc-600 shadow-card">
          Memuat SolahOne...
        </div>
      </div>
    );
  }

  // Super admin sees redirect, don't show store UI
  if (profile?.role === "super_admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D10]">
        <div className="rounded-2xl border border-amber-500/30 bg-zinc-900/80 px-6 py-4 text-sm font-semibold text-amber-300">
          Mengalihkan ke Pusat Kendali...
        </div>
      </div>
    );
  }

  if (!activeStore) {
    return <LoginView />;
  }

  return (
    <AppShell>
      <Suspense fallback={<div className="p-6 text-sm text-zinc-500">Memuat kasir...</div>}>
        <CashierDashboard />
      </Suspense>
    </AppShell>
  );
}
