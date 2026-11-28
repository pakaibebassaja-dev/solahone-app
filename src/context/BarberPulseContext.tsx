"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { normalizePhone } from "@/lib/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/config";
import {
  BusinessType,
  Customer,
  Profile,
  Service,
  Staff,
  Store,
  Visit,
} from "@/types/barberpulse";

interface RecordVisitPayload {
  whatsappNumber: string;
  customerName?: string;
  address?: string;
  staffId: string;
  barberId?: string; // alias
  serviceSummary?: string;
  serviceName?: string; // alias
  amountPaid?: number;
  servicePrice?: number; // alias
  tipAmount?: number;
  stampsEarned?: number;
  serviceNote?: string;
  styleNotes?: string; // alias
  assetNote?: string;
}

interface RecordVisitResult {
  customer: Customer;
  visit: Visit;
  isNewCustomer: boolean;
  reachedTarget: boolean;
}

interface SignInResult {
  ok: boolean;
  error?: string;
}

interface OnboardingPayload {
  businessType: BusinessType;
  businessName: string;
  ownerName: string;
  ownerPhone: string;
  email: string;
  password: string;
}

interface BarberPulseContextValue {
  hydrated: boolean;
  loadingData: boolean;
  isSupabaseConfigured: boolean;
  authUser: User | null;
  profile: Profile | null;
  availableStores: Store[];
  activeStore: Store | null;
  staff: Staff[];
  activeStaff: Staff[];
  barbers: Staff[]; // alias for compatibility
  activeBarbers: Staff[]; // alias for compatibility
  services: Service[];
  activeServices: Service[];
  customers: Customer[];
  visits: Visit[];
  authError: string | null;
  signInWithPassword: (email: string, password: string) => Promise<SignInResult>;
  signUpWithPassword: (
    email: string,
    password: string,
    fullName: string,
    storeId?: string,
    businessData?: { businessName?: string; category?: string }
  ) => Promise<SignInResult>;
  onboardNewBusiness: (payload: OnboardingPayload) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  switchStoreForSuperAdmin: (storeId: string) => Promise<void>;
  refreshStoreData: () => Promise<void>;
  findCustomerByPhone: (phone: string) => Customer | undefined;
  getCustomerVisits: (customerId: string) => Visit[];
  recordVisit: (payload: RecordVisitPayload) => Promise<RecordVisitResult>;
  claimReward: (customerId: string) => Promise<Customer>;
  addStaff: (data: {
    fullName: string;
    nickname?: string;
    whatsappNumber?: string;
    specialty?: string;
    commissionRate?: number;
  }) => Promise<Staff>;
  updateStaff: (id: string, updates: Partial<Staff>) => Promise<void>;
  addBarber: (name: string) => Promise<Staff>; // alias
  updateBarber: (id: string, name: string, isActive: boolean) => Promise<void>; // alias
  addService: (data: {
    name: string;
    category?: string;
    price: number;
    stampsEarned?: number;
    reminderDays?: number | null;
  }) => Promise<Service>;
  updateService: (id: string, updates: Partial<Service>) => Promise<void>;
  updateStoreSettings: (updates: Partial<Store>) => Promise<void>;
}

const BarberPulseContext = createContext<BarberPulseContextValue | undefined>(undefined);

