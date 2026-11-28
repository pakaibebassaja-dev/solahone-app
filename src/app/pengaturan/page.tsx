"use client";

import React from "react";
import { ProtectedShell } from "@/components/ProtectedShell";
import { SettingsView } from "@/components/SettingsView";

export default function PengaturanPage() {
  return (
    <ProtectedShell>
      <SettingsView />
    </ProtectedShell>
  );
}
