"use client";

import React from "react";
import { ProtectedShell } from "@/components/ProtectedShell";
import { SettingsView } from "@/components/SettingsView";
import { StaffAssetManager } from "@/components/StaffAssetManager";

export default function PengaturanPage() {
  return (
    <ProtectedShell>
      <div className="space-y-8">
        <SettingsView />
        <StaffAssetManager />
      </div>
    </ProtectedShell>
  );
}
