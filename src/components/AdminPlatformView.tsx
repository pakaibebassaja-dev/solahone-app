"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Download,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatCurrencyIdr, getSegmentMeta } from "@/lib/format";
import { Customer, Profile, Staff, Store, Visit } from "@/types/barberpulse";

type ExtendedStaff = Staff & {
  commission_percent?: number | null;
};

type PeriodPreset = "today" | "7d" | "month" | "all";

export function AdminPlatformView() {
  const router = useRouter();
  const { profile, switchStoreForSuperAdmin } = useBarberPulse();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [stores, setStores] = useState<Store[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [staffList, setStaffList] = useState<ExtendedStaff[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const [period, setPeriod] = useState<PeriodPreset>("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<string>("all");

  const isAuthorized = profile?.role === "super_admin" || profile?.role === "admin";

  const fetchPlatformData = useCallback(async () => {
    if (!supabase || !isAuthorized) return;
    setLoading(true);
    try {
      const [storesRes, visitsRes, custRes, staffRes, profRes] = await Promise.all([
        supabase.from("stores").select("*").order("created_at", { ascending: false }),
        supabase.from("visits").select("*").order("created_at", { ascending: false }).limit(2000),
        supabase.from("customers").select("*"),
        supabase.from("staff").select("*"),
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      ]);

      setStores((storesRes.data ?? []) as Store[]);
      setVisits((visitsRes.data ?? []) as Visit[]);
      setCustomers((custRes.data ?? []) as Customer[]);
      setStaffList((staffRes.data ?? []) as ExtendedStaff[]);
      setProfiles((profRes.data ?? []) as Profile[]);
    } finally {
      setLoading(false);
    }
  }, [supabase, isAuthorized]);

  useEffect(() => {
    fetchPlatformData();
  }, [fetchPlatformData]);

  const filteredVisits = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysStart = todayStart - 6 * 24 * 60 * 60 * 1000;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return visits.filter((v) => {
      if (period === "all") return true;
      const ts = new Date(v.created_at).getTime();
      if (period === "today") return ts >= todayStart;
      if (period === "7d") return ts >= sevenDaysStart;
      if (period === "month") return ts >= monthStart;
      return true;
    });
  }, [visits, period]);

  const analytics = useMemo(() => {
    const staffMap = new Map<string, ExtendedStaff>(staffList.map((s) => [s.id, s]));

    let totalGmv = 0;
    let totalCommission = 0;
    let totalTips = 0;
    let totalPaidTx = 0;

    const storeMetrics = new Map<
      string,
      {
        store: Store;
        ownerName: string;
        ownerPhone: string;
        staffCount: number;
        customerCount: number;
        txCount: number;
        grossRevenue: number;
        commissionTotal: number;
        netStoreRevenue: number;
      }
    >();

    for (const st of stores) {
      const ownerProf = profiles.find((p) => p.store_id === st.id && p.role === "owner");
      storeMetrics.set(st.id, {
        store: st,
        ownerName: ownerProf?.full_name || "Owner",
        ownerPhone: ownerProf?.whatsapp_number || st.phone || "-",
        staffCount: staffList.filter((s) => s.store_id === st.id && s.is_active).length,
        customerCount: customers.filter((c) => c.store_id === st.id).length,
        txCount: 0,
        grossRevenue: 0,
        commissionTotal: 0,
        netStoreRevenue: 0,
      });
    }

    const dailyMap = new Map<string, { date: string; label: string; gmv: number; tx: number }>();

    for (const v of filteredVisits) {
      if (v.is_reward_redeemed) continue;
      const amount = Number(v.amount_paid ?? v.service_price ?? 0);
      const tip = Number(v.tip_amount ?? 0);
      const stf = v.staff_id ? staffMap.get(v.staff_id) : undefined;
      const rate = Number(stf?.commission_percent ?? stf?.commission_rate ?? 0);
      const comm = Math.round((amount * rate) / 100);

      totalGmv += amount;
      totalCommission += comm;
      totalTips += tip;
      totalPaidTx += 1;

      const sm = storeMetrics.get(v.store_id);
      if (sm) {
        sm.txCount += 1;
        sm.grossRevenue += amount;
        sm.commissionTotal += comm;
        sm.netStoreRevenue += amount - comm;
      }

      const d = new Date(v.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      const dayRow = dailyMap.get(key) || { date: key, label, gmv: 0, tx: 0 };
      dayRow.gmv += amount;
      dayRow.tx += 1;
      dailyMap.set(key, dayRow);
    }

    const rankedStores = Array.from(storeMetrics.values())
      .filter((item) => {
        if (segmentFilter !== "all" && item.store.business_type !== segmentFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          item.store.name.toLowerCase().includes(q) ||
          item.store.id.toLowerCase().includes(q) ||
          item.ownerName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.grossRevenue - a.grossRevenue);

    const dailyTrend = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const maxGmv = Math.max(1, ...dailyTrend.map((d) => d.gmv));

    return {
      totalGmv,
      totalCommission,
      totalNetPlatform: totalGmv - totalCommission,
      totalTips,
      totalPaidTx,
      rankedStores,
      dailyTrend,
      maxGmv,
    };
  }, [stores, filteredVisits, customers, staffList, profiles, searchQuery, segmentFilter]);

  const handleOpenStoreWorkspace = async (storeId: string) => {
    await switchStoreForSuperAdmin(storeId);
    router.push("/");
  };

  const handleExportAllStoresCsv = () => {
    const headers = [
      "ID Toko",
      "Nama Usaha",
      "Kategori",
      "Nama Owner",
      "WA Owner",
      "Staf Aktif",
      "Pelanggan",
      "Transaksi",
      "Omzet Kotor (Rp)",
      "Komisi Staf (Rp)",
      "Pendapatan Bersih Toko (Rp)",
    ];

    const rows = analytics.rankedStores.map((r) => [
      `"${r.store.id}"`,
      `"${r.store.name}"`,
      `"${r.store.business_type}"`,
      `"${r.ownerName}"`,
      `"${r.ownerPhone}"`,
      r.staffCount,
      r.customerCount,
      r.txCount,
      r.grossRevenue,
      r.commissionTotal,
      r.netStoreRevenue,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Rekap-Seluruh-Toko-SolahOne-${period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isAuthorized) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-[#B45309]">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-serif text-xl font-bold text-[#18181B]">
          Akses Terbatas Tim Developer SolahOne
        </h2>
        <p className="mt-1 max-w-md text-xs text-zinc-500">
          Halaman pemantauan seluruh toko klien hanya dapat diakses oleh Super Admin &amp; Team Admin.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {profile?.role === "super_admin" ? "Super Admin • Owner Developer" : "Admin • Team Developer"}
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Pusat Pantau &amp; Rekap Keuangan Seluruh Toko
          </h1>
          <p className="mt-0.5 text-xs text-zinc-600">
            Pantau pertumbuhan transaksi seluruh tenant SolahOne, peringkat omzet toko, dan bantuan support klien.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchPlatformData}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportAllStoresCsv}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#18181B] px-4 text-xs font-bold text-amber-300 shadow-sm hover:bg-zinc-800"
          >
            <Download className="h-4 w-4" />
            Export Rekap Semua Toko (CSV)
          </button>
        </div>
      </div>

      {/* Filter Periode */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-3 shadow-card">
        {(
          [
            { id: "today", label: "Hari Ini" },
            { id: "7d", label: "7 Hari Terakhir" },
            { id: "month", label: "Bulan Ini" },
            { id: "all", label: "Semua Waktu" },
          ] as { id: PeriodPreset; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              period === tab.id
                ? "bg-[#B45309] text-white"
                : "bg-[#F8F7F4] text-zinc-600 hover:bg-zinc-200/70"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4 KPI Utama Lintas Toko */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500">
            <span>Total Toko Aktif</span>
            <Building2 className="h-4 w-4 text-[#B45309]" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-[#18181B]">{stores.length} Toko</p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {customers.length} total pelanggan terdaftar
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#B45309]">
            <span>Total Omzet Lintas Toko</span>
            <TrendingUp className="h-4 w-4 text-[#B45309]" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-[#92400E]">
            {formatCurrencyIdr(analytics.totalGmv)}
          </p>
          <p className="mt-1 text-[11px] text-amber-800/80">
            Dari {analytics.totalPaidTx} transaksi sukses
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#059669]">
            <span>Total Laba Bersih Toko</span>
            <Wallet className="h-4 w-4 text-[#059669]" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-emerald-950">
            {formatCurrencyIdr(analytics.totalNetPlatform)}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800">
            Komisi tim terdistribusi: {formatCurrencyIdr(analytics.totalCommission)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500">
            <span>Total SDM &amp; Akun</span>
            <Users className="h-4 w-4 text-zinc-500" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-[#18181B]">
            {staffList.length} Staf
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {profiles.length} akun login aktif di sistem
          </p>
        </div>
      </div>

      {/* GRAFIK PERKEMBANGAN OMZET GABUNGAN SELURUH TOKO */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#B45309]" />
            <h2 className="font-serif text-lg font-bold text-[#18181B]">
              Grafik Pertumbuhan Omzet Gabungan Seluruh Toko
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-zinc-500">14 Hari Aktif Terakhir</span>
        </div>

        {analytics.dailyTrend.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-400">
            Belum ada data transaksi pada periode ini.
          </p>
        ) : (
          <div className="mt-5 grid h-52 grid-cols-7 items-end gap-2 sm:grid-cols-14 sm:gap-3">
            {analytics.dailyTrend.map((day) => {
              const heightPct = Math.max(8, Math.round((day.gmv / analytics.maxGmv) * 100));
              return (
                <div key={day.date} className="group flex h-full flex-col items-center justify-end">
                  <div className="mb-1 hidden text-center text-[10px] font-bold text-[#B45309] group-hover:block">
                    {formatCurrencyIdr(day.gmv)}
                  </div>
                  <div
                    title={`${day.date} • Total GMV: ${formatCurrencyIdr(day.gmv)} (${day.tx} transaksi)`}
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[34px] rounded-t-lg bg-gradient-to-t from-[#B45309] to-amber-400 shadow-sm transition-all group-hover:brightness-110"
                  />
                  <span className="mt-1.5 text-[10px] font-bold text-zinc-500">{day.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* TABEL DETAIL PERKEMBANGAN PER TOKO */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B]">
              Detail Keuangan &amp; Perkembangan Tiap Toko ({analytics.rankedStores.length})
            </h2>
            <p className="text-xs text-zinc-500">
              Klik &ldquo;Cek Toko&rdquo; untuk masuk ke ruang kerja toko klien dan membantu operasional.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari toko / ID / owner..."
                className="min-h-[38px] rounded-xl border border-zinc-300 bg-[#F8F7F4] pl-8 pr-3 text-xs font-medium text-[#18181B]"
              />
            </div>
            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              className="min-h-[38px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-semibold text-[#18181B]"
            >
              <option value="all">Semua Kategori</option>
              <option value="barbershop">Barbershop</option>
              <option value="salon">Salon</option>
              <option value="carwash">Carwash</option>
              <option value="bengkel">Bengkel</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                <th className="py-3 pr-4">Toko &amp; Owner</th>
                <th className="py-3 px-2 text-center">Staf / Pelanggan</th>
                <th className="py-3 px-2 text-center">Transaksi</th>
                <th className="py-3 px-3 text-right">Omzet Kotor</th>
                <th className="py-3 px-3 text-right text-[#B45309]">Komisi Tim</th>
                <th className="py-3 px-3 text-right text-[#059669]">Bersih Toko</th>
                <th className="py-3 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {analytics.rankedStores.map((row) => {
                const seg = getSegmentMeta(row.store.business_type);
                return (
                  <tr key={row.store.id} className="hover:bg-[#F8F7F4]/70">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#18181B]">{row.store.name}</span>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-600">
                          {row.store.id}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {seg.label} • Owner: {row.ownerName} ({row.ownerPhone})
                      </p>
                    </td>
                    <td className="py-3.5 px-2 text-center font-semibold text-zinc-700">
                      {row.staffCount} staf • {row.customerCount} plg
                    </td>
                    <td className="py-3.5 px-2 text-center font-bold text-[#18181B]">
                      {row.txCount}x
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-[#18181B]">
                      {formatCurrencyIdr(row.grossRevenue)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-[#B45309]">
                      {formatCurrencyIdr(row.commissionTotal)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-[#059669]">
                      {formatCurrencyIdr(row.netStoreRevenue)}
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenStoreWorkspace(row.store.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#18181B] px-3 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-zinc-800"
                      >
                        Cek Toko
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
