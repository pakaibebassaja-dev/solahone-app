export type UserRole = "super_admin" | "owner" | "staff";

export type BusinessType = "barbershop" | "salon" | "carwash" | "bengkel";

export interface BusinessSegmentMeta {
  type: BusinessType;
  label: string;
  tagline: string;
  staffLabel: string;
  staffLabelPlural: string;
  assetLabel: string;
  assetPlaceholder: string;
  serviceLabel: string;
  defaultReminderDays: number;
}

export interface Store {
  id: string; // [JENIS_3]-[INISIAL_4]-[URUT] misal BRB-KLAS-001
  name: string;
  business_type: BusinessType;
  phone: string;
  address: string;
  logo_url?: string | null;
  default_reminder_days: number;
  stamps_for_reward: number;
  created_at: string;
}

export interface Profile {
  id: string; // Auth User ID
  store_id: string | null;
  full_name: string;
  whatsapp_number: string;
  role: UserRole;
  created_at: string;
}

export interface Staff {
  id: string;
  store_id: string;
  full_name: string;
  nickname: string;
  whatsapp_number: string;
  joined_date: string;
  ktp_photo_url?: string | null;
  profile_photo_url?: string | null;
  specialty: string;
  commission_rate: number;
  is_active: boolean;
  created_at: string;
}

// Backward compatibility alias for Barber
export type Barber = Staff;

export interface Service {
  id: string;
  store_id: string;
  category: string;
  name: string;
  price: number;
  stamps_earned: number;
  reminder_days?: number | null;
  is_active: boolean;
  created_at: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
  durationMinutes?: number;
  description?: string;
}

export interface Customer {
  id: string;
  store_id: string;
  whatsapp_number: string;
  full_name: string;
  address: string;
  asset_note: string; // Gaya Potongan / Preferensi / Pelat Nomor & KM
  stamps_count: number;
  total_visits: number;
  next_reminder_date?: string | null;
  created_at: string;
  updated_at: string;
  // Dynamic fields
  name?: string; // helper alias for full_name
  current_stamps?: number; // helper alias for stamps_count
  last_style_notes?: string; // helper alias for asset_note
  last_staff_id?: string | null;
}

export interface Visit {
  id: string;
  store_id: string;
  customer_id: string;
  staff_id: string | null;
  service_summary: string;
  amount_paid: number;
  tip_amount: number;
  stamps_earned: number;
  is_reward_redeemed: boolean;
  service_note: string;
  photo_urls: string[];
  created_at: string;
  // Enriched
  staff_name?: string;
  service_name?: string; // helper alias for service_summary
  service_price?: number; // helper alias for amount_paid
}

export type CustomerFilterStatus = "all" | "overdue" | "stamp_full";

export interface PublicLoyaltyResponse {
  store: {
    id: string;
    name: string;
    tagline?: string;
    address: string;
    stamp_target: number;
    stamps_for_reward?: number;
  } | null;
  customer: {
    id: string;
    name: string;
    full_name?: string;
    whatsapp_number: string;
    current_stamps: number;
    stamps_count?: number;
    total_visits?: number;
    redeemed_count?: number;
    last_visit_at?: string | null;
  } | null;
  visits: Array<{
    id: string;
    service_summary?: string;
    service_name?: string;
    amount_paid?: number;
    tip_amount?: number;
    service_note?: string;
    style_notes?: string;
    is_reward_redeemed?: boolean;
    created_at: string;
    staff_name?: string;
    barber_name?: string;
  }>;
}


