"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Edit3,
  KeyRound,
  Loader2,
  MapPin,
  Percent,
  Phone,
  Plus,
  Save,
  X,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { formatCurrencyIdr, getSegmentMeta } from "@/lib/format";
import { Staff } from "@/types/barberpulse";

type ExtendedStaff = Staff & {
  position?: string | null;
  join_date?: string | null;
  employment_status?: "active" | "on_leave" | "resigned" | null;
  commission_percent?: number | null;
  address?: string | null;
};

function normalizeWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function SettingsView() {
  const {
    activeStore,
    staff,
    services,
    addStaff,
    updateStaff,
    addService,
    updateStoreSettings,
  } = useBarberPulse();

  const meta = useMemo(() => getSegmentMeta(activeStore?.business_type), [activeStore?.business_type]);
  const typedStaff = staff as ExtendedStaff[];

  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffNickname, setNewStaffNickname] = useState("");
  const [newStaffPhone, setNewStaffPhone] = useState("");
  const [newStaffPosition, setNewStaffPosition] = useState("");
  const [newStaffSpecialty, setNewStaffSpecialty] = useState("");
  const [newStaffCommission, setNewStaffCommission] = useState<string>("0");
  const [newStaffJoinDate, setNewStaffJoinDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [newStaffStatus, setNewStaffStatus] = useState<"active" | "on_leave" | "resigned">("active");
  const [newStaffAddress, setNewStaffAddress] = useState("");
  const [addingStaff, setAddingStaff] = useState(false);

  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNickname, setEditNickname] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPosition, setEditPosition] = useState("");
  const [editSpecialty, setEditSpecialty] = useState("");
  const [editCommission, setEditCommission] = useState<string>("0");
  const [editJoinDate, setEditJoinDate] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "on_leave" | "resigned">("active");
  const [editAddress, setEditAddress] = useState("");
  const [savingStaffEdit, setSavingStaffEdit] = useState(false);

  // Buat akun login WA pegawai
  const [accountStaffId, setAccountStaffId] = useState<string | null>(null);
  const [accountPassword, setAccountPassword] = useState("");
  const [creatingAccount, setCreatingAccount] = useState(false);

  // Form layanan
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceCategory, setNewServiceCategory] = useState("Utama");
  const [newServicePrice, setNewServicePrice] = useState<number>(50000);
  const [newServiceStamps, setNewServiceStamps] = useState<number>(1);
  const [newServiceReminder, setNewServiceReminder] = useState<number>(25);
  const [addingService, setAddingService] = useState(false);

  // Pengaturan toko
  const [storeName, setStoreName] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [stampsTarget, setStampsTarget] = useState(5);
  const [reminderDays, setReminderDays] = useState(25);
  const [savingSettings, setSavingSettings] = useState(false);

  const [savedNotice, setSavedNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");

  useEffect(() => {
    if (activeStore) {
      setStoreName(activeStore.name);
      setStorePhone(activeStore.phone || "");
      setStoreAddress(activeStore.address || "");
      setStampsTarget(activeStore.stamps_for_reward || 5);
      setReminderDays(activeStore.default_reminder_days || meta.defaultReminderDays);
      setNewServiceReminder(activeStore.default_reminder_days || meta.defaultReminderDays);
      setNewStaffPosition(meta.staffLabel);
    }
  }, [activeStore, meta.defaultReminderDays, meta.staffLabel]);

  if (!activeStore) return null;

  const notifySaved = (msg: string) => {
    setErrorNotice("");
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(""), 4500);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    setAddingStaff(true);
    try {
      const normalizedWa = normalizeWhatsApp(newStaffPhone);
      await addStaff({
        fullName: newStaffName.trim(),
        nickname: newStaffNickname.trim() || newStaffName.trim().split(" ")[0],
        whatsappNumber: normalizedWa,
        specialty: newStaffSpecialty.trim() || newStaffPosition.trim() || meta.staffLabel,
        position: newStaffPosition.trim() || meta.staffLabel,
        commissionPercent: Number(newStaffCommission) || 0,
        joinDate: newStaffJoinDate || null,
        employmentStatus: newStaffStatus,
        address: newStaffAddress.trim() || null,
      } as Parameters<typeof addStaff>[0]);

      setNewStaffName("");
      setNewStaffNickname("");
      setNewStaffPhone("");
      setNewStaffPosition(meta.staffLabel);
      setNewStaffSpecialty("");
      setNewStaffCommission("0");
      setNewStaffJoinDate(new Date().toISOString().split("T")[0]);
      setNewStaffStatus("active");
      setNewStaffAddress("");
      notifySaved(`Aset ${meta.staffLabel} baru berhasil ditambahkan.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : `Gagal menambah ${meta.staffLabel}.`);
    } finally {
      setAddingStaff(false);
    }
  };

  const startEditingStaff = (st: ExtendedStaff) => {
    setAccountStaffId(null);
    setEditingStaffId(st.id);
    setEditName(st.full_name);
    setEditNickname(st.nickname || "");
    setEditPhone(st.whatsapp_number || "");
    setEditPosition(st.position || meta.staffLabel);
    setEditSpecialty(st.specialty || "");
    setEditCommission(String(st.commission_percent ?? st.commission_rate ?? 0));
    setEditJoinDate(st.join_date || new Date().toISOString().split("T")[0]);
    setEditStatus(st.employment_status || (st.is_active ? "active" : "resigned"));
    setEditAddress(st.address || "");
  };

  const handleSaveStaffEdit = async (id: string) => {
    setSavingStaffEdit(true);
    try {
      const normalizedWa = normalizeWhatsApp(editPhone);
      const activeFlag = editStatus === "active";

      await updateStaff(id, {
        full_name: editName.trim(),
        nickname: editNickname.trim(),
        whatsapp_number: normalizedWa,
        specialty: editSpecialty.trim(),
        is_active: activeFlag,
        commission_rate: Number(editCommission) || 0,
        position: editPosition.trim() || meta.staffLabel,
        commission_percent: Number(editCommission) || 0,
        join_date: editJoinDate || null,
        employment_status: editStatus,
        address: editAddress.trim() || null,
      } as Parameters<typeof updateStaff>[1]);

      setEditingStaffId(null);
      notifySaved(`Data aset ${meta.staffLabel} berhasil diperbarui.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : `Gagal memperbarui ${meta.staffLabel}.`);
    } finally {
      setSavingStaffEdit(false);
    }
  };

  const handleCreateStaffLogin = async (st: ExtendedStaff) => {
    const normWa = normalizeWhatsApp(st.whatsapp_number || "");
    if (!normWa) {
      setErrorNotice(`Isi Nomor WhatsApp ${st.full_name} dulu lewat tombol Edit Profil sebelum membuat akun login.`);
      return;
    }
    if (accountPassword.length < 6) {
      setErrorNotice("Password akun pegawai minimal 6 karakter.");
      return;
    }

    setCreatingAccount(true);
    setErrorNotice("");
    try {
      const response = await fetch("/api/staff-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: activeStore.id,
          fullName: st.full_name,
          whatsappNumber: normWa,
          password: accountPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorNotice(data.error || "Gagal membuat akun login pegawai.");
        return;
      }
      setAccountStaffId(null);
      setAccountPassword("");
      notifySaved(data.message || `Akun login WA ${normWa} siap digunakan.`);
    } catch {
      setErrorNotice("Gagal terhubung ke server pembuatan akun.");
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim()) return;
    setAddingService(true);
    try {
      await addService({
        name: newServiceName,
        category: newServiceCategory,
        price: Number(newServicePrice || 0),
        stampsEarned: Number(newServiceStamps || 1),
        reminderDays: Number(newServiceReminder || 25),
      });
      setNewServiceName("");
      notifySaved(`Layanan "${newServiceName}" berhasil ditambahkan.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : "Gagal menambah layanan.");
    } finally {
      setAddingService(false);
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateStoreSettings({
        name: storeName.trim(),
        phone: storePhone.trim(),
        address: storeAddress.trim(),
        stamps_for_reward: Math.max(1, Math.min(30, stampsTarget)),
        default_reminder_days: Math.max(1, Math.min(180, reminderDays)),
      });
      notifySaved("Pengaturan toko berhasil disimpan ke database.");
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : "Gagal menyimpan pengaturan toko.");
    } finally {
      setSavingSettings(false);
    }
  };

  const renderStatusBadge = (st: ExtendedStaff) => {
    const status = st.employment_status || (st.is_active ? "active" : "resigned");
    if (status === "active") {
      return (
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
          Aktif
        </span>
      );
    }
    if (status === "on_leave") {
      return (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
          Cuti
        </span>
      );
    }
    return (
      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
        Nonaktif / Resign
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
            {meta.label}
          </span>
          <span className="text-xs text-zinc-400">• Toko ID: {activeStore.id}</span>
        </div>
        <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
          Pengaturan Usaha &amp; Layanan
        </h1>
        <p className="mt-0.5 text-xs text-zinc-600">
          Kelola aset pegawai ({meta.staffLabelPlural}), akun login kasir/pegawai (via No. WA), katalog layanan, dan stempel.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-bold text-emerald-950">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
          {savedNotice}
        </div>
      )}

      {errorNotice && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs font-bold text-[#DC2626]">
          {errorNotice}
        </div>
      )}

      {/* SECTION 1: MANAJEMEN ASET SDM / PEGAWAI */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-zinc-100 pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B]">
            Manajemen Aset {meta.staffLabelPlural} ({typedStaff.length} orang)
          </h2>
          <p className="text-xs text-zinc-500">
            Isi Nomor WhatsApp pegawai agar Anda bisa langsung membuatkan akun login kasir/pegawai memakai No. WA &amp; Password.
          </p>
        </div>

        <form onSubmit={handleAddStaff} className="mt-4 space-y-3 rounded-xl border border-zinc-100 bg-[#F8F7F4]/70 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Nama Lengkap {meta.staffLabel} *
              </label>
              <input
                type="text"
                required
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                placeholder="cth: Rizky Pratama"
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Nama Panggilan (Kasir)
              </label>
              <input
                type="text"
                value={newStaffNickname}
                onChange={(e) => setNewStaffNickname(e.target.value)}
                placeholder="cth: Rizky"
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Nomor WhatsApp (Untuk Login)
              </label>
              <input
                type="tel"
                value={newStaffPhone}
                onChange={(e) => setNewStaffPhone(e.target.value)}
                placeholder="cth: 081234567890"
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Jabatan / Peran
              </label>
              <input
                type="text"
                value={newStaffPosition}
                onChange={(e) => setNewStaffPosition(e.target.value)}
                placeholder={`cth: Senior ${meta.staffLabel}`}
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Spesialisasi Keahlian
              </label>
              <input
                type="text"
                value={newStaffSpecialty}
                onChange={(e) => setNewStaffSpecialty(e.target.value)}
                placeholder="cth: Skin Fade, Coloring, Coating, Tune-Up"
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Persentase Komisi (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={newStaffCommission}
                onChange={(e) => setNewStaffCommission(e.target.value)}
                placeholder="0"
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-bold text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Tanggal Bergabung
              </label>
              <input
                type="date"
                value={newStaffJoinDate}
                onChange={(e) => setNewStaffJoinDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Status Kerja
              </label>
              <select
                value={newStaffStatus}
                onChange={(e) => setNewStaffStatus(e.target.value as "active" | "on_leave" | "resigned")}
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309]"
              >
                <option value="active">Aktif (Tampil di Kasir)</option>
                <option value="on_leave">Cuti</option>
                <option value="resigned">Nonaktif / Resign</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Alamat Domisili
              </label>
              <input
                type="text"
                value={newStaffAddress}
                onChange={(e) => setNewStaffAddress(e.target.value)}
                placeholder="Area tempat tinggal pegawai"
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309]"
              />
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={addingStaff || !newStaffName.trim()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-5 text-xs font-bold text-white transition hover:bg-[#92400E] disabled:opacity-50"
            >
              {addingStaff ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Tambah Aset {meta.staffLabel}
            </button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-200">
          {typedStaff.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">
              Belum ada data {meta.staffLabel}. Silakan tambahkan tim operasional Anda di atas.
            </p>
          ) : (
            typedStaff.map((st) => {
              const isEditing = editingStaffId === st.id;
              const isCreatingAcc = accountStaffId === st.id;
              const commVal = st.commission_percent ?? st.commission_rate ?? 0;

              return (
                <div key={st.id} className="p-4">
                  {isEditing ? (
                    <div className="space-y-3 rounded-xl bg-[#F8F7F4] p-3.5">
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Nama Lengkap</label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Nama Panggilan</label>
                          <input
                            type="text"
                            value={editNickname}
                            onChange={(e) => setEditNickname(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">No. WhatsApp</label>
                          <input
                            type="tel"
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Jabatan</label>
                          <input
                            type="text"
                            value={editPosition}
                            onChange={(e) => setEditPosition(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Spesialisasi</label>
                          <input
                            type="text"
                            value={editSpecialty}
                            onChange={(e) => setEditSpecialty(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Komisi (%)</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            value={editCommission}
                            onChange={(e) => setEditCommission(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Tanggal Bergabung</label>
                          <input
                            type="date"
                            value={editJoinDate}
                            onChange={(e) => setEditJoinDate(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Status Kerja</label>
                          <select
                            value={editStatus}
                            onChange={(e) =>
                              setEditStatus(e.target.value as "active" | "on_leave" | "resigned")
                            }
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs font-semibold"
                          >
                            <option value="active">Aktif</option>
                            <option value="on_leave">Cuti</option>
                            <option value="resigned">Nonaktif / Resign</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-zinc-500">Alamat</label>
                          <input
                            type="text"
                            value={editAddress}
                            onChange={(e) => setEditAddress(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingStaffEdit}
                          onClick={() => handleSaveStaffEdit(st.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {savingStaffEdit ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                          Simpan Perubahan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingStaffId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                        >
                          <X className="h-3.5 w-3.5" />
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-xs font-bold text-amber-300">
                            {st.nickname?.[0] || st.full_name[0]}
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs font-bold text-[#18181B]">{st.full_name}</p>
                              {st.nickname && (
                                <span className="text-[11px] text-zinc-500">({st.nickname})</span>
                              )}
                              {renderStatusBadge(st)}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-600">
                              <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                                <Briefcase className="h-3 w-3" />
                                {st.position || meta.staffLabel}
                                {st.specialty ? ` • ${st.specialty}` : ""}
                              </span>

                              <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
                                <Percent className="h-3 w-3 text-amber-600" />
                                Komisi {commVal}%
                              </span>

                              {st.join_date && (
                                <span className="inline-flex items-center gap-1 text-zinc-500">
                                  <Calendar className="h-3 w-3" />
                                  Gabung: {st.join_date}
                                </span>
                              )}

                              {st.whatsapp_number && (
                                <a
                                  href={`https://wa.me/${st.whatsapp_number}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                                >
                                  <Phone className="h-3 w-3" />
                                  +{st.whatsapp_number}
                                </a>
                              )}

                              {st.address && (
                                <span className="inline-flex items-center gap-1 text-zinc-500">
                                  <MapPin className="h-3 w-3" />
                                  {st.address}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStaffId(null);
                              setAccountStaffId(isCreatingAcc ? null : st.id);
                              setAccountPassword("");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-zinc-800"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Akun Login WA
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditingStaff(st)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#B45309] hover:bg-amber-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit Profil
                          </button>
                        </div>
                      </div>

                      {isCreatingAcc && (
                        <div className="flex flex-col gap-2.5 rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="text-xs">
                            <p className="font-bold text-[#18181B]">
                              Buat / Reset Akun Login Kasir untuk {st.full_name}
                            </p>
                            <p className="text-[11px] text-zinc-600">
                              ID Login:{" "}
                              <span className="font-mono font-bold text-[#B45309]">
                                {st.whatsapp_number ? `+${st.whatsapp_number}` : "Belum ada No. WA (Edit Profil dulu)"}
                              </span>
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={accountPassword}
                              onChange={(e) => setAccountPassword(e.target.value)}
                              placeholder="Buat password (min 6 huruf/angka)"
                              className="min-h-[38px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-[#18181B]"
                            />
                            <button
                              type="button"
                              disabled={creatingAccount || !st.whatsapp_number}
                              onClick={() => handleCreateStaffLogin(st)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {creatingAccount ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                              Simpan Akun
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
