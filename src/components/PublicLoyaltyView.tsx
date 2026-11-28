"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Clock,
  History,
  Loader2,
  MapPin,
  Phone,
  Scissors,
  Search,
  Sparkles,
} from "lucide-react";
import { StampCard } from "@/components/StampCard";
import { daysSince, formatDateId, formatPhoneDisplay, normalizePhone } from "@/lib/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { PublicLoyaltyResponse } from "@/types/barberpulse";

interface PublicLoyaltyViewProps {
  slug: string;
}

export function PublicLoyaltyView({ slug }: PublicLoyaltyViewProps) {
  const { isConfigured } = getSupabaseEnv();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [storeInfo, setStoreInfo] = useState<PublicLoyaltyResponse["store"]>(null);
  const [loadingStore, setLoadingStore] = useState(true);
  const [lookingUp, setLookingUp] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [submittedPhone, setSubmittedPhone] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [result, setResult] = useState<PublicLoyaltyResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    async function fetchStore() {
      if (!supabase) {
        setLoadingStore(false);
        return;
      }
      setLoadingStore(true);
      const { data, error } = await supabase.rpc("get_public_store_by_slug", {
        p_slug: slug,
      });
      if (!mounted) return;
      if (!error && data) {
        setStoreInfo(data as PublicLoyaltyResponse["store"]);
      } else {
        setStoreInfo(null);
      }
      setLoadingStore(false);
    }
    void fetchStore();
    return () => {
      mounted = false;
    };
  }, [supabase, slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePhone(phoneInput);
    setSubmittedPhone(norm);
    setLookupError("");

    if (!supabase) {
      setLookupError("Supabase belum dikonfigurasi di .env.local.");
      return;
    }

    setLookingUp(true);
    try {
      const { data, error } = await supabase.rpc("get_public_customer_loyalty", {
        p_slug: slug,
        p_whatsapp: norm,
      });
      if (error) {
        setLookupError(error.message);
        setResult(null);
        return;
      }
      setResult(data as PublicLoyaltyResponse);
    } finally {
      setLookingUp(false);
    }
  };

  if (loadingStore) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat kartu loyalitas...
        </div>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F7F4] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-amber-300 bg-white p-8 shadow-card">
          <AlertCircle className="mx-auto h-10 w-10 text-[#B45309]" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#18181B]">
            Supabase Belum Dikonfigurasi
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600">
            Isi <code className="rounded bg-zinc-100 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            dan{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            di <code className="rounded bg-zinc-100 px-1 py-0.5">.env.local</code> lalu jalankan{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5">supabase/schema.sql</code> agar
            halaman cek poin publik dapat membaca data toko secara langsung.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#18181B] px-5 text-xs font-bold text-white"
          >
            Ke Halaman Login
          </Link>
        </div>
      </div>
    );
  }

  if (!storeInfo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F7F4] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-card">
          <AlertCircle className="mx-auto h-10 w-10 text-[#DC2626]" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#18181B]">
            Barbershop Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Tautan cek poin{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5">/cek-poin/{slug}</code> tidak
            terdaftar atau nonaktif.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#18181B] px-5 text-xs font-bold text-white"
          >
            Kembali ke SolahOne
          </Link>
        </div>
      </div>
    );
  }

  const matchedCustomer = result?.customer ?? null;
  const matchedVisits = result?.visits ?? [];
  const lastNote =
    matchedVisits.find((v) => !v.is_reward_redeemed && v.style_notes)?.style_notes ||
    "Belum ada catatan potongan";

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <header className="bg-[#18181B] px-4 pb-10 pt-6 text-white">
        <div className="mx-auto max-w-md">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full bg-zinc-800 px-3 py-1 text-[11px] font-semibold text-amber-400">
              <Scissors className="h-3.5 w-3.5" />
              SolahOne Member Card
            </div>
            <span className="text-xs font-semibold text-emerald-400">
              Target {storeInfo.stamp_target} Stempel
            </span>
          </div>

          <h1 className="mt-4 font-serif text-2xl font-bold tracking-tight text-white">
            {storeInfo.name}
          </h1>
          <p className="mt-1 text-xs text-zinc-300">{storeInfo.tagline}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-zinc-400">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            {storeInfo.address}
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-5 max-w-md space-y-5 px-4 pb-12">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-elevated">
          <h2 className="font-serif text-lg font-bold text-[#18181B]">
            Cek Kartu Stempel & Riwayat Potongan
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Masukkan nomor WhatsApp yang Anda daftarkan di kasir {storeInfo.name}.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B45309]" />
              <input
                type="tel"
                inputMode="tel"
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="min-h-[52px] w-full rounded-xl border-2 border-zinc-300 bg-[#F8F7F4] pl-10 pr-4 text-base font-bold text-[#18181B] outline-none transition focus:border-[#B45309] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={lookingUp}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#92400E] disabled:opacity-60"
            >
              {lookingUp ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mencari Data...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Lihat Poin Saya
                </>
              )}
            </button>
          </form>

          {lookupError && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-[#DC2626]">
              {lookupError}
            </div>
          )}
        </section>

        {submittedPhone && !lookingUp && !lookupError && !matchedCustomer && (
          <section className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-card">
            <AlertCircle className="mx-auto h-9 w-9 text-[#B45309]" />
            <h3 className="mt-3 font-serif text-lg font-bold text-[#18181B]">
              Nomor Belum Terdaftar
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600">
              Nomor <strong>{formatPhoneDisplay(submittedPhone)}</strong> belum ditemukan di{" "}
              <strong>{storeInfo.name}</strong>. Sebutkan nomor WhatsApp Anda ke kasir saat
              kunjungan berikutnya untuk mulai mengumpulkan stempel!
            </p>
          </section>
        )}

        {matchedCustomer && (
          <div className="space-y-4">
            {matchedCustomer.current_stamps >= storeInfo.stamp_target && (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-400 bg-emerald-50 p-4 text-emerald-950 shadow-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#059669]">
                    Selamat! Anda Berhak Gratis Potong!
                  </p>
                  <p className="text-xs text-emerald-900">
                    Tunjukkan layar ini ke kasir {storeInfo.name} untuk menukarkan hadiah Anda.
                  </p>
                </div>
              </div>
            )}

            <StampCard
              customerName={matchedCustomer.name}
              shopName={storeInfo.name}
              stamps={matchedCustomer.current_stamps}
              stampTarget={storeInfo.stamp_target}
              rewardsClaimed={matchedCustomer.redeemed_count}
            />

            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Catatan Potongan Terakhir
                </span>
                {(() => {
                  const days = daysSince(matchedCustomer.last_visit_at);
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        days > 21
                          ? "bg-red-100 text-[#DC2626]"
                          : "bg-emerald-100 text-[#059669]"
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {days === 0 ? "Hari ini" : `${days} hari lalu`}
                    </span>
                  );
                })()}
              </div>

              <div className="mt-3 rounded-xl bg-[#F8F7F4] p-3.5">
                <p className="text-sm font-semibold leading-relaxed text-[#18181B]">
                  &ldquo;{lastNote}&rdquo;
                </p>
              </div>

              <div className="mt-5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  <History className="h-3.5 w-3.5" />
                  Riwayat Kunjungan ({matchedVisits.length})
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {matchedVisits.map((visit) => (
                    <li
                      key={visit.id}
                      className="rounded-xl border border-zinc-100 bg-[#F8F7F4]/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#18181B]">{visit.service_name}</span>
                        <span className="text-[11px] font-semibold text-zinc-500">
                          {formatDateId(visit.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-zinc-600">Capster: {visit.barber_name}</p>
                      <p className="mt-0.5 italic text-zinc-500">{visit.style_notes}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}

        <footer className="pt-4 text-center text-[11px] text-zinc-400">
          Ditenagai oleh <strong className="text-zinc-600">SolahOne</strong> •{" "}
          solahone.app
        </footer>
      </main>
    </div>
  );
}
