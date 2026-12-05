"use client";

import React from "react";
import { ProtectedShell } from "@/components/ProtectedShell";
import { AdminPlatformView } from "@/components/AdminPlatformView";

export default function AdminPage() {
  return (
    <ProtectedShell>
      <AdminPlatformView />
    </ProtectedShell>
  );
}
