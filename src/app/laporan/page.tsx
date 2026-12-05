"use client";

import React from "react";
import { ProtectedShell } from "@/components/ProtectedShell";
import { OwnerFinanceView } from "@/components/OwnerFinanceView";

export default function LaporanPage() {
  return (
    <ProtectedShell>
      <OwnerFinanceView />
    </ProtectedShell>
  );
}
