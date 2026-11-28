import { BusinessSegmentMeta, BusinessType, Customer, Staff, Store, Visit } from "@/types/barberpulse";

export const SEGMENT_METAS: Record<BusinessType, BusinessSegmentMeta> = {
  barbershop: {
    type: "barbershop",
    label: "Barbershop & Grooming",
    tagline: "Classic Grooming, Fade & Beard Ritual",
    staffLabel: "Capster",
    staffLabelPlural: "Daftar Capster",
    assetLabel: "Gaya Potongan",
    assetPlaceholder: "cth: Samping taper fade 1mm, atas textured crop",
    serviceLabel: "Layanan Barbershop",
    defaultReminderDays: 25,
  },
  salon: {
    type: "salon",
    label: "Salon & Beauty Care",
    tagline: "Hair Styling, Nail Care & Spa Sanctuary",
    staffLabel: "Stylist",
    staffLabelPlural: "Daftar Stylist",
    assetLabel: "Perawatan & Preferensi",
    assetPlaceholder: "cth: Creambath lidah buaya, cat rambut burgundy ash",
    serviceLabel: "Layanan Salon",
    defaultReminderDays: 30,
  },
  carwash: {
    type: "carwash",
    label: "Carwash & Auto Detailing",
    tagline: "High-Pressure Hydraulic Wash & Detailing",
    staffLabel: "Detailer",
    staffLabelPlural: "Daftar Detailer",
    assetLabel: "Pelat Nomor & Kendaraan",
    assetPlaceholder: "cth: B 1234 SOL - Honda CR-V Hitam Metalik",
    serviceLabel: "Paket Cuci & Detailing",
    defaultReminderDays: 14,
  },
  bengkel: {
    type: "bengkel",
    label: "Bengkel & Service Kendaraan",
    tagline: "Precision Maintenance, Tune-up & Parts",
    staffLabel: "Mekanik",
    staffLabelPlural: "Daftar Mekanik",
    assetLabel: "Pelat Nomor, Tipe & KM",
    assetPlaceholder: "cth: D 5678 ONE - Vario 160 (KM 12.500)",
    serviceLabel: "Paket Servis & Tune-up",
    defaultReminderDays: 60,
  },
};

export function getSegmentMeta(type?: string | null): BusinessSegmentMeta {
  const norm = (type || "").toLowerCase().trim() as BusinessType;
  return SEGMENT_METAS[norm] || SEGMENT_METAS.barbershop;
}

/**
 * Normalisasi nomor WhatsApp otomatis menjadi format 628...
 * 081234... -> 6281234...
 * +628123... -> 628123...
 * 8123... -> 628123...
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  if (digits.startsWith("8")) {
    return "62" + digits;
  }
  return digits;
}

export function toWaMeNumber(raw: string): string {
  return normalizePhone(raw);
}

export function formatPhoneDisplay(raw: string): string {
  const norm = normalizePhone(raw);
  if (!norm) return "";
  // 628123456789 -> 0812-3456-789
  const local = norm.startsWith("62") ? "0" + norm.slice(2) : norm;
  if (local.length < 10) return local;
  return `${local.slice(0, 4)}-${local.slice(4, 8)}-${local.slice(8)}`;
}

export function daysSince(isoDate?: string | null, now: Date = new Date()): number {
  if (!isoDate) return 0;
  const then = new Date(isoDate);
  if (Number.isNaN(then.getTime())) return 0;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfThen = new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime();
  const diff = Math.floor((startOfToday - startOfThen) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function isSameLocalDay(isoDate: string, now: Date = new Date()): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatDateId(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatCurrencyIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Format pesan struk transaksi / loyalitas untuk dikirim via wa.me
 */
export function buildWaVisitReceipt(
  store: Store,
  customer: Customer,
  serviceSummary: string,
  amountPaid: number,
  tipAmount: number,
  newStamps: number,
  staffName?: string
): string {
  const meta = getSegmentMeta(store.business_type);
  const total = amountPaid + tipAmount;

  let msg = `✨ *STRUK TRANSAKSI & KARTU STEMPEL DIGITAL*\n`;
  msg += `*${store.name}* (ID: ${store.id})\n`;
  msg += `--------------------------------\n`;
  msg += `👤 *Pelanggan:* ${customer.full_name}\n`;
  if (customer.asset_note) {
    msg += `📋 *${meta.assetLabel}:* ${customer.asset_note}\n`;
  }
  if (staffName) {
    msg += `✂️ *${meta.staffLabel}:* ${staffName}\n`;
  }
  msg += `🛎️ *Layanan:* ${serviceSummary}\n`;
  msg += `💵 *Total Layanan:* ${formatCurrencyIdr(amountPaid)}\n`;
  if (tipAmount > 0) {
    msg += `💛 *Uang Tips Pegawai:* ${formatCurrencyIdr(tipAmount)}\n`;
    msg += `💰 *Total Dibayar:* ${formatCurrencyIdr(total)}\n`;
  }
  msg += `--------------------------------\n`;
  msg += `🎯 *Stempel Loyalitas:* ${newStamps}/${store.stamps_for_reward} Stempel\n`;
  if (newStamps >= store.stamps_for_reward) {
    msg += `🎉 *Selamat! Anda berhak KLAIM 1X LAYANAN GRATIS pada kunjungan berikutnya!*\n`;
  } else {
    msg += `Kumpulkan ${store.stamps_for_reward - newStamps} stempel lagi untuk reward gratis!\n`;
  }
  msg += `\nTerima kasih atas kunjungan Anda di *${store.name}*! 🙏`;

  return msg;
}

/**
 * Format pesan pengingat jadwal potong / servis ulang
 */
export function renderReminderMessage(
  store: Store,
  customer: Customer,
  daysAgo: number
): string {
  const meta = getSegmentMeta(store.business_type);
  let msg = `Halo Kak *${customer.full_name}*! 👋\n\n`;
  msg += `Sudah *${daysAgo} hari* sejak kunjungan terakhir di *${store.name}*.\n`;
  if (customer.asset_note) {
    msg += `Catatan terakhir (${meta.assetLabel}): _${customer.asset_note}_\n`;
  }
  msg += `Kartu loyalitas Anda saat ini memiliki *${customer.stamps_count}/${store.stamps_for_reward} stempel*.\n\n`;
  msg += `Yuk reservasi waktu Anda sekarang untuk menjaga penampilan & perawatan tetap prima! 😊`;
  return msg;
}
