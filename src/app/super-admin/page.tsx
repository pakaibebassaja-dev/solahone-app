"use client";

import React, { Suspense } from "react";
import { SuperAdminDashboard } from "@/components/SuperAdminDashboard";
import { LoginView } from "@/components/LoginView";
import { useBarberPulse } from "@/context/BarberPulseContext";

export default function SuperAdminPage() {
  const { hydrated, loadingData, profile } = useBarberPulse();

  if (!hydrated || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D10]">
        <div className="rounded-2xl border border-amber-500/30 bg-zinc-900/80 px-6 py-4 text-sm font-semibold text-amber-300">
          Memuat Pusat Kendali SolahOne...
        </div>
      </div>
    );
  }

  if (!profile || profile.role !== "super_admin") {
    return <LoginView />;
  }

  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-400">Memuat data...</div>}>
      <SuperAdminDashboard />
    </Suspense>
  );
}