export function BarberPulseProvider({ children }: { children: React.ReactNode }) {
  const { isConfigured } = getSupabaseEnv();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [hydrated, setHydrated] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [availableStores, setAvailableStores] = useState<Store[]>([]);
  const [activeStore, setActiveStore] = useState<Store | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearSessionState = useCallback(() => {
    setProfile(null);
    setAvailableStores([]);
    setActiveStore(null);
    setStaff([]);
    setServices([]);
    setCustomers([]);
    setVisits([]);
  }, []);

  const loadStoreScopedData = useCallback(
    async (storeId: string) => {
      if (!supabase) return;
      setLoadingData(true);
      try {
        const [staffRes, serviceRes, customerRes, visitRes] = await Promise.all([
          supabase
            .from("staff")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: true }),
          supabase
            .from("services")
            .select("*")
            .eq("store_id", storeId)
            .order("category", { ascending: true })
            .order("price", { ascending: true }),
          supabase
            .from("customers")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: false }),
          supabase
            .from("visits")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: false })
            .limit(500),
        ]);

        const loadedStaff = (staffRes.data ?? []) as Staff[];
        const staffMap = new Map(loadedStaff.map((s) => [s.id, s.full_name || s.nickname]));

        const loadedVisits = ((visitRes.data ?? []) as Visit[]).map((v) => ({
          ...v,
          staff_name: v.staff_id ? staffMap.get(v.staff_id) ?? "Pegawai" : "Klaim Reward",
          service_name: v.service_summary,
          service_price: Number(v.amount_paid ?? 0),
        }));

        const latestVisitByCustomer = new Map<string, Visit>();
        for (const v of loadedVisits) {
          if (!latestVisitByCustomer.has(v.customer_id) && !v.is_reward_redeemed) {
            latestVisitByCustomer.set(v.customer_id, v);
          }
        }

        const loadedCustomers = ((customerRes.data ?? []) as Customer[]).map((c) => {
          const latest = latestVisitByCustomer.get(c.id);
          return {
            ...c,
            name: c.full_name,
            current_stamps: c.stamps_count ?? 0,
            last_style_notes: c.asset_note || latest?.service_note || "",
            last_staff_id: latest?.staff_id ?? null,
          };
        });

        setStaff(loadedStaff);
        setServices((serviceRes.data ?? []) as Service[]);
        setCustomers(loadedCustomers);
        setVisits(loadedVisits);
      } finally {
        setLoadingData(false);
      }
    },
    [supabase]
  );

  const bootstrapUserSession = useCallback(
    async (user: User | null, preferredStoreId?: string) => {
      if (!supabase || !user) {
        clearSessionState();
        return;
      }

      setAuthError(null);
      setLoadingData(true);

      try {
        const { data: profileData, error: profileErr } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (profileErr) {
          setAuthError(`Gagal membaca profil toko: ${profileErr.message}`);
          clearSessionState();
          return;
        }

        let typedProfile = profileData as Profile | null;

        // Auto-heal: Jika profile belum terbentuk (misal user baru daftar), coba ambil toko pertama atau buat profile
        if (!typedProfile) {
          const { data: anyStore } = await supabase.from("stores").select("*").limit(1).maybeSingle();
          if (anyStore) {
            const { data: createdProfile } = await supabase
              .from("profiles")
              .insert({
                id: user.id,
                store_id: anyStore.id,
                full_name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Owner",
                whatsapp_number: user.user_metadata?.whatsapp_number || "",
                role: "owner",
              })
              .select("*")
              .maybeSingle();

            if (createdProfile) {
              typedProfile = createdProfile as Profile;
            }
          }
        }

        if (!typedProfile) {
          setAuthError(
            "Akun berhasil masuk, namun profil toko belum ditemukan di database. Pastikan supabase/schema.sql telah dijalankan."
          );
          clearSessionState();
          return;
        }

        setProfile(typedProfile);

        let storeQuery = supabase.from("stores").select("*");
        if (typedProfile.role !== "super_admin") {
          if (!typedProfile.store_id) {
            setAuthError("Profil Anda belum memiliki toko yang ditugaskan.");
            clearSessionState();
            return;
          }
          storeQuery = storeQuery.eq("id", typedProfile.store_id);
        }

        const { data: storesData, error: storesErr } = await storeQuery.order("created_at", {
          ascending: true,
        });

        if (storesErr) {
          setAuthError(`Gagal memuat data toko: ${storesErr.message}`);
          clearSessionState();
          return;
        }

        const storesList = (storesData ?? []) as Store[];
        setAvailableStores(storesList);

        const chosenStore =
          storesList.find((s) => s.id === preferredStoreId) ||
          storesList.find((s) => s.id === typedProfile?.store_id) ||
          storesList[0] ||
          null;

        setActiveStore(chosenStore);

        if (chosenStore) {
          await loadStoreScopedData(chosenStore.id);
        }
      } finally {
        setLoadingData(false);
      }
    },
    [supabase, clearSessionState, loadStoreScopedData]
  );

  useEffect(() => {
    if (!supabase) {
      setHydrated(true);
      return;
    }

    let mounted = true;

    supabase.auth.getUser().then(async ({ data }) => {
      if (!mounted) return;
      const user = data.user ?? null;
      setAuthUser(user);
      await bootstrapUserSession(user);
      if (mounted) setHydrated(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setAuthUser(user);
      await bootstrapUserSession(user);
      if (mounted) setHydrated(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, bootstrapUserSession]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      if (!supabase) {
        return {
          ok: false,
          error: "Konfigurasi Supabase belum terpasang di .env.local.",
        };
      }
      setAuthError(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (data.user) {
        setAuthUser(data.user);
        await bootstrapUserSession(data.user);
      }

      return { ok: true };
    },
    [supabase, bootstrapUserSession]
  );

  const signUpWithPassword = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      storeId?: string,
      businessData?: { businessName?: string; category?: string }
    ): Promise<SignInResult> => {
      if (!supabase) {
        return {
          ok: false,
          error: "Konfigurasi Supabase belum terpasang di .env.local.",
        };
      }
      setAuthError(null);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            business_name: businessData?.businessName?.trim() || "Solah Store",
            business_type: businessData?.category || "barbershop",
            role: "owner",
          },
        },
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (data.session && data.user) {
        setAuthUser(data.user);
        await bootstrapUserSession(data.user);
      } else if (data.user && !data.session) {
        return {
          ok: true,
          error: "Pendaftaran berhasil! Silakan periksa inbox email untuk konfirmasi.",
        };
      }

      return { ok: true };
    },
    [supabase, bootstrapUserSession]
  );

  const onboardNewBusiness = useCallback(
    async (payload: OnboardingPayload): Promise<SignInResult> => {
      if (!supabase) {
        return { ok: false, error: "Supabase belum terpasang." };
      }

      // 1. Sign up user di Supabase Auth
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {
          data: {
            full_name: payload.ownerName.trim(),
            whatsapp_number: normalizePhone(payload.ownerPhone),
            business_name: payload.businessName.trim(),
            business_type: payload.businessType,
            role: "owner",
          },
        },
      });

      if (authErr) {
        return { ok: false, error: authErr.message };
      }

      const user = authData.user;
      if (!user) {
        return { ok: false, error: "Gagal membuat kredensial akun." };
      }

      // 2. Jalankan RPC onboard_new_store untuk memastikan toko, profile, staff & services terisi
      try {
        await supabase.rpc("onboard_new_store", {
          p_user_id: user.id,
          p_business_type: payload.businessType,
          p_store_name: payload.businessName.trim(),
          p_owner_name: payload.ownerName.trim(),
          p_owner_phone: normalizePhone(payload.ownerPhone),
        });
      } catch (e) {
        console.warn("RPC onboard_new_store notice:", e);
      }

      if (authData.session) {
        setAuthUser(user);
        await bootstrapUserSession(user);
      }

      return { ok: true };
    },
    [supabase, bootstrapUserSession]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setAuthError(null);
    clearSessionState();
  }, [supabase, clearSessionState]);

  const switchStoreForSuperAdmin = useCallback(
    async (storeId: string) => {
      if (!profile || profile.role !== "super_admin") return;
      const target = availableStores.find((s) => s.id === storeId);
      if (!target) return;
      setActiveStore(target);
      await loadStoreScopedData(target.id);
    },
    [profile, availableStores, loadStoreScopedData]
  );

  const refreshStoreData = useCallback(async () => {
    if (!activeStore) return;
    await loadStoreScopedData(activeStore.id);
  }, [activeStore, loadStoreScopedData]);

  const activeStaff = useMemo(() => staff.filter((s) => s.is_active), [staff]);
  const activeServices = useMemo(() => services.filter((s) => s.is_active), [services]);

  const findCustomerByPhone = useCallback(
    (phone: string) => {
      const norm = normalizePhone(phone);
      if (!norm) return undefined;
      return customers.find((c) => normalizePhone(c.whatsapp_number) === norm);
    },
    [customers]
  );

  const getCustomerVisits = useCallback(
    (customerId: string) => {
      return visits
        .filter((v) => v.customer_id === customerId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
    [visits]
  );

  const recordVisit = useCallback(
    async (payload: RecordVisitPayload): Promise<RecordVisitResult> => {
      if (!supabase || !activeStore) {
        throw new Error("Sesi toko belum aktif.");
      }

      const normPhone = normalizePhone(payload.whatsappNumber);
      if (!normPhone) {
        throw new Error("Nomor WhatsApp tidak valid.");
      }

      const chosenStaffId = payload.staffId || payload.barberId;
      const member = staff.find((s) => s.id === chosenStaffId);
      if (!member) {
        throw new Error("Pegawai / pelaksana layanan belum dipilih.");
      }

      const nowIso = new Date().toISOString();
      const existing = customers.find((c) => normalizePhone(c.whatsapp_number) === normPhone);

      const stampsEarned = payload.stampsEarned ?? 1;
      const cleanServiceSummary =
        payload.serviceSummary || payload.serviceName || "Layanan Reguler";
      const cleanServicePrice = Number(payload.amountPaid ?? payload.servicePrice ?? 0);
      const cleanTipAmount = Number(payload.tipAmount ?? 0);
      const cleanAssetNote =
        payload.assetNote?.trim() ||
        payload.serviceNote?.trim() ||
        payload.styleNotes?.trim() ||
        existing?.asset_note ||
        "";

      // Hitung next_reminder_date
      const reminderDays = activeStore.default_reminder_days || 25;
      const nextReminderDate = new Date();
      nextReminderDate.setDate(nextReminderDate.getDate() + reminderDays);
      const nextReminderDateIso = nextReminderDate.toISOString().split("T")[0];

      let savedCustomer: Customer;
      let isNewCustomer = false;

      if (existing) {
        const nextStamps = (existing.stamps_count ?? 0) + stampsEarned;
        const nextTotal = (existing.total_visits ?? 0) + 1;

        const { data: updatedCust, error: custErr } = await supabase
          .from("customers")
          .update({
            full_name: payload.customerName?.trim() || existing.full_name,
            address: payload.address?.trim() || existing.address,
            asset_note: cleanAssetNote,
            stamps_count: nextStamps,
            total_visits: nextTotal,
            next_reminder_date: nextReminderDateIso,
            updated_at: nowIso,
          })
          .eq("id", existing.id)
          .eq("store_id", activeStore.id)
          .select("*")
          .single();

        if (custErr) throw custErr;
        savedCustomer = updatedCust as Customer;
      } else {
        isNewCustomer = true;
        const { data: insertedCust, error: custErr } = await supabase
          .from("customers")
          .insert({
            store_id: activeStore.id,
            whatsapp_number: normPhone,
            full_name: payload.customerName?.trim() || "Pelanggan Baru",
            address: payload.address?.trim() || "",
            asset_note: cleanAssetNote,
            stamps_count: stampsEarned,
            total_visits: 1,
            next_reminder_date: nextReminderDateIso,
          })
          .select("*")
          .single();

        if (custErr) throw custErr;
        savedCustomer = insertedCust as Customer;
      }

      // Simpan visit transaksi
      const { data: insertedVisit, error: visitErr } = await supabase
        .from("visits")
        .insert({
          store_id: activeStore.id,
          customer_id: savedCustomer.id,
          staff_id: member.id,
          service_summary: cleanServiceSummary,
          amount_paid: cleanServicePrice,
          tip_amount: cleanTipAmount,
          stamps_earned: stampsEarned,
          is_reward_redeemed: false,
          service_note: cleanAssetNote,
          photo_urls: [],
        })
        .select("*")
        .single();

      if (visitErr) throw visitErr;

      const enrichedVisit: Visit = {
        ...(insertedVisit as Visit),
        staff_name: member.full_name || member.nickname,
        service_name: cleanServiceSummary,
        service_price: cleanServicePrice,
      };

      const enrichedCustomer: Customer = {
        ...savedCustomer,
        name: savedCustomer.full_name,
        current_stamps: savedCustomer.stamps_count,
        last_style_notes: cleanAssetNote,
        last_staff_id: member.id,
      };

      setCustomers((prev) =>
        existing
          ? prev.map((c) => (c.id === existing.id ? enrichedCustomer : c))
          : [enrichedCustomer, ...prev]
      );
      setVisits((prev) => [enrichedVisit, ...prev]);

      return {
        customer: enrichedCustomer,
        visit: enrichedVisit,
        isNewCustomer,
        reachedTarget: (enrichedCustomer.stamps_count ?? 0) >= activeStore.stamps_for_reward,
      };
    },
    [supabase, activeStore, staff, customers]
  );

  const claimReward = useCallback(
    async (customerId: string): Promise<Customer> => {
      if (!supabase || !activeStore) {
        throw new Error("Sesi toko belum aktif.");
      }

      const target = customers.find((c) => c.id === customerId);
      if (!target || (target.stamps_count ?? 0) < activeStore.stamps_for_reward) {
        throw new Error("Stempel belum mencukupi batas reward.");
      }

      const nextStamps = Math.max(0, (target.stamps_count ?? 0) - activeStore.stamps_for_reward);

      const { data: updatedCust, error: custErr } = await supabase
        .from("customers")
        .update({
          stamps_count: nextStamps,
          updated_at: new Date().toISOString(),
        })
        .eq("id", target.id)
        .eq("store_id", activeStore.id)
        .select("*")
        .single();

      if (custErr) throw custErr;

      // Catat visit reward
      const { data: rewardVisit, error: visitErr } = await supabase
        .from("visits")
        .insert({
          store_id: activeStore.id,
          customer_id: target.id,
          staff_id: target.last_staff_id ?? null,
          service_summary: "Klaim Hadiah Loyalitas (Gratis)",
          amount_paid: 0,
          tip_amount: 0,
          stamps_earned: 0,
          is_reward_redeemed: true,
          service_note: `Redeem ${activeStore.stamps_for_reward} stempel`,
          photo_urls: [],
        })
        .select("*")
        .single();

      if (visitErr) throw visitErr;

      const enrichedCustomer: Customer = {
        ...(updatedCust as Customer),
        name: updatedCust.full_name,
        current_stamps: nextStamps,
        last_style_notes: target.last_style_notes,
        last_staff_id: target.last_staff_id,
      };

      const enrichedVisit: Visit = {
        ...(rewardVisit as Visit),
        staff_name: "Klaim Reward",
        service_name: "Klaim Hadiah Loyalitas (Gratis)",
        service_price: 0,
      };

      setCustomers((prev) => prev.map((c) => (c.id === target.id ? enrichedCustomer : c)));
      setVisits((prev) => [enrichedVisit, ...prev]);

      return enrichedCustomer;
    },
    [supabase, activeStore, customers]
  );

  const addStaff = useCallback(
    async (data: {
      fullName: string;
      nickname?: string;
      whatsappNumber?: string;
      specialty?: string;
      commissionRate?: number;
    }): Promise<Staff> => {
      if (!supabase || !activeStore) throw new Error("Sesi toko belum aktif.");

      const { data: res, error } = await supabase
        .from("staff")
        .insert({
          store_id: activeStore.id,
          full_name: data.fullName.trim(),
          nickname: data.nickname?.trim() || data.fullName.split(" ")[0],
          whatsapp_number: normalizePhone(data.whatsappNumber || ""),
          specialty: data.specialty?.trim() || "Spesialis Layanan",
          commission_rate: data.commissionRate || 0,
          is_active: true,
        })
        .select("*")
        .single();

      if (error) throw error;
      const newStaff = res as Staff;
      setStaff((prev) => [...prev, newStaff]);
      return newStaff;
    },
    [supabase, activeStore]
  );

  const updateStaff = useCallback(
    async (id: string, updates: Partial<Staff>) => {
      if (!supabase || !activeStore) return;

      const { data, error } = await supabase
        .from("staff")
        .update(updates)
        .eq("id", id)
        .eq("store_id", activeStore.id)
        .select("*")
        .single();

      if (error) throw error;
      const updated = data as Staff;
      setStaff((prev) => prev.map((s) => (s.id === id ? updated : s)));
    },
    [supabase, activeStore]
  );

  const addBarber = useCallback(
    async (name: string): Promise<Staff> => {
      return addStaff({ fullName: name });
    },
    [addStaff]
  );

  const updateBarber = useCallback(
    async (id: string, name: string, isActive: boolean) => {
      await updateStaff(id, { full_name: name, is_active: isActive });
    },
    [updateStaff]
  );

  const addService = useCallback(
    async (data: {
      name: string;
      category?: string;
      price: number;
      stampsEarned?: number;
      reminderDays?: number | null;
    }): Promise<Service> => {
      if (!supabase || !activeStore) throw new Error("Sesi toko belum aktif.");

      const { data: res, error } = await supabase
        .from("services")
        .insert({
          store_id: activeStore.id,
          name: data.name.trim(),
          category: data.category?.trim() || "Utama",
          price: data.price,
          stamps_earned: data.stampsEarned ?? 1,
          reminder_days: data.reminderDays ?? null,
          is_active: true,
        })
        .select("*")
        .single();

      if (error) throw error;
      const newSrv = res as Service;
      setServices((prev) => [...prev, newSrv]);
      return newSrv;
    },
    [supabase, activeStore]
  );

  const updateService = useCallback(
    async (id: string, updates: Partial<Service>) => {
      if (!supabase || !activeStore) return;

      const { data, error } = await supabase
        .from("services")
        .update(updates)
        .eq("id", id)
        .eq("store_id", activeStore.id)
        .select("*")
        .single();

      if (error) throw error;
      const updated = data as Service;
      setServices((prev) => prev.map((s) => (s.id === id ? updated : s)));
    },
    [supabase, activeStore]
  );

  const updateStoreSettings = useCallback(
    async (updates: Partial<Store>) => {
      if (!supabase || !activeStore) return;

      const { data, error } = await supabase
        .from("stores")
        .update(updates)
        .eq("id", activeStore.id)
        .select("*")
        .single();

      if (error) throw error;
      const updatedStore = data as Store;
      setActiveStore(updatedStore);
      setAvailableStores((prev) =>
        prev.map((s) => (s.id === updatedStore.id ? updatedStore : s))
      );
    },
    [supabase, activeStore]
  );

  const value: BarberPulseContextValue = {
    hydrated,
    loadingData,
    isSupabaseConfigured: isConfigured,
    authUser,
    profile,
    availableStores,
    activeStore,
    staff,
    activeStaff,
    barbers: staff,
    activeBarbers: activeStaff,
    services,
    activeServices,
    customers,
    visits,
    authError,
    signInWithPassword,
    signUpWithPassword,
    onboardNewBusiness,
    signOut,
    switchStoreForSuperAdmin,
    refreshStoreData,
    findCustomerByPhone,
    getCustomerVisits,
    recordVisit,
    claimReward,
    addStaff,
    updateStaff,
    addBarber,
    updateBarber,
    addService,
    updateService,
    updateStoreSettings,
  };

  return <BarberPulseContext.Provider value={value}>{children}</BarberPulseContext.Provider>;
}

export function useBarberPulse() {
  const ctx = useContext(BarberPulseContext);
  if (!ctx) {
    throw new Error("useSolahOne must be used within a SolahOneProvider");
  }
  return ctx;
}

// Alias untuk kemudahan migrasi nama baru
export const useSolahOne = useBarberPulse;
export const SolahOneProvider = BarberPulseProvider;
