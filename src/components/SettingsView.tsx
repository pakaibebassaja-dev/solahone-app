"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Phone,
  Plus,
  Save,
  Tag,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { formatCurrencyIdr, formatPhoneDisplay, getSegmentMeta } from "@/lib/format";
import { Staff } from "@/types/barberpulse";

export function SettingsView() {
  const {
    activeStore,
    staff,
    services,
    addStaff,
    updateStaff,
    addService,
    updateService,
    updateStoreSettings,
  } = useBarberPulse();

  const meta = useMemo(() => getSegmentMeta(activeStore?.business_type), [activeStore?.business_type]);

  // Form tambah staff
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffNickname, setNewStaffNickname] = useState("");
  const [newStaffPhone, setNewStaffPhone] = useState("");
  const [newStaffSpecialty, setNewStaffSpecialty] = useState("");
  const [addingStaff, setAddingStaff] = useState(false);

  // Form edit staff
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNickname, setEditNickname] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editSpecialty, setEditSpecialty] = useState("");
  const [editActive, setEditActive] = useState(true);

  // Form tambah layanan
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
    }
  }, [activeStore, meta.defaultReminderDays]);

  if (!activeStore) return null;

  const notifySaved = (msg: string) => {
    setErrorNotice("");
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(""), 3500);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    setAddingStaff(true);
    try {
      await addStaff({
        fullName: newStaffName,
        nickname: newStaffNickname,
        whatsappNumber: newStaffPhone,
        specialty: newStaffSpecialty || meta.staffLabel,
      });
      setNewStaffName("");
      setNewStaffNickname("");
      setNewStaffPhone("");
      setNewStaffSpecialty("");
      notifySaved(`${meta.staffLabel} baru berhasil ditambahkan.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : `Gagal menambah ${meta.staffLabel}.`);
    } finally {
      setAddingStaff(false);
    }
  };

  const startEditingStaff = (st: Staff) => {
    setEditingStaffId(st.id);
    setEditName(st.full_name);
    setEditNickname(st.nickname || "");
    setEditPhone(st.whatsapp_number || "");
    setEditSpecialty(st.specialty || "");
    setEditActive(st.is_active);
  };

  const handleSaveStaffEdit = async (id: string) => {
    try {
      await updateStaff(id, {
        full_name: editName,
        nickname: editNickname,
        whatsapp_number: editPhone,
        specialty: editSpecialty,
        is_active: editActive,
      });
      setEditingStaffId(null);
      notifySaved(`Data ${meta.staffLabel} berhasil diperbarui.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : `Gagal memperbarui ${meta.staffLabel}.`);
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

  return (
    <div className="space-y-6">
      {/* Header */}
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
          Kelola aset pegawai ({meta.staffLabelPlural}), katalog layanan &amp; tarif, serta target loyalitas stempel.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-bold text-emerald-950">
          <CheckCircle2 className="h-4 w-4 text-[#059669]" />
          {savedNotice}
        </div>
      )}

      {errorNotice && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs font-bold text-[#DC2626]">
          {errorNotice}
        </div>
      )}

      {/* SECTION 1: MANAJEMEN STAFF / PEGAWAI */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-zinc-100 pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B]">
            {meta.staffLabelPlural} ({staff.length} orang)
          </h2>
          <p className="text-xs text-zinc-500">
            Daftar eksekutor layanan di {activeStore.name}. Pegawai aktif dapat dipilih pada form transaksi kasir.
          </p>
        </div>

        {/* Form Tambah Staff */}
        <form onSubmit={handleAddStaff} className="mt-4 grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            placeholder={`Nama Lengkap ${meta.staffLabel}`}
            className="min-h-[44px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
          />
          <input
            type="text"
            value={newStaffNickname}
            onChange={(e) => setNewStaffNickname(e.target.value)}
            placeholder="Nama Panggilan"
            className="min-h-[44px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
          />
          <input
            type="text"
            value={newStaffSpecialty}
            onChange={(e) => setNewStaffSpecialty(e.target.value)}
            placeholder={`Keahlian / Spesialisasi`}
            className="min-h-[44px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
          />
          <button
            type="submit"
            disabled={addingStaff || !newStaffName.trim()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-4 text-xs font-bold text-white transition hover:bg-[#92400E] disabled:opacity-50"
          >
            {addingStaff ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Tambah {meta.staffLabel}
          </button>
        </form>

        {/* List Staff */}
        <div className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-200">
          {staff.map((st) => {
            const isEditing = editingStaffId === st.id;
            return (
              <div key={st.id} className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center">
                {isEditing ? (
                  <div className="grid flex-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="rounded-lg border border-zinc-300 p-2 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={editSpecialty}
                      onChange={(e) => setEditSpecialty(e.target.value)}
                      className="rounded-lg border border-zinc-300 p-2 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={editActive}
                          onChange={(e) => setEditActive(e.target.checked)}
                        />
                        Aktif
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSaveStaffEdit(st.id)}
                        className="rounded bg-[#059669] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#18181B] text-xs font-bold text-amber-300">
                        {st.nickname?.[0] || st.full_name[0]}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-[#18181B]">{st.full_name}</p>
                          {st.nickname && (
                            <span className="text-[11px] text-zinc-500">({st.nickname})</span>
                          )}
                          {!st.is_active && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                              Nonaktif
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500">{st.specialty || meta.staffLabel}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditingStaff(st)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Data
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: KATALOG LAYANAN & HARGA */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-zinc-100 pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B]">
            {meta.serviceLabel} ({services.length} item)
          </h2>
          <p className="text-xs text-zinc-500">
            Katalog layanan yang dapat dipilih saat transaksi kasir. Setiap layanan memiliki poin stempel dan jadwal pengingat.
          </p>
        </div>

        {/* Form Tambah Layanan */}
        <form onSubmit={handleAddService} className="mt-4 grid gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            value={newServiceName}
            onChange={(e) => setNewServiceName(e.target.value)}
            placeholder="Nama Layanan Baru"
            className="min-h-[44px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
          />
          <input
            type="text"
            value={newServiceCategory}
            onChange={(e) => setNewServiceCategory(e.target.value)}
            placeholder="Kategori Layanan"
            className="min-h-[44px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
          />
          <input
            type="number"
            min={0}
            step={5000}
            value={newServicePrice}
            onChange={(e) => setNewServicePrice(Number(e.target.value))}
            placeholder="Harga (Rp)"
            className="min-h-[44px] rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={10}
              value={newServiceStamps}
              onChange={(e) => setNewServiceStamps(Number(e.target.value))}
              placeholder="Stempel"
              title="Stempel yang diperoleh"
              className="min-h-[44px] w-20 rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-center text-xs font-bold text-[#18181B]"
            />
            <input
              type="number"
              min={1}
              max={365}
              value={newServiceReminder}
              onChange={(e) => setNewServiceReminder(Number(e.target.value))}
              placeholder="Hari"
              title="Jadwal pengingat ulang (hari)"
              className="min-h-[44px] w-20 rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3 text-center text-xs font-bold text-[#18181B]"
            />
          </div>
          <button
            type="submit"
            disabled={addingService || !newServiceName.trim()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-4 text-xs font-bold text-white transition hover:bg-[#92400E] disabled:opacity-50"
          >
            {addingService ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Tambah Layanan
          </button>
        </form>

        {/* Grid Layanan */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {services.map((srv) => (
            <div key={srv.id} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-[#F8F7F4] p-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {srv.category}
                </span>
                <p className="font-bold text-[#18181B]">{srv.name}</p>
                <p className="text-[11px] text-[#B45309] font-semibold">
                  {formatCurrencyIdr(Number(srv.price))} • +{srv.stamps_earned} stempel
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                {srv.reminder_days || activeStore.default_reminder_days} hari
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: PENGATURAN TOKO & LOYALITAS */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-zinc-100 pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B]">Pengaturan Toko &amp; Aturan Stempel</h2>
          <p className="text-xs text-zinc-500">
            Sesuaikan identitas toko, nomor WhatsApp kasir, dan target reward stempel.
          </p>
        </div>

        <form onSubmit={handleSaveStoreSettings} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                Nama Usaha / Toko
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                ID Toko SolahOne (Generator Otomatis)
              </label>
              <input
                type="text"
                disabled
                value={activeStore.id}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-100 px-3.5 text-xs font-mono font-bold text-zinc-600"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                No. WhatsApp Toko / Owner
              </label>
              <input
                type="tel"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                placeholder="cth: 081234567890"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-xs font-semibold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                Alamat Lokasi Usaha
              </label>
              <input
                type="text"
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                placeholder="cth: Jl. Kemang Raya No. 42"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-xs font-medium text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                Target Stempel untuk 1x Hadiah Gratis
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={stampsTarget}
                onChange={(e) => setStampsTarget(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-xs font-bold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                Kartu loyalitas pelanggan akan reset otomatis setelah mencapai target ini.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                Default Jadwal Pengingat Ulang (Hari)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                required
                value={reminderDays}
                onChange={(e) => setReminderDays(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-[#F8F7F4] px-3.5 text-xs font-bold text-[#18181B] outline-none focus:border-[#B45309] focus:bg-white"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                Default segmen {meta.label}: {meta.defaultReminderDays} hari.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#B45309] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#92400E] disabled:opacity-60"
          >
            {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Simpan Pengaturan Toko
          </button>
        </form>
      </section>
    </div>
  );
}
