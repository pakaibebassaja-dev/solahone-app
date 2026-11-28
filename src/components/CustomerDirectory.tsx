"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import {
  daysSince,
  formatDateId,
  formatPhoneDisplay,
  getSegmentMeta,
  normalizePhone,
  renderReminderMessage,
  toWaMeNumber,
} from "@/lib/format";
import { Customer, CustomerFilterStatus } from "@/types/barberpulse";

export function CustomerDirectory() {
  const searchParams = useSearchParams();
  const { activeStore, customers, staff } = useBarberPulse();

  const meta = useMemo(() => getSegmentMeta(activeStore?.business_type), [activeStore?.business_type]);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<CustomerFilterStatus>("all");

  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (
      filterParam === "overdue" ||
      filterParam === "overdue_21" ||
      filterParam === "stamp_full" ||
      filterParam === "all"
    ) {
      setFilterStatus(filterParam === "overdue_21" ? "overdue" : filterParam);
    }
  }, [searchParams]);

  const reminderDays = activeStore?.default_reminder_days ?? meta.defaultReminderDays;
  const stampsTarget = activeStore?.stamps_for_reward ?? 5;

  const counts = useMemo(() => {
    if (!activeStore) return { all: 0, overdue: 0, stamp_full: 0 };
    const overdue = customers.filter((c) => {
      if (c.next_reminder_date) {
        return new Date(c.next_reminder_date).getTime() < new Date().getTime();
      }
      return daysSince(c.created_at) > reminderDays;
    }).length;

    const full = customers.filter(
      (c) => (c.stamps_count ?? c.current_stamps ?? 0) >= stampsTarget
    ).length;

    return {
      all: customers.length,
      overdue,
      stamp_full: full,
    };
  }, [customers, activeStore, reminderDays, stampsTarget]);

  const filteredCustomers = useMemo(() => {
    if (!activeStore) return [];
    const q = searchQuery.trim().toLowerCase();
    const qPhone = normalizePhone(searchQuery);

    return customers
      .filter((c) => {
        const isOverdue = c.next_reminder_date
          ? new Date(c.next_reminder_date).getTime() < new Date().getTime()
          : daysSince(c.created_at) > reminderDays;

        const currentStamps = c.stamps_count ?? c.current_stamps ?? 0;
        const isFull = currentStamps >= stampsTarget;

        if (filterStatus === "overdue" && !isOverdue) return false;
        if (filterStatus === "stamp_full" && !isFull) return false;

        if (!q) return true;
        const nameMatch = (c.full_name || c.name || "").toLowerCase().includes(q);
        const phoneMatch =
          c.whatsapp_number.includes(q) ||
          (qPhone.length > 0 && normalizePhone(c.whatsapp_number).includes(qPhone));
        return nameMatch || phoneMatch;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [customers, activeStore, searchQuery, filterStatus, reminderDays, stampsTarget]);

  if (!activeStore) return null;

  const getStaffName = (staffId?: string | null) => {
    if (!staffId) return "Staff";
    return staff.find((s) => s.id === staffId)?.full_name || "Staff";
  };

  const buildWaMessage = (customer: Customer, days: number) => {
    return renderReminderMessage(activeStore, customer, days);
  };

  const buildWaLink = (customer: Customer, days: number) => {
    const text = buildWaMessage(customer, days);
    return `https://wa.me/${toWaMeNumber(customer.whatsapp_number)}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              {meta.label}
            </span>
            <span className="text-xs text-zinc-400">• Toko ID: {activeStore.id}</span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Daftar Pelanggan &amp; Pengingat Loyalitas
          </h1>
          <p className="mt-0.5 text-xs text-zinc-600">
            Kelola data pelanggan, pantau status stempel, dan kirim pengingat kunjungan ulang (jadwal default: {reminderDays} hari).
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#92400E]"
        >
          <Plus className="h-4 w-4" />
          Check-in Kasir
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Cari nama pelanggan, nomor WhatsApp, atau ${meta.assetLabel.toLowerCase()}...`}
              className="min-h-[46px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] pl-10 pr-4 text-xs font-medium text-[#18181B] outline-none transition focus:border-[#B45309] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterStatus("all")}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                filterStatus === "all"
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-zinc-200 bg-[#F8F7F4] text-zinc-700 hover:border-zinc-300"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Semua ({counts.all})
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus("overdue")}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                filterStatus === "overdue"
                  ? "border-[#DC2626] bg-[#DC2626] text-white"
                  : "border-red-200 bg-red-50 text-[#DC2626] hover:border-red-300"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Waktunya Kunjungan Ulang ({counts.overdue})
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus("stamp_full")}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                filterStatus === "stamp_full"
                  ? "border-[#059669] bg-[#059669] text-white"
                  : "border-emerald-200 bg-emerald-50 text-[#059669] hover:border-emerald-300"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Stempel Penuh ({counts.stamp_full})
            </button>
          </div>
        </div>
      </div>

      {filteredCustomers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <p className="font-serif text-lg font-bold text-[#18181B]">
            Tidak ada pelanggan yang sesuai filter
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Coba ubah kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#18181B] text-xs font-bold uppercase tracking-wider text-zinc-200">
                    <th className="px-5 py-4">Pelanggan</th>
                    <th className="px-4 py-4">Terdaftar</th>
                    <th className="px-4 py-4">Kartu Stempel</th>
                    <th className="px-4 py-4">Catatan {meta.assetLabel}</th>
                    <th className="px-5 py-4 text-right">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredCustomers.map((customer) => {
                    const days = daysSince(customer.created_at);
                    const currentStamps = customer.stamps_count ?? customer.current_stamps ?? 0;
                    const isFull = currentStamps >= stampsTarget;
                    const pct = Math.min(100, Math.round((currentStamps / Math.max(1, stampsTarget)) * 100));

                    const isOverdue = customer.next_reminder_date
                      ? new Date(customer.next_reminder_date).getTime() < new Date().getTime()
                      : days > reminderDays;

                    return (
                      <tr key={customer.id} className="transition hover:bg-[#F8F7F4]/80">
                        <td className="px-5 py-4 align-top">
                          <p className="font-bold text-[#18181B]">{customer.full_name || customer.name}</p>
                          <p className="mt-0.5 text-xs font-medium text-zinc-500">
                            {formatPhoneDisplay(customer.whatsapp_number)}
                          </p>
                          {customer.address && (
                            <p className="mt-0.5 text-[11px] text-zinc-400 truncate max-w-xs">
                              {customer.address}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-zinc-400">
                            Total {customer.total_visits}x kunjungan
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="text-xs font-semibold text-[#18181B]">
                            {formatDateId(customer.created_at)}
                          </p>
                          <span
                            className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isOverdue ? "bg-red-100 text-[#DC2626]" : "bg-emerald-100 text-[#059669]"
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            {isOverdue ? "Perlu Pengingat" : "Jadwal Aman"}
                          </span>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-[#18181B]">
                              {currentStamps}/{stampsTarget}
                            </span>
                            {isFull && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-2 py-0.5 text-[10px] font-bold text-white">
                                <Sparkles className="h-3 w-3" />
                                Reward Siap
                              </span>
                            )}
                          </div>
                          <div className="mt-2 h-2 w-28 overflow-hidden rounded-full bg-zinc-200">
                            <div
                              className={`h-full rounded-full ${isFull ? "bg-[#059669]" : "bg-[#B45309]"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>

                        <td className="max-w-xs px-4 py-4 align-top">
                          <p className="line-clamp-2 text-xs leading-relaxed text-zinc-700">
                            &ldquo;{customer.asset_note || customer.last_style_notes || `Belum ada catatan ${meta.assetLabel.toLowerCase()}`}&rdquo;
                          </p>
                        </td>

                        <td className="px-5 py-4 text-right align-top">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <a
                              href={buildWaLink(customer, days)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                                isOverdue
                                  ? "bg-[#DC2626] text-white hover:bg-red-700"
                                  : "bg-[#059669] text-white hover:bg-emerald-700"
                              }`}
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Kirim Pengingat WA
                              <ExternalLink className="h-3 w-3 opacity-80" />
                            </a>

                            <Link
                              href={`/?wa=${encodeURIComponent(customer.whatsapp_number)}`}
                              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-[#18181B] transition hover:border-[#B45309] hover:text-[#B45309]"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Check-in
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {filteredCustomers.map((customer) => {
              const days = daysSince(customer.created_at);
              const currentStamps = customer.stamps_count ?? customer.current_stamps ?? 0;
              const isFull = currentStamps >= stampsTarget;
              const isOverdue = customer.next_reminder_date
                ? new Date(customer.next_reminder_date).getTime() < new Date().getTime()
                : days > reminderDays;

              return (
                <div key={customer.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[#18181B]">{customer.full_name || customer.name}</h3>
                      <p className="text-xs text-zinc-500">{formatPhoneDisplay(customer.whatsapp_number)}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        isOverdue ? "bg-red-100 text-[#DC2626]" : "bg-emerald-100 text-[#059669]"
                      }`}
                    >
                      {isOverdue ? "Perlu Pengingat" : "Jadwal Aman"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F8F7F4] px-3 py-2 text-xs">
                    <span className="font-semibold text-zinc-600">Stempel Loyalitas</span>
                    <span className="flex items-center gap-1.5 font-extrabold text-[#18181B]">
                      {currentStamps}/{stampsTarget}
                      {isFull && <CheckCircle2 className="h-4 w-4 text-[#059669]" />}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs text-zinc-600">
                    <strong className="text-[#18181B]">{meta.assetLabel}:</strong>{" "}
                    {customer.asset_note || customer.last_style_notes || "Belum ada catatan"}
                  </p>

                  <div className="mt-4 flex gap-2">
                    <a
                      href={buildWaLink(customer, days)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white ${
                        isOverdue ? "bg-[#DC2626]" : "bg-[#059669]"
                      }`}
                    >
                      <MessageCircle className="h-4 w-4" />
                      Kirim Pengingat WA
                    </a>
                    <Link
                      href={`/?wa=${encodeURIComponent(customer.whatsapp_number)}`}
                      className="flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-300 px-3.5 text-xs font-bold text-[#18181B]"
                    >
                      Check-in
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
