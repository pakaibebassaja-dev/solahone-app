"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface StaffMember {
  id: string;
  store_id: string;
  name: string;
  nickname: string | null;
  whatsapp_number: string | null;
  address: string | null;
  position: string | null;
  specialty: string | null;
  join_date: string | null;
  employment_status: "active" | "on_leave" | "resigned";
  commission_percent: number;
  base_salary: number;
  is_active?: boolean;
}

function normalizeWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function StaffAssetManager() {
  const [storeId, setStoreId] = useState<string | null>(null);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [form, setForm] = useState({
    name: "",
    nickname: "",
    whatsapp_number: "",
    address: "",
    position: "Kapster / Stylist",
    specialty: "",
    join_date: new Date().toISOString().split("T")[0],
    employment_status: "active" as "active" | "on_leave" | "resigned",
    commission_percent: "0",
    base_salary: "0",
  });

  useEffect(() => {
    const initStoreAndStaff = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("store_id")
        .eq("id", user.id)
        .single();

      if (profile?.store_id) {
        setStoreId(profile.store_id);
        await fetchStaff(profile.store_id);
      } else {
        setLoading(false);
      }
    };

    initStoreAndStaff();
  }, []);

  const fetchStaff = async (activeStoreId: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from("staff")
      .select("*")
      .eq("store_id", activeStoreId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setStaffList(data as StaffMember[]);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: "",
      nickname: "",
      whatsapp_number: "",
      address: "",
      position: "Kapster / Stylist",
      specialty: "",
      join_date: new Date().toISOString().split("T")[0],
      employment_status: "active",
      commission_percent: "0",
      base_salary: "0",
    });
  };

  const handleEdit = (staff: StaffMember) => {
    setEditingId(staff.id);
    setForm({
      name: staff.name || "",
      nickname: staff.nickname || "",
      whatsapp_number: staff.whatsapp_number || "",
      address: staff.address || "",
      position: staff.position || "Staf Operasional",
      specialty: staff.specialty || "",
      join_date: staff.join_date || new Date().toISOString().split("T")[0],
      employment_status: staff.employment_status || "active",
      commission_percent: String(staff.commission_percent ?? 0),
      base_salary: String(staff.base_salary ?? 0),
    });
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !storeId) return;
    setSaving(true);
    setMessage(null);

    const payload = {
      store_id: storeId,
      name: form.name.trim(),
      nickname: form.nickname.trim() || form.name.trim().split(" ")[0],
      whatsapp_number: normalizeWhatsApp(form.whatsapp_number) || null,
      address: form.address.trim() || null,
      position: form.position.trim() || "Staf Operasional",
      specialty: form.specialty.trim() || null,
      join_date: form.join_date || null,
      employment_status: form.employment_status,
      commission_percent: Number(form.commission_percent) || 0,
      base_salary: Number(form.base_salary) || 0,
      is_active: form.employment_status === "active",
    };

    if (editingId) {
      const { error } = await supabase
        .from("staff")
        .update(payload)
        .eq("id", editingId)
        .eq("store_id", storeId);

      if (error) {
        setMessage({ type: "error", text: `Gagal memperbarui pegawai: ${error.message}` });
      } else {
        setMessage({ type: "success", text: "Profil aset pegawai berhasil diperbarui." });
        resetForm();
        await fetchStaff(storeId);
      }
    } else {
      const { error } = await supabase.from("staff").insert(payload);

      if (error) {
        setMessage({ type: "error", text: `Gagal menambahkan pegawai: ${error.message}` });
      } else {
        setMessage({ type: "success", text: "Aset pegawai baru berhasil ditambahkan ke tim." });
        resetForm();
        await fetchStaff(storeId);
      }
    }
    setSaving(false);
  };

  const renderStatusBadge = (status: StaffMember["employment_status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
            Aktif
          </span>
        );
      case "on_leave":
        return (
          <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-400">
            Cuti
          </span>
        );
      case "resigned":
        return (
          <span className="rounded-full border border-zinc-600/40 bg-zinc-700/40 px-2.5 py-0.5 text-xs font-medium text-zinc-400">
            Nonaktif / Resign
          </span>
        );
    }
  };

  if (!storeId && !loading) return null;

  return (
    <section className="mt-8 space-y-6 rounded-2xl border border-amber-500/20 bg-zinc-950 p-6 text-zinc-100 shadow-xl">
      <div className="border-b border-zinc-800 pb-4">
        <h2 className="text-lg font-semibold text-amber-400">Manajemen Aset SDM &amp; Profil Tim</h2>
        <p className="text-sm text-zinc-400">
          Kelola biodata, spesialisasi keahlian, masa kerja, status aktif, dan persentase komisi tiap pegawai.
        </p>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Nama Lengkap Pegawai *</label>
          <input
            type="text"
            required
            placeholder="Contoh: Rizky Pratama"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Nama Panggilan (Kasir &amp; Struk)</label>
          <input
            type="text"
            placeholder="Contoh: Rizky"
            value={form.nickname}
            onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Nomor WhatsApp</label>
          <input
            type="tel"
            placeholder="081234567890"
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Jabatan / Peran</label>
          <input
            type="text"
            placeholder="Kapster / Stylist / Mekanik / Cuci"
            value={form.position}
            onChange={(e) => setForm({ ...form, position: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Spesialisasi Keahlian</label>
          <input
            type="text"
            placeholder="Contoh: Skin Fade, Coloring, Coating, Tune-Up"
            value={form.specialty}
            onChange={(e) => setForm({ ...form, specialty: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Persentase Komisi (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            placeholder="0"
            value={form.commission_percent}
            onChange={(e) => setForm({ ...form, commission_percent: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Tanggal Bergabung</label>
          <input
            type="date"
            value={form.join_date}
            onChange={(e) => setForm({ ...form, join_date: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Status Kerja</label>
          <select
            value={form.employment_status}
            onChange={(e) =>
              setForm({ ...form, employment_status: e.target.value as "active" | "on_leave" | "resigned" })
            }
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="active">Aktif (Tampil di Kasir)</option>
            <option value="on_leave">Cuti</option>
            <option value="resigned">Nonaktif / Resign (Arsip Riwayat)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">Alamat Domisili</label>
          <input
            type="text"
            placeholder="Area tempat tinggal pegawai"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 pt-2 md:col-span-2 lg:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan Pegawai" : "+ Tambah Aset Pegawai"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Batal Edit
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto pt-4">
        {loading ? (
          <p className="text-sm text-zinc-400">Memuat data tim...</p>
        ) : staffList.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-400">
            Belum ada aset pegawai terdaftar. Tambahkan anggota tim pertama Anda di atas.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                <th className="py-3 pr-4">Pegawai</th>
                <th className="py-3 px-4">Jabatan &amp; Keahlian</th>
                <th className="py-3 px-4">Kontak WA</th>
                <th className="py-3 px-4">Komisi</th>
                <th className="py-3 px-4">Bergabung</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {staffList.map((s) => (
                <tr key={s.id} className="hover:bg-zinc-900/50">
                  <td className="py-3.5 pr-4">
                    <div className="font-medium text-white">{s.name}</div>
                    {s.nickname && <div className="text-xs text-zinc-400">Panggilan: {s.nickname}</div>}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-zinc-200">{s.position || "-"}</div>
                    {s.specialty && <div className="text-xs text-amber-400/90">{s.specialty}</div>}
                  </td>
                  <td className="py-3.5 px-4 text-zinc-300">
                    {s.whatsapp_number ? (
                      <a
                        href={`https://wa.me/${s.whatsapp_number}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-400 hover:underline"
                      >
                        +{s.whatsapp_number}
                      </a>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-amber-400">{s.commission_percent ?? 0}%</td>
                  <td className="py-3.5 px-4 text-zinc-400">{s.join_date || "-"}</td>
                  <td className="py-3.5 px-4">{renderStatusBadge(s.employment_status)}</td>
                  <td className="py-3.5 pl-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleEdit(s)}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
