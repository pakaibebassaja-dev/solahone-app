"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronRight,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { getSegmentMeta } from "@/lib/format";

interface StoreRow {
  id: string;
  name: string;
  business_type: string;
  phone: string;
  address: string;
  created_at: string;
  owner_name: string;
  owner_wa: string;
  customer_count: number;
  visit_count: number;
}

export function SuperAdminDashboard() {
  const { signOut } = useBarberPulse();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [stores, setStores] = useState<StoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchAllStores = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      // Fetch all stores
      const { data: storeData } = await supabase
        .from("stores")
        .select("*")
        .order("created_at", { ascending: false });

      if (!storeData) { setStores([]); return; }

      // For each store, fetch owner profile + customer count + visit count
      const enriched: StoreRow[] = await Promise.all(
        storeData.map(async (s) => {
          const [ownerRes, custRes, visitRes] = await Promise.all([
            supabase
              .from("profiles")
              .select("full_name, whatsapp_number")
              .eq("store_id", s.id)
              .eq("role", "owner")
              .maybeSingle(),
            supabase
              .from("customers")
              .select("id", { count: "exact", head: true })
              .eq("store_id", s.id),
            supabase
              .from("visits")
              .select("id", { count: "exact", head: true })
              .eq("store_id", s.id),
          ]);

          return {
            id: s.id,
            name: s.name,
            business_type: s.business_type,
            phone: s.phone || "",
            address: s.address || "",
            created_at: s.created_at,
            owner_name: ownerRes.data?.full_name ?? "—",
            owner_wa: ownerRes.data?.whatsapp_number ?? "",
            customer_count: custRes.count ?? 0,
            visit_count: visitRes.count ?? 0,
          };
        })
      );

      setStores(enriched);
      setLastRefresh(new Date());
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchAllStores();
  }, [fetchAllStores]);

  const filtered = useMemo(() => {
    return stores.filter((s) => {
      const matchType = filterType === "all" || s.business_type === filterType;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.owner_name.toLowerCase().includes(q);
      return matchType && matchSearch;
    });
  }, [stores, search, filterType]);

  const totalCustomers = useMemo(() => stores.reduce((a, s) => a + s.customer_count, 0), [stores]);
  const totalVisits = useMemo(() => stores.reduce((a, s) => a + s.visit_count, 0), [stores]);

  const typeBadgeColor: Record<string, string> = {
    barbershop: "bg-blue-900/60 text-blue-300 border-blue-700/50",
    salon: "bg-pink-900/60 text-pink-300 border-pink-700/50",
    carwash: "bg-cyan-900/60 text-cyan-300 border-cyan-700/50",
    bengkel: "bg-orange-900/60 text-orange-300 border-orange-700/50",
  };

  const bizTypes = ["all", "barbershop", "salon", "carwash", "bengkel"];

  return (
    <div className="min-h-screen bg-[#0B0D10] text-white">
      {/* Top Nav */}
      <header className="border-b border-zinc-800/80 bg-zinc-900/70 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 shadow-lg shadow-amber-900/40">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-400 tracking-widest uppercase">SolahOne</p>
              <p className="text-sm font-bold text-white leading-none">Pusat Kendali Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchAllStores}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Perbarui
            </button>
            <button
              onClick={signOut}
              className="rounded-lg border border-red-800/50 bg-red-900/30 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-900/60"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 pb-12 sm:p-6">
        {/* Page Title */}
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Dashboard Pusat{" "}
            <span className="bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
              SolahOne
            </span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Pantau seluruh toko klien, pelanggan, dan performa kunjungan secara real-time.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total Toko", value: stores.length, icon: Building2, color: "text-amber-400" },
            { label: "Total Pelanggan", value: totalCustomers, icon: Users, color: "text-emerald-400" },
            { label: "Total Kunjungan", value: totalVisits, icon: TrendingUp, color: "text-blue-400" },
            { label: "Aktif Hari Ini", value: "—", icon: Sparkles, color: "text-purple-400" },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <div className="flex items-center gap-2">
                <card.icon className={`h-4 w-4 ${card.color}`} />
                <p className="text-xs font-semibold text-zinc-400">{card.label}</p>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white">{card.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama toko, ID, atau nama owner..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800/60 py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-amber-500/60"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto">
            {bizTypes.map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filterType === t
                    ? "bg-amber-600 text-white"
                    : "border border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-white"
                }`}
              >
                {t === "all" ? "Semua" : getSegmentMeta(t).label.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Store List */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-zinc-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Memuat data toko klien...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 py-16 text-center text-zinc-500">
            <Building2 className="mx-auto mb-3 h-10 w-10 opacity-30" />
            <p className="font-semibold">Tidak ada toko ditemukan</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => {
              const meta = getSegmentMeta(s.business_type);
              const badgeCls = typeBadgeColor[s.business_type] ?? "bg-zinc-800 text-zinc-400 border-zinc-700";
              const waHref = s.owner_wa
                ? `https://wa.me/${s.owner_wa.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Halo ${s.owner_name}, ini dari tim SolahOne terkait toko "${s.name}".`
                  )}`
                : null;

              return (
                <div
                  key={s.id}
                  className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 transition hover:border-zinc-700 sm:flex-row sm:items-center"
                >
                  {/* Left: Store Identity */}
                  <div className="flex flex-1 items-start gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-black ${badgeCls}`}
                    >
                      {s.business_type.slice(0, 3).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-white">{s.name}</p>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                          {meta.label.split(" ")[0]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-mono text-zinc-500">{s.id}</p>
                      {s.address && (
                        <p className="mt-0.5 truncate text-[11px] text-zinc-500">{s.address}</p>
                      )}
                    </div>
                  </div>

                  {/* Middle: Stats */}
                  <div className="flex items-center gap-6 sm:gap-8">
                    <div className="text-center">
                      <p className="text-lg font-extrabold text-white">{s.customer_count}</p>
                      <p className="text-[10px] font-semibold text-zinc-500">Pelanggan</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-extrabold text-white">{s.visit_count}</p>
                      <p className="text-[10px] font-semibold text-zinc-500">Kunjungan</p>
                    </div>
                    <div className="hidden text-center sm:block">
                      <p className="text-sm font-semibold text-white">{s.owner_name}</p>
                      <p className="text-[10px] font-semibold text-zinc-500">Owner</p>
                    </div>
                  </div>

                  {/* Right: WA Button */}
                  <div className="flex items-center gap-2">
                    {waHref ? (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-700/70 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Hubungi Owner
                      </a>
                    ) : (
                      <span className="rounded-xl border border-zinc-700 px-3.5 py-2 text-xs text-zinc-500">
                        No WA
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-zinc-600" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-zinc-600">
          SolahOne Platform Admin • Terakhir diperbarui:{" "}
          {lastRefresh.toLocaleTimeString("id-ID")}
        </p>
      </main>
    </div>
  );
}
