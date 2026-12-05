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
      `"${r.name}"`, `"${r.roleLabel}"`,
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
      `Laporan-Keuangan-${activeStore.id}-${startDate || "Semua"
