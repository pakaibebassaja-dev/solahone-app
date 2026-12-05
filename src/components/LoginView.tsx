"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { normalizePhone } from "@/lib/format";
import { BusinessType } from "@/types/barberpulse";

const BUSINESS_CATEGORIES: { value: BusinessType; label: string }[] = [
  { value: "barbershop", label: "Barbershop & Grooming" },
  { value: "salon", label: "Salon Wanita & Beauty Care" },
  { value: "carwash", label: "Carwash & Auto Detailing" },
  { value: "bengkel", label: "Bengkel & Service Kendaraan" },
];

export function LoginView() {
  const router = useRouter();
  const { signInWithPassword, onboardNewBusiness } = useBarberPulse();

  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState<BusinessType>("barbershop");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);

    try {
      const trimmed = identifier.trim();
      const loginEmail = trimmed.includes("@")
        ? trimmed
        : `${normalizePhone(trimmed)}@staff.solahone.local`;

      const res = await signInWithPassword(loginEmail, password);
      if (!res.ok) {
        setError("Email / No. WhatsApp atau kata sandi tidak sesuai.");
        return;
      }
      router.push("/");
    } catch {
      setError("Terjadi kendala saat menghubungkan ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!businessName.trim() || !ownerName.trim() || !ownerPhone.trim()) {
      setError("Silakan lengkapi nama usaha, nama pemilik, dan nomor WhatsApp.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onboardNewBusiness({
        businessType: category,
        businessName,
        ownerName,
        ownerPhone,
        email,
        password,
      });

      if (!res.ok) {
        setError(res.error || "Pendaftaran gagal. Periksa kembali data Anda.");
        return;
      }

      if (res.error) {
        setSuccessMsg(res.error);
      } else {
        setSuccessMsg("Pendaftaran berhasil! Akun dan sistem toko Anda telah siap.");
        setTimeout(() => router.push("/"), 800);
      }
    } catch {
      setError("Terjadi kendala saat memproses pendaftaran usaha.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0D10] px-4 py-12 text-zinc-100 sm:px-6">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-amber-600/15 via-amber-500/10 to-transparent blur-[140px] animate-ambient-pulse" />
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-amber-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-amber-700/10 blur-[120px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,transparent_20%,#0B0D10_85%)]" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-amber-500/25 bg-zinc-900/75 p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85),0_0_40px_rgba(217,119,6,0.12)] backdrop-blur-xl sm:p-8">
        <div className="text-center">
          <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-2xl border border-amber-500/20 bg-[#0B0D10] p-1.5 shadow-[0_0_35px_rgba(217,119,6,0.22)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/solahone-shield.png"
              alt="SolahOne Gold Shield Logo"
              className="h-full w-full object-contain"
            />
            <div className="pointer-events-none absolute inset-0 animate-gold-sheen bg-gradient-to-r from-transparent via-amber-100/35 to-transparent" />
          </div>

          <h1 className="mt-4 font-serif text-3xl font-extrabold tracking-tight shimmer-gold-text sm:text-4xl">
            SolahOne
          </h1>

          <p className="mx-auto mt-2 max-w-xs text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/70">
            SMART OPERATIONS, LOYALTY &amp; AUTOMATED HUB — ONE NEXT EXPERIENCE
          </p>
        </div>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-amber-500/15" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-zinc-900/90 px-3 text-[11px] font-semibold uppercase tracking-wider text-amber-400/80">
              {isRegisterMode ? "Pendaftaran Usaha Baru" : "Masuk ke Dashboard"}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-xs font-medium text-red-200 backdrop-blur-md">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-3 text-xs font-medium text-emerald-200 backdrop-blur-md">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {!isRegisterMode && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Email atau No. WhatsApp Pegawai
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="owner@solahone.id atau 081234567890"
                  className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-50
