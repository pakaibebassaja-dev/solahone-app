"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useBarberPulse } from "@/context/BarberPulseContext";

export function ProtectedShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { hydrated, loadingData, activeStore } = useBarberPulse();

  useEffect(() => {
    if (hydrated && !loadingData && !activeStore) {
      router.replace("/login");
    }
  }, [hydrated, loadingData, activeStore, router]);

  if (!hydrated || loadingData || !activeStore) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4]">
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-4 text-sm font-semibold text-zinc-600 shadow-card">
          Menghubungkan ruang kerja Supabase...
        </div>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
