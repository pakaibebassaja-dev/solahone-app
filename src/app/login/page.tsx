"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoginView } from "@/components/LoginView";
import { useBarberPulse } from "@/context/BarberPulseContext";

export default function LoginPage() {
  const router = useRouter();
  const { hydrated, loadingData, activeStore } = useBarberPulse();

  useEffect(() => {
    if (hydrated && !loadingData && activeStore) {
      router.replace("/");
    }
  }, [hydrated, loadingData, activeStore, router]);

  return <LoginView />;
}
