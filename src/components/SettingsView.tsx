"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Edit3,
  Loader2,
  MapPin,
  Percent,
  Phone,
  Plus,
  Save,
  X,
} from "lucide-react";
import { useBarberPulse } from "@/context/BarberPulseContext";
import { supabase } from "@/lib/supabase";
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

  // Form tambah staff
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

  // Form edit staff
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
      setNewStaffPosition(meta.staffLabel);
    }
  }, [activeStore, meta.defaultReminderDays, meta.staffLabel]);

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
      const normalizedWa = normalizeWhatsApp(newStaffPhone);
      await addStaff({
        fullName: newStaffName.trim(),
        nickname: newStaffNickname.trim() || newStaffName.trim().split(" ")[0],
        whatsappNumber: normalizedWa,
        specialty: newStaffSpecialty.trim() || newStaffPosition.trim() || meta.staffLabel,
      });

      const { data: latestRow } = await supabase
        .from("staff")
        .select("id")
        .eq("store_id", activeStore.id)
        .eq("full_name", newStaffName.trim())
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (latestRow?.id) {
        await supabase
          .from("staff")
          .update({
            position: newStaffPosition.trim() || meta.staffLabel,
            commission_percent: Number(newStaffCommission) || 0,
            join_date: newStaffJoinDate || null,
            employment_status: newStaffStatus,
            is_active: newStaffStatus === "active",
            address: newStaffAddress.trim() || null,
          })
          .eq("id", latestRow.id);
      }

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
    setEditingStaffId(st.id);
    setEditName(st.full_name);
    setEditNickname(st.nickname || "");
    setEditPhone(st.whatsapp_number || "");
    setEditPosition(st.position || meta.staffLabel);
    setEditSpecialty(st.specialty || "");
    setEditCommission(String(st.commission_percent ?? 0));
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
      });

      await supabase
        .from("staff")
        .update({
          position: editPosition.trim() || meta.staffLabel,
          commission_percent: Number(editCommission) || 0,
          join_date: editJoinDate || null,
          employment_status: editStatus,
          is_active: activeFlag,
          address: editAddress.trim() || null,
        })
        .eq("id", id);

      setEditingStaffId(null);
      notifySaved(`Data aset ${meta.staffLabel} berhasil diperbarui.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : `Gagal memperbarui ${meta.staffLabel}.`);
    } finally {
      setSavingStaffEdit(false);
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

      {/* SECTION 1: MANAJEMEN ASET SDM / PEGAWAI */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-zinc-100 pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B
