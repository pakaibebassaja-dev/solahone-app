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

  // Mode: "login" or "register"
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Form states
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
      const res = await signInWithPassword(email, password);
      if (!res.ok) {
        setError(res.error || "Email atau kata sandi tidak sesuai.");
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

    if (!businessName.trim()) {
      setError("Silakan isi nama usaha Anda.");
      return;
    }
    if (!ownerName.trim()) {
      setError("Silakan isi nama pemilik usaha.");
      return;
    }
    if (!ownerPhone.trim()) {
      setError("Silakan isi nomor WhatsApp pemilik usaha.");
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
      {/* Dynamic Ambient Gold / Bronze Glow Effects */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-amber-600/15 via-amber-500/10 to-transparent blur-[140px] animate-ambient-pulse" />
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-amber-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-amber-700/10 blur-[120px]" />

      {/* Subtle Luxury Radial Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,transparent_20%,#0B0D10_85%)]" />

      {/* Main Glassmorphism Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-amber-500/25 bg-zinc-900/75 p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85),0_0_40px_rgba(217,119,6,0.12)] backdrop-blur-xl sm:p-8">
        {/* Brand Header with Golden Shield & Shimmer */}
        <div className="text-center">
          {/* Logo with GPU-accelerated diagonal sheen */}
          <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-2xl border border-amber-500/20 bg-[#0B0D10] p-1.5 shadow-[0_0_35px_rgba(217,119,6,0.22)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/solahone-shield.png"
              alt="SolahOne Gold Shield Logo"
              className="h-full w-full object-contain"
            />
            {/* Smooth Diagonal Gold Light Sweep (GPU-Accelerated) */}
            <div className="pointer-events-none absolute inset-0 animate-gold-sheen bg-gradient-to-r from-transparent via-amber-100/35 to-transparent" />
          </div>

          {/* SolahOne Gold Shimmer Title */}
          <h1 className="mt-4 font-serif text-3xl font-extrabold tracking-tight shimmer-gold-text sm:text-4xl">
            SolahOne
          </h1>

          {/* Official Tagline */}
          <p className="mx-auto mt-2 max-w-xs text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/70">
            SMART OPERATIONS, LOYALTY &amp; AUTOMATED HUB — ONE NEXT EXPERIENCE
          </p>
        </div>

        {/* Section Divider */}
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

        {/* Feedback Alerts */}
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

        {/* FORM 1: MASUK KE DASHBOARD */}
        {!isRegisterMode && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Email Terdaftar
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@solahone.id"
                  className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            {/* Gold Gradient Main Action Button */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#F59E0B] px-5 py-3.5 text-sm font-bold text-zinc-950 shadow-[0_10px_25px_rgba(217,119,6,0.3)] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-950" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                </>
              )}
            </button>

            {/* Elegant Link to Register */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(true);
                  setError("");
                  setSuccessMsg("");
                }}
                className="text-xs font-medium text-zinc-400 transition hover:text-amber-400"
              >
                Belum punya akun usaha?{" "}
                <span className="font-bold text-amber-400 underline decoration-amber-500/40 underline-offset-4 hover:decoration-amber-400">
                  Daftar Sekarang
                </span>
              </button>
            </div>
          </form>
        )}

        {/* FORM 2: PENDAFTARAN USAHA BARU */}
        {isRegisterMode && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-cat"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Kategori Usaha
              </label>
              <div className="relative mt-1">
                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <select
                  id="reg-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessType)}
                  className="min-h-[46px] w-full appearance-none rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-10 text-sm font-medium text-zinc-100 outline-none transition focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                >
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value} className="bg-zinc-900 text-zinc-100">
                      {cat.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-biz"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Nama Usaha
              </label>
              <div className="relative mt-1">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="reg-biz"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="cth: Solah Studio Grooming"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-owner"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Nama Pemilik (Owner)
              </label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="reg-owner"
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="cth: Budi Santoso"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                No. WhatsApp Owner
              </label>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="cth: 081234567890"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Email Akun
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@solahone.id"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-pass"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500/60" />
                <input
                  id="reg-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-[#13171F]/90 pl-10 pr-4 text-sm font-medium text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/70 focus:bg-[#151A24] focus:ring-1 focus:ring-amber-500/30"
                />
              </div>
            </div>

            {/* Gold Gradient Action Button */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#F59E0B] px-5 py-3.5 text-sm font-bold text-zinc-950 shadow-[0_10px_25px_rgba(217,119,6,0.3)] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-950" />
                  <span>Mendaftarkan Usaha...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Daftarkan Usaha Saya</span>
                </>
              )}
            </button>

            {/* Link back to login */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(false);
                  setError("");
                  setSuccessMsg("");
                }}
                className="text-xs font-medium text-zinc-400 transition hover:text-amber-400"
              >
                Sudah memiliki akun usaha?{" "}
                <span className="font-bold text-amber-400 underline decoration-amber-500/40 underline-offset-4 hover:decoration-amber-400">
                  Masuk di sini
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Card Footer */}
        <div className="mt-8 border-t border-zinc-800/80 pt-4 text-center">
          <p className="text-[11px] font-medium tracking-wide text-zinc-500">
            Sistem Manajemen Pelanggan dan Media Sosial
          </p>
        </div>
      </div>
    </div>
  );
}
