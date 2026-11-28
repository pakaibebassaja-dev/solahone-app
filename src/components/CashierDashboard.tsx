"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  History,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  Send,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  UserPlus,
  Users,
} from "lucide-react";
import { StampCard } from "@/components/StampCard";
import { SocialMediaStudio } from "@/components/SocialMediaStudio";
import { useBarberPulse } from "@/context/BarberPulseContext";
import {
  buildWaVisitReceipt,
  daysSince,
  formatCurrencyIdr,
  formatDateId,
  formatPhoneDisplay,
  getInitials,
  getSegmentMeta,
  isSameLocalDay,
  normalizePhone,
  toWaMeNumber,
} from "@/lib/format";
import { Service } from "@/types/barberpulse";

export function CashierDashboard() {
  const searchParams = useSearchParams();
  const {
    activeStore,
    activeStaff,
    services,
    customers,
    visits,
    findCustomerByPhone,
    getCustomerVisits,
    recordVisit,
    claimReward,
  } = useBarberPulse();

  const meta = useMemo(() => getSegmentMeta(activeStore?.business_type), [activeStore?.business_type]);

  const [phoneInput, setPhoneInput] = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerAddress, setNewCustomerAddress] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [assetNote, setAssetNote] = useState("");
  const [savingVisit, setSavingVisit] = useState(false);
  const [claimingReward, setClaimingReward] = useState(false);

  // Social Media Studio
  const [socialStudioOpen, setSocialStudioOpen] = useState(false);

  // Success state with WhatsApp receipt trigger
  const [lastSavedVisit, setLastSavedVisit] = useState<{
    customerName: string;
    customerPhone: string;
    waUrl: string;
    isReward: boolean;
    currentStamps: number;
    stampsTarget: number;
  } | null>(null);

  const [toastError, setToastError] = useState<string | null>(null);

  // Fallback services if database has not yet populated services
  const availableServices: Service[] = useMemo(() => {
    if (services && services.length > 0) return services.filter((s) => s.is_active);
    return [
      {
        id: "srv-reg-1",
        store_id: activeStore?.id || "",
        category: "Utama",
        name: "Layanan Standar",
        price: 50000,
        stamps_earned: 1,
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ];
  }, [services, activeStore?.id]);

  useEffect(() => {
    const waParam = searchParams.get("wa");
    if (waParam) {
      setPhoneInput(waParam);
    }
  }, [searchParams]);

  // Set default selected staff
  useEffect(() => {
    if (activeStaff.length > 0) {
      const stillExists = activeStaff.some((s) => s.id === selectedStaffId);
      if (!stillExists) {
        setSelectedStaffId(activeStaff[0].id);
      }
    } else {
      setSelectedStaffId("");
    }
  }, [activeStaff, selectedStaffId]);

  // Set default service
  useEffect(() => {
    if (availableServices.length > 0 && selectedServiceIds.length === 0) {
      setSelectedServiceIds([availableServices[0].id]);
    }
  }, [availableServices, selectedServiceIds.length]);

  // Reset inputs on store change
  useEffect(() => {
    setPhoneInput("");
    setNewCustomerName("");
    setNewCustomerAddress("");
    setAssetNote("");
    setTipAmount(0);
    setLastSavedVisit(null);
    setToastError(null);
  }, [activeStore?.id]);

  const normalizedPhone = useMemo(() => normalizePhone(phoneInput), [phoneInput]);
  const matchedCustomer = useMemo(
    () => (normalizedPhone.length >= 8 ? findCustomerByPhone(normalizedPhone) : undefined),
    [normalizedPhone, findCustomerByPhone]
  );

  useEffect(() => {
    if (matchedCustomer?.last_staff_id) {
      const favActive = activeStaff.some((s) => s.id === matchedCustomer.last_staff_id);
      if (favActive) {
        setSelectedStaffId(matchedCustomer.last_staff_id);
      }
    }
    if (matchedCustomer?.asset_note) {
      setAssetNote(matchedCustomer.asset_note);
    }
  }, [matchedCustomer?.id, matchedCustomer?.last_staff_id, matchedCustomer?.asset_note, activeStaff]);

  const customerVisits = useMemo(() => {
    if (!matchedCustomer) return [];
    return getCustomerVisits(matchedCustomer.id).slice(0, 4);
  }, [matchedCustomer, getCustomerVisits]);

  const isNewCustomerMode = normalizedPhone.length >= 9 && !matchedCustomer;

  const stampsTarget = activeStore?.stamps_for_reward ?? 5;

  const todayStats = useMemo(() => {
    const todayAll = visits.filter((v) => isSameLocalDay(v.created_at));
    const todayNormal = todayAll.filter((v) => !v.is_reward_redeemed);
    const todayRewards = todayAll.filter((v) => v.is_reward_redeemed);
    const newCustomersToday = customers.filter((c) => isSameLocalDay(c.created_at)).length;
    const reminderThreshold = activeStore?.default_reminder_days ?? meta.defaultReminderDays;

    const overdueCount = customers.filter((c) => {
      if (c.next_reminder_date) {
        return new Date(c.next_reminder_date).getTime() < new Date().getTime();
      }
      return daysSince(c.created_at) > reminderThreshold;
    }).length;

    const fullStampCount = customers.filter(
      (c) => (c.stamps_count ?? c.current_stamps ?? 0) >= stampsTarget
    ).length;

    return {
      todayAll,
      visitCount: todayNormal.length,
      rewardCount: todayRewards.length,
      newCustomersToday,
      overdueCount,
      fullStampCount,
      reminderThreshold,
    };
  }, [visits, customers, activeStore, meta.defaultReminderDays, stampsTarget]);

  const selectedServices = useMemo(
    () => availableServices.filter((s) => selectedServiceIds.includes(s.id)),
    [availableServices, selectedServiceIds]
  );

  const totalServicesPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + Number(s.price), 0),
    [selectedServices]
  );

  const totalStampsToEarn = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.stamps_earned || 1), 0),
    [selectedServices]
  );

  const finalGrandTotal = totalServicesPrice + Number(tipAmount || 0);

  if (!activeStore) return null;

  const currentCustomerStamps = matchedCustomer
    ? matchedCustomer.stamps_count ?? matchedCustomer.current_stamps ?? 0
    : 0;

  const isTargetReached = matchedCustomer !== undefined && currentCustomerStamps >= stampsTarget;

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) => {
      if (prev.includes(serviceId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== serviceId);
      }
      return [...prev, serviceId];
    });
  };

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setToastError(null);

    if (normalizedPhone.length < 9) {
      setToastError("Masukkan nomor WhatsApp pelanggan minimal 9 digit.");
      return;
    }
    if (isNewCustomerMode && !newCustomerName.trim()) {
      setToastError("Masukkan nama pelanggan baru terlebih dahulu.");
      return;
    }
    if (!selectedStaffId) {
      setToastError(`Pilih ${meta.staffLabel} yang bertugas melayani.`);
      return;
    }
    if (selectedServices.length === 0) {
      setToastError("Pilih minimal 1 layanan transaksi.");
      return;
    }

    setSavingVisit(true);
    try {
      const staffMember = activeStaff.find((s) => s.id === selectedStaffId);
      const serviceSummaryText = selectedServices.map((s) => s.name).join(" + ");

      const result = await recordVisit({
        whatsappNumber: normalizedPhone,
        customerName: newCustomerName,
        address: newCustomerAddress,
        staffId: selectedStaffId,
        serviceSummary: serviceSummaryText,
        amountPaid: totalServicesPrice,
        tipAmount: Number(tipAmount || 0),
        stampsEarned: totalStampsToEarn,
        assetNote: assetNote,
      });

      // Siapkan struk WA otomatis
      const receiptMessage = buildWaVisitReceipt(
        activeStore,
        result.customer,
        serviceSummaryText,
        totalServicesPrice,
        Number(tipAmount || 0),
        result.customer.stamps_count ?? result.customer.current_stamps ?? 1,
        staffMember?.full_name || staffMember?.nickname
      );

      const waReceiptUrl = `https://wa.me/${toWaMeNumber(
        result.customer.whatsapp_number
      )}?text=${encodeURIComponent(receiptMessage)}`;

      setLastSavedVisit({
        customerName: result.customer.full_name,
        customerPhone: result.customer.whatsapp_number,
        waUrl: waReceiptUrl,
        isReward: result.reachedTarget,
        currentStamps: result.customer.stamps_count ?? result.customer.current_stamps ?? 1,
        stampsTarget,
      });

      setNewCustomerName("");
      setNewCustomerAddress("");
      setTipAmount(0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan transaksi kunjungan.";
      setToastError(msg);
    } finally {
      setSavingVisit(false);
    }
  };

  const handleClaimReward = async () => {
    if (!matchedCustomer) return;
    setClaimingReward(true);
    setToastError(null);
    try {
      const updated = await claimReward(matchedCustomer.id);
      setLastSavedVisit({
        customerName: updated.full_name,
        customerPhone: updated.whatsapp_number,
        waUrl: `https://wa.me/${toWaMeNumber(updated.whatsapp_number)}?text=${encodeURIComponent(
          `🎉 Selamat Kak ${updated.full_name}! Hadiah 1x Layanan Gratis di ${activeStore.name} telah berhasil diklaim. Kartu stempel direset ke 0/${stampsTarget}. Terima kasih!`
        )}`,
        isReward: true,
        currentStamps: 0,
        stampsTarget,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal mengklaim hadiah reward.";
      setToastError(msg);
    } finally {
      setClaimingReward(false);
    }
  };

  const quickSampleCustomers = customers.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              {meta.label}
            </span>
            <span className="text-xs text-zinc-400">• ID: {activeStore.id}</span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Kasir &amp; Check-in Pelanggan
          </h1>
          <p className="mt-0.5 text-xs text-zinc-600">
            Ketik nomor WhatsApp untuk cek kartu stempel, catatan {meta.assetLabel.toLowerCase()},
            atau catat transaksi baru.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/pelanggan"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-bold text-zinc-800 shadow-sm transition hover:border-[#B45309] hover:text-[#B45309]"
          >
            <Users className="h-4 w-4 text-[#B45309]" />
            Daftar Pelanggan ({customers.length})
          </Link>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold text-zinc-500">Kunjungan Hari Ini</p>
          <p className="mt-1 text-2xl font-extrabold text-[#18181B]">{todayStats.visitCount}</p>
          <p className="mt-0.5 text-[11px] font-medium text-[#059669]">
            +{todayStats.visitCount} transaksi tersimpan
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold text-zinc-500">Pelanggan Toko</p>
          <p className="mt-1 text-2xl font-extrabold text-[#18181B]">{customers.length}</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Terdaftar di {activeStore.name}</p>
        </div>

        <Link
          href="/pelanggan?filter=stamp_full"
          className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-card transition hover:border-emerald-400"
        >
          <p className="text-xs font-semibold text-emerald-800">Stempel Penuh</p>
          <p className="mt-1 text-2xl font-extrabold text-[#059669]">{todayStats.fullStampCount}</p>
          <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
            Siap klaim gratis ({stampsTarget} stempel) →
          </p>
        </Link>

        <Link
          href="/pelanggan?filter=overdue"
          className="rounded-2xl border border-red-200 bg-red-50/70 p-4 shadow-card transition hover:border-red-400"
        >
          <p className="text-xs font-semibold text-red-800">
            Waktunya Kunjungan Ulang
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#DC2626]">{todayStats.overdueCount}</p>
          <p className="mt-0.5 text-[11px] font-semibold text-red-700">Jadwal pengingat WA →</p>
        </Link>
      </div>

      {/* Success Banner With Direct WA Send Action */}
      {lastSavedVisit && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#059669]" />
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Transaksi {lastSavedVisit.customerName} Tersimpan! (Stempel:{" "}
                {lastSavedVisit.currentStamps}/{lastSavedVisit.stampsTarget})
              </p>
              <p className="text-xs text-emerald-900">
                Kirimkan ringkasan transaksi &amp; kartu loyalitas langsung ke nomor WhatsApp pelanggan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={lastSavedVisit.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Send className="h-4 w-4" />
              Kirim Ringkasan ke WA Pelanggan
            </a>
            <button
              type="button"
              onClick={() => setLastSavedVisit(null)}
              className="rounded-lg px-2.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {toastError && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs font-semibold text-red-950">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#DC2626]" />
            <span>{toastError}</span>
          </div>
          <button type="button" onClick={() => setToastError(null)} className="underline">
            Tutup
          </button>
        </div>
      )}

      {/* Main 2-Column Cashier Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Quick Check-in & Digital Stamp Card */}
        <section className="space-y-5 lg:col-span-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="quick-wa-input"
                className="text-xs font-bold uppercase tracking-wider text-zinc-500"
              >
                Quick Check-in Nomor WhatsApp
              </label>
              {phoneInput && (
                <button
                  type="button"
                  onClick={() => {
                    setPhoneInput("");
                    setNewCustomerName("");
                    setNewCustomerAddress("");
                    setAssetNote("");
                  }}
                  className="text-xs font-semibold text-[#B45309] hover:underline"
                >
                  Reset Input
                </button>
              )}
            </div>

            <div className="relative mt-2">
              <Phone className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#B45309]" />
              <input
                id="quick-wa-input"
                type="tel"
                inputMode="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Ketik No. WhatsApp (cth: 081234567890)"
                className="min-h-[56px] w-full rounded-xl border-2 border-zinc-300 bg-[#F8F7F4] pl-12 pr-4 text-lg font-bold tracking-wide text-[#18181B] outline-none transition placeholder:text-sm placeholder:font-normal placeholder:text-zinc-400 focus:border-[#B45309] focus:bg-white"
              />
            </div>

            {quickSampleCustomers.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-zinc-500">
                  Pintasan pelanggan {activeStore.name}:
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {quickSampleCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPhoneInput(c.whatsapp_number)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        normalizedPhone === normalizePhone(c.whatsapp_number)
                          ? "border-[#B45309] bg-amber-50 text-[#B45309]"
                          : "border-zinc-200 bg-[#F8F7F4] text-zinc-700 hover:border-zinc-300"
                      }`}
                    >
                      {c.full_name?.split(" ")[0]} ({c.stamps_count ?? c.current_stamps ?? 0}/{stampsTarget})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {normalizedPhone.length < 9 && (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-serif text-lg font-bold text-[#18181B]">
                Menunggu Nomor WhatsApp Pelanggan
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-zinc-500">
                Ketik nomor WhatsApp pelanggan (minimal 9 digit) untuk memuat profil, kartu stempel,
                dan riwayat {meta.assetLabel.toLowerCase()}.
              </p>
            </div>
          )}

          {matchedCustomer && (
            <div className="space-y-4">
              {isTargetReached && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#059669] bg-emerald-50 p-4 shadow-sm sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
                      <Gift className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                        <Sparkles className="h-3 w-3" />
                        Berhak Hadiah Loyalitas!
                      </span>
                      <p className="mt-1 text-xs font-medium text-emerald-950">
                        Stempel telah mencapai {currentCustomerStamps}/{stampsTarget}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={claimingReward}
                    onClick={handleClaimReward}
                    className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {claimingReward && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Klaim Reward (Reset Stempel)
                  </button>
                </div>
              )}

              <StampCard
                customerName={matchedCustomer.full_name}
                shopName={activeStore.name}
                stamps={currentCustomerStamps}
                stampTarget={stampsTarget}
                rewardsClaimed={Math.floor((matchedCustomer.total_visits || 0) / stampsTarget)}
              />

              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                  <div className="text-xs text-zinc-600">
                    <span className="font-bold text-[#18181B]">
                      {formatPhoneDisplay(matchedCustomer.whatsapp_number)}
                    </span>{" "}
                    • Total {matchedCustomer.total_visits}x kunjungan
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-[#059669]">
                    <Clock className="h-3.5 w-3.5" />
                    Terdaftar di SolahOne
                  </span>
                </div>

                {/* Dynamic Asset / Style Note Card */}
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                      📋 Catatan {meta.assetLabel}
                    </span>
                    {matchedCustomer.asset_note && (
                      <button
                        type="button"
                        onClick={() => setAssetNote(matchedCustomer.asset_note || "")}
                        className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#B45309] ring-1 ring-amber-300 transition hover:bg-amber-100"
                      >
                        Salin ke Form
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold leading-relaxed text-[#18181B]">
                    &ldquo;{matchedCustomer.asset_note || `Belum ada catatan ${meta.assetLabel.toLowerCase()}`}&rdquo;
                  </p>
                </div>

                {customerVisits.length > 0 && (
                  <div className="mt-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">
                      <History className="h-3.5 w-3.5" />
                      Riwayat Transaksi Terbaru
                    </p>
                    <ul className="mt-2 divide-y divide-zinc-100">
                      {customerVisits.map((v) => (
                        <li key={v.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                          <div>
                            <p className="font-bold text-[#18181B]">{v.service_summary}</p>
                            <p className="text-zinc-500">
                              {meta.staffLabel}: {v.staff_name || "Staff"} • {formatDateId(v.created_at)}
                              {Number(v.tip_amount || 0) > 0 && (
                                <span className="ml-1 text-amber-600">
                                  (Tips: {formatCurrencyIdr(v.tip_amount)})
                                </span>
                              )}
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-zinc-700">
                            {v.is_reward_redeemed ? "REWARD GRATIS" : formatCurrencyIdr(Number(v.amount_paid || 0))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {isNewCustomerMode && (
            <div className="rounded-2xl border-2 border-amber-400 bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#B45309]">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                    Pelanggan Baru di {activeStore.name}
                  </span>
                  <h3 className="mt-1 font-serif text-lg font-bold text-[#18181B]">
                    Nomor {formatPhoneDisplay(normalizedPhone)} Belum Terdaftar
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Lengkapi nama pelanggan untuk langsung membuat kartu loyalitas digital ({stampsTarget} stempel).
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-cust-name" className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                    Nama Pelanggan *
                  </label>
                  <input
                    id="new-cust-name"
                    type="text"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    placeholder="cth: Bagas Pratama"
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-sm font-semibold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="new-cust-addr" className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                    Alamat / Domisili (Opsional)
                  </label>
                  <input
                    id="new-cust-addr"
                    type="text"
                    value={newCustomerAddress}
                    onChange={(e) => setNewCustomerAddress(e.target.value)}
                    placeholder="cth: Kemang Barat No. 8"
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Form Catat Transaksi Kunjungan */}
        <section className="lg:col-span-6">
          <form onSubmit={handleSaveVisit} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
            <div className="border-b border-zinc-100 pb-4">
              <h2 className="font-serif text-xl font-bold text-[#18181B]">Form Transaksi &amp; Layanan</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Pilih {meta.staffLabel.toLowerCase()}, centang layanan yang diambil, dan catat {meta.assetLabel.toLowerCase()}.
              </p>
            </div>

            {/* 1. Pilih Staff / Eksekutor */}
            <div className="mt-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                1. Pilih {meta.staffLabel} Pelaksana Layanan
              </label>
              {activeStaff.length === 0 ? (
                <div className="mt-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Belum ada {meta.staffLabel.toLowerCase()} aktif. Tambahkan di menu Pengaturan Toko.
                </div>
              ) : (
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {activeStaff.map((st) => {
                    const selected = st.id === selectedStaffId;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedStaffId(st.id)}
                        className={`flex min-h-[64px] items-center gap-3 rounded-xl border-2 p-3 text-left transition ${
                          selected
                            ? "border-[#B45309] bg-amber-50/80 shadow-sm"
                            : "border-zinc-200 bg-[#F8F7F4] hover:border-zinc-300"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            selected ? "bg-[#B45309] text-white" : "bg-[#18181B] text-amber-300"
                          }`}
                        >
                          {getInitials(st.full_name || st.nickname)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#18181B]">{st.nickname || st.full_name}</p>
                          <p className="truncate text-[11px] text-zinc-500">{st.specialty || meta.staffLabel}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Pilih Layanan (Kartu Checkbox Multi-Pilih) */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                  2. Pilih Layanan ({meta.serviceLabel})
                </label>
                <span className="text-[11px] font-semibold text-[#B45309]">
                  {selectedServices.length} dipilih • +{totalStampsToEarn} stempel
                </span>
              </div>

              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {availableServices.map((srv) => {
                  const selected = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className={`flex min-h-[72px] items-start justify-between gap-2 rounded-xl border-2 p-3.5 text-left transition ${
                        selected
                          ? "border-[#18181B] bg-[#18181B] text-white shadow-sm"
                          : "border-zinc-200 bg-[#F8F7F4] text-[#18181B] hover:border-zinc-300"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${selected ? "text-amber-400" : "text-zinc-500"}`}>
                          {srv.category}
                        </span>
                        <p className="truncate text-sm font-bold">{srv.name}</p>
                        <p className={`mt-0.5 text-xs font-semibold ${selected ? "text-amber-300" : "text-[#B45309]"}`}>
                          {formatCurrencyIdr(Number(srv.price))} • +{srv.stamps_earned || 1} stempel
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected ? "border-[#059669] bg-[#059669] text-white" : "border-zinc-300 bg-white"
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Catatan Aset / Preferensi */}
            <div className="mt-5">
              <label htmlFor="asset-note" className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                3. Catatan {meta.assetLabel}
              </label>
              <textarea
                id="asset-note"
                rows={2}
                value={assetNote}
                onChange={(e) => setAssetNote(e.target.value)}
                placeholder={meta.assetPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] p-3 text-sm font-medium text-[#18181B] outline-none transition placeholder:text-zinc-400 focus:border-[#B45309] focus:bg-white"
              />
            </div>

            {/* 4. Total Bayar & Uang Tips Pegawai */}
            <div className="mt-5 rounded-xl border border-zinc-200 bg-[#F8F7F4] p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-zinc-600">Total Layanan:</span>
                <span className="text-base font-extrabold text-[#18181B]">
                  {formatCurrencyIdr(totalServicesPrice)}
                </span>
              </div>

              {/* Input Uang Tips Opsional */}
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-zinc-200/80 pt-3">
                <label htmlFor="tip-input" className="text-xs font-bold text-zinc-700">
                  Uang Tips Pegawai (Opsional):
                </label>
                <div className="relative w-36">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                    Rp
                  </span>
                  <input
                    id="tip-input"
                    type="number"
                    min={0}
                    step={5000}
                    value={tipAmount || ""}
                    onChange={(e) => setTipAmount(Math.max(0, Number(e.target.value)))}
                    placeholder="0"
                    className="w-full rounded-lg border border-zinc-300 bg-white py-1.5 pl-8 pr-3 text-right text-sm font-bold text-[#18181B] outline-none focus:border-[#B45309]"
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-zinc-200/80 pt-2 text-sm">
                <span className="font-bold text-[#18181B]">Total Akhir:</span>
                <span className="text-lg font-extrabold text-[#B45309]">
                  {formatCurrencyIdr(finalGrandTotal)}
                </span>
              </div>

              {matchedCustomer && (
                <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                  <span>Proyeksi stempel setelah transaksi:</span>
                  <span className="font-bold text-[#059669]">
                    {currentCustomerStamps + totalStampsToEarn}/{stampsTarget} stempel
                  </span>
                </div>
              )}
            </div>

            {/* 5. Sakelar Social Media Studio */}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setSocialStudioOpen((prev) => !prev)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                  socialStudioOpen
                    ? "border-amber-500/50 bg-gradient-to-r from-zinc-900 to-zinc-800 text-amber-400"
                    : "border-zinc-200 bg-[#F8F7F4] text-zinc-600 hover:border-zinc-300 hover:text-[#B45309]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Sparkles className={`h-4 w-4 ${socialStudioOpen ? "text-amber-400" : "text-zinc-400"}`} />
                  📸 Buat Konten Media Sosial
                </span>
                {socialStudioOpen ? (
                  <ToggleRight className="h-6 w-6 text-amber-400" />
                ) : (
                  <ToggleLeft className="h-6 w-6 text-zinc-400" />
                )}
              </button>

              {socialStudioOpen && activeStore && (
                <SocialMediaStudio
                  store={activeStore}
                  meta={meta}
                  selectedServices={selectedServices}
                  serviceNote={assetNote}
                  staffMember={activeStaff.find((s) => s.id === selectedStaffId)}
                  onClose={() => setSocialStudioOpen(false)}
                />
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={
                savingVisit ||
                normalizedPhone.length < 9 ||
                (isNewCustomerMode && !newCustomerName.trim()) ||
                !selectedStaffId
              }
              className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-[#92400E] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
            >
              {savingVisit ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Menyimpan Transaksi...
                </>
              ) : (
                <>
                  <Plus className="h-5 w-5 stroke-[2.75]" />
                  Simpan Transaksi (+{totalStampsToEarn} Stempel)
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
