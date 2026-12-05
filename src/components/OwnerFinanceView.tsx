"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  Calendar,
  Download,
  Lock,
  Percent,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { formatCurrencyIdr, getSegmentMeta } from "@/lib/format";
import { Staff } from "@/types/barberpulse";

type ExtendedStaff = Staff & {
  commission_percent?: number | null;
  position?: string | null;
};

type PeriodPreset = "today" | "7d" | "month" | "all" | "custom";

function toLocalDateStr(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function OwnerFinanceView() {
  const { activeStore, profile, staff, visits } = useBarberPulse();
  const meta = useMemo(() => getSegmentMeta(activeStore?.business_type), [activeStore?.business_type]);

  const now = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalDateStr(now), [now]);
  const firstOfMonthStr = useMemo(
    () => toLocalDateStr(new Date(now.getFullYear(), now.getMonth(), 1)),
    [now]
  );

  const [preset, setPreset] = useState<PeriodPreset>("month");
  const [startDate, setStartDate] = useState<string>(firstOfMonthStr);
  const [endDate, setEndDate] = useState<string>(todayStr);

  // Kunci akses khusus Owner & Super Admin
  const isAuthorized = profile?.role === "owner" || profile?.role === "super_admin";

  const handlePresetChange = (next: PeriodPreset) => {
    setPreset(next);
    const current = new Date();
    const end = toLocalDateStr(current);

    if (next === "today") {
      setStartDate(end);
      setEndDate(end);
    } else if (next === "7d") {
      const past = new Date(current);
      past.setDate(past.getDate() - 6);
      setStartDate(toLocalDateStr(past));
      setEndDate(end);
    } else if (next === "month") {
      setStartDate(toLocalDateStr(new Date(current.getFullYear(), current.getMonth(), 1)));
      setEndDate(end);
    } else if (next === "all") {
      setStartDate("");
      setEndDate("");
    }
  };

  // Filter kunjungan sesuai periode tanggal
  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (preset === "all") return true;
      const visitDate = toLocalDateStr(new Date(v.created_at));
      if (startDate && visitDate < startDate) return false;
      if (endDate && visitDate > endDate) return false;
      return true;
    });
  }, [visits, preset, startDate, endDate]);

  // Kalkulasi Rekap Keuangan & Bagi Hasil Komisi per Pegawai
  const report = useMemo(() => {
    const typedStaff = staff as ExtendedStaff[];
    const staffMap = new Map<string, ExtendedStaff>(typedStaff.map((s) => [s.id, s]));

    let grossRevenue = 0;
    let totalTips = 0;
    let paidTransactions = 0;
    let rewardRedemptions = 0;

    const perStaff = new Map<
      string,
      {
        staffId: string;
        name: string;
        nickname: string;
        roleLabel: string;
        commissionRate: number;
        txCount: number;
        grossSales: number;
        tips: number;
        commissionAmount: number;
        netStoreShare: number;
      }
    >();

    // Inisialisasi semua pegawai agar tetap muncul meski 0 transaksi
    for (const s of typedStaff) {
      const rate = Number(s.commission_percent ?? s.commission_rate ?? 0);
      perStaff.set(s.id, {
        staffId: s.id,
        name: s.full_name,
        nickname: s.nickname || s.full_name,
        roleLabel: s.position || s.specialty || meta.staffLabel,
        commissionRate: rate,
        txCount: 0,
        grossSales: 0,
        tips: 0,
        commissionAmount: 0,
        netStoreShare: 0,
      });
    }

    const perService = new Map<
      string,
      { serviceName: string; count: number; totalRevenue: number }
    >();

    for (const v of filteredVisits) {
      if (v.is_reward_redeemed) {
        rewardRedemptions += 1;
        continue;
      }

      const amount = Number(v.amount_paid ?? v.service_price ?? 0);
      const tip = Number(v.tip_amount ?? 0);
      grossRevenue += amount;
      totalTips += tip;
      paidTransactions += 1;

      const sName = v.service_summary || v.service_name || "Layanan Reguler";
      const existingSrv = perService.get(sName) || {
        serviceName: sName,
        count: 0,
        totalRevenue: 0,
      };
      existingSrv.count += 1;
      existingSrv.totalRevenue += amount;
      perService.set(sName, existingSrv);

      if (v.staff_id) {
        const st = staffMap.get(v.staff_id);
        const rate = Number(st?.commission_percent ?? st?.commission_rate ?? 0);
        const row = perStaff.get(v.staff_id) || {
          staffId: v.staff_id,
          name: v.staff_name || "Pegawai",
          nickname: v.staff_name || "Pegawai",
          roleLabel: meta.staffLabel,
          commissionRate: rate,
          txCount: 0,
          grossSales: 0,
          tips: 0,
          commissionAmount: 0,
          netStoreShare: 0,
        };

        const comm = Math.round((amount * row.commissionRate) / 100);
        row.txCount += 1;
        row.grossSales += amount;
        row.tips += tip;
        row.commissionAmount += comm;
        row.netStoreShare += amount - comm;
        perStaff.set(v.staff_id, row);
      }
    }

    const staffBreakdown = Array.from(perStaff.values()).sort(
      (a, b) => b.grossSales - a.grossSales
    );

    const totalStaffCommission = staffBreakdown.reduce((acc, item) => acc + item.commissionAmount, 0);
    const ownerNetIncome = grossRevenue - totalStaffCommission;

    const serviceBreakdown = Array.from(perService.values()).sort(
      (a, b) => b.totalRevenue - a.totalRevenue
    );

    return {
      grossRevenue,
      totalTips,
      paidTransactions,
      rewardRedemptions,
      totalStaffCommission,
      ownerNetIncome,
      staffBreakdown,
      serviceBreakdown,
    };
  }, [filteredVisits, staff, meta.staffLabel]);

  const handleExportCsv = () => {
    if (!activeStore) return;
    const headers = [
      "Nama Pegawai",
      "Jabatan/Spesialisasi",
      "Jumlah Transaksi",
      "Omzet Kotor (Rp)",
      "Tarif Komisi (%)",
      "Hak Komisi Pegawai (Rp)",
      "Tip Pelanggan (Rp)",
      "Pendapatan Bersih Toko (Rp)",
    ];

    const rows = report.staffBreakdown.map((r) => [
      `"${r.name}"`,
      `"${r.roleLabel}"`,
      r.txCount,
      r.grossSales,
      r.commissionRate,
      r.commissionAmount,
      r.tips,
      r.netStoreShare,
    ]);

    rows.push([
      '"TOTAL KESELURUHAN"',
      '""',
      report.paidTransactions,
      report.grossRevenue,
      '""',
      report.totalStaffCommission,
      report.totalTips,
      report.ownerNetIncome,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Laporan-Keuangan-${activeStore.id}-${startDate || "Semua"}-sd-${endDate || "HariIni"}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!activeStore) return null;

  if (!isAuthorized) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-[#B45309]">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-serif text-xl font-bold text-[#18181B]">
          Akses Terbatas Khusus Owner
        </h2>
        <p className="mt-1 max-w-md text-xs text-zinc-500">
          Halaman rekap omzet, bagi hasil komisi pegawai, dan laba bersih toko hanya dapat dibuka oleh akun Owner.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Tombol Ekspor */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              Khusus Owner • {meta.label}
            </span>
            <span className="text-xs text-zinc-400">• {activeStore.name}</span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Laporan Keuangan &amp; Komisi Tim
          </h1>
          <p className="mt-0.5 text-xs text-zinc-600">
            Rekap otomatis pendapatan kotor, bagi hasil komisi {meta.staffLabelPlural}, dan laba bersih pemilik usaha.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 text-xs font-bold text-amber-300 shadow-sm transition hover:bg-zinc-800"
        >
          <Download className="h-4 w-4" />
          Download Rekap Excel (CSV)
        </button>
      </div>

      {/* Filter Periode */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "today", label: "Hari Ini" },
                { id: "7d", label: "7 Hari Terakhir" },
                { id: "month", label: "Bulan Ini" },
                { id: "all", label: "Semua Waktu" },
                { id: "custom", label: "Pilih Tanggal" },
              ] as { id: PeriodPreset; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handlePresetChange(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  preset === tab.id
                    ? "bg-[#B45309] text-white"
                    : "bg-[#F8F7F4] text-zinc-600 hover:bg-zinc-200/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {preset !== "all" && (
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="h-4 w-4 text-zinc-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setPreset("custom");
                  setStartDate(e.target.value);
                }}
                className="rounded-lg border border-zinc-300 bg-[#F8F7F4] px-2.5 py-1.5 font-semibold text-[#18181B]"
              />
              <span className="text-zinc-400">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setPreset("custom");
                  setEndDate(e.target.value);
                }}
                className="rounded-lg border border-zinc-300 bg-[#F8F7F4] px-2.5 py-1.5 font-semibold text-[#18181B]"
              />
            </div>
          )}
        </div>
      </section>

      {/* 4 Kartu KPI Keuangan Utama */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500">
            <span>Omzet Kotor Jasa</span>
            <TrendingUp className="h-4 w-4 text-[#B45309]" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-[#18181B]">
            {formatCurrencyIdr(report.grossRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Dari {report.paidTransactions} transaksi berbayar
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#B45309]">
            <span>Total Komisi Tim</span>
            <Users className="h-4 w-4 text-[#B45309]" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-[#92400E]">
            {formatCurrencyIdr(report.totalStaffCommission)}
          </p>
          <p className="mt-1 text-[11px] text-amber-800/80">
            Hak bagi hasil seluruh {meta.staffLabelPlural}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#059669]">
            <span>Pendapatan Bersih Owner</span>
            <Wallet className="h-4 w-4 text-[#059669]" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-emerald-950">
            {formatCurrencyIdr(report.ownerNetIncome)}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800">
            Omzet kotor dikurangi komisi tim
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500">
            <span>Tip &amp; Klaim Gratis</span>
            <Award className="h-4 w-4 text-zinc-500" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-[#18181B]">
            {formatCurrencyIdr(report.totalTips)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Tip langsung staf • {report.rewardRedemptions}x redeem gratis
          </p>
        </div>
      </div>

      {/* Tabel Rekap Bagi Hasil Komisi per Pegawai */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-zinc-100 pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B]">
            Rincian Omzet &amp; Komisi per {meta.staffLabel}
          </h2>
          <p className="text-xs text-zinc-500">
            Tarif komisi (%) diambil otomatis dari profil aset pegawai di menu Pengaturan.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                <th className="py-3 pr-4">Nama {meta.staffLabel}</th>
                <th className="py-3 px-3 text-center">Transaksi</th>
                <th className="py-3 px-3 text-right">Omzet Jasa</th>
                <th className="py-3 px-3 text-center">Tarif Komisi</th>
                <th className="py-3 px-3 text-right text-[#B45309]">Hak Komisi</th>
                <th className="py-3 px-3 text-right">Tip</th>
                <th className="py-3 pl-3 text-right text-[#059669]">Bagian Toko</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {report.staffBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-zinc-400">
                    Belum ada data pegawai terdaftar.
                  </td>
                </tr>
              ) : (
                report.staffBreakdown.map((row) => (
                  <tr key={row.staffId} className="hover:bg-[#F8F7F4]/70">
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-[#18181B]">{row.name}</p>
                      <p className="text-[11px] text-zinc-500">{row.roleLabel}</p>
                    </td>
                    <td className="py-3.5 px-3 text-center font-semibold text-zinc-700">
                      {row.txCount}x
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-[#18181B]">
                      {formatCurrencyIdr(row.grossSales)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-[#B45309]">
                        {row.commissionRate}
                        <Percent className="h-2.5 w-2.5" />
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-[#B45309]">
                      {formatCurrencyIdr(row.commissionAmount)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-zinc-600">
                      {formatCurrencyIdr(row.tips)}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-bold text-[#059669]">
                      {formatCurrencyIdr(row.netStoreShare)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {report.staffBreakdown.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-zinc-200 bg-[#F8F7F4] font-bold text-[#18181B]">
                  <td className="py-3 pr-4">TOTAL</td>
                  <td className="py-3 px-3 text-center">{report.paidTransactions}x</td>
                  <td className="py-3 px-3 text-right">{formatCurrencyIdr(report.grossRevenue)}</td>
                  <td className="py-3 px-3 text-center">-</td>
                  <td className="py-3 px-3 text-right text-[#B45309]">
                    {formatCurrencyIdr(report.totalStaffCommission)}
                  </td>
                  <td className="py-3 px-3 text-right">{formatCurrencyIdr(report.totalTips)}</td>
                  <td className="py-3 pl-3 text-right text-[#059669]">
                    {formatCurrencyIdr(report.ownerNetIncome)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Ringkasan Layanan Terlaris */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
          <Receipt className="h-4 w-4 text-[#B45309]" />
          <h2 className="font-serif text-lg font-bold text-[#18181B]">
            Kontribusi Pendapatan per Layanan
          </h2>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {report.serviceBreakdown.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada transaksi pada periode ini.</p>
          ) : (
            report.serviceBreakdown.map((srv) => (
              <div
                key={srv.serviceName}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-[#F8F7F4] p-3 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-bold text-[#18181B]">{srv.serviceName}</p>
                  <p className="text-[11px] text-zinc-500">{srv.count}x dikerjakan</p>
                </div>
                <span className="shrink-0 font-bold text-[#B45309]">
                  {formatCurrencyIdr(srv.totalRevenue)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
