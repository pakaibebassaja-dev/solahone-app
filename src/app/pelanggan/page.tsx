"use client";

import React, { Suspense } from "react";
import { CustomerDirectory } from "@/components/CustomerDirectory";
import { ProtectedShell } from "@/components/ProtectedShell";

export default function PelangganPage() {
  return (
    <ProtectedShell>
      <Suspense fallback={<div className="p-6 text-sm text-zinc-500">Memuat daftar pelanggan...</div>}>
        <CustomerDirectory />
      </Suspense>
    </ProtectedShell>
  );
}
