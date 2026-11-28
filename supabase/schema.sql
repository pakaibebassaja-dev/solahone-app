-- ============================================================================
-- SolahOne — Skema Database Multi-Tenant Multi-Segmen (6 Tabel Inti)
-- Segmen: Barbershop, Salon, Carwash, Bengkel
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- SEQUENCE & GENERATOR ID TOKO: [JENIS_3]-[INISIAL_4]-[URUT]
-- Contoh: BRB-KLAS-001, SLN-CANT-002, CRW-RINJ-003, BNK-SOLA-004
-- ----------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS public.store_code_seq START WITH 1;

CREATE OR REPLACE FUNCTION public.generate_store_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_prefix TEXT;
  v_clean_name TEXT;
  v_initial TEXT;
  v_seq_num TEXT;
BEGIN
  IF NEW.id IS NOT NULL AND trim(NEW.id) <> '' THEN
    RETURN NEW;
  END IF;

  -- 1. Kode 3 Huruf Kategori
  CASE lower(trim(coalesce(NEW.business_type, 'barbershop')))
    WHEN 'barbershop' THEN v_prefix := 'BRB';
    WHEN 'salon'      THEN v_prefix := 'SLN';
    WHEN 'carwash'    THEN v_prefix := 'CRW';
    WHEN 'bengkel'    THEN v_prefix := 'BNK';
    ELSE v_prefix := 'GEN';
  END CASE;

  -- 2. Ambil 4 huruf alfabet pertama dari nama toko (uppercase), jika kurang lengkapi dengan 'X'
  v_clean_name := upper(regexp_replace(coalesce(NEW.name, 'TOKO'), '[^A-Za-z]', '', 'g'));
  IF length(v_clean_name) = 0 THEN
    v_clean_name := 'SHOP';
  END IF;
  v_initial := rpad(substr(v_clean_name, 1, 4), 4, 'X');

  -- 3. Nomor urut 3 digit
  v_seq_num := lpad(nextval('public.store_code_seq')::text, 3, '0');

  NEW.id := v_prefix || '-' || v_initial || '-' || v_seq_num;
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. TABEL STORES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.stores (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  business_type TEXT NOT NULL CHECK (business_type IN ('barbershop', 'salon', 'carwash', 'bengkel')),
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  logo_url TEXT,
  default_reminder_days INTEGER NOT NULL DEFAULT 25,
  stamps_for_reward INTEGER NOT NULL DEFAULT 5 CHECK (stamps_for_reward >= 1 AND stamps_for_reward <= 30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_generate_store_id ON public.stores;
CREATE TRIGGER trg_generate_store_id
  BEFORE INSERT ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_store_id();

-- ----------------------------------------------------------------------------
-- 2. TABEL PROFILES (Owner & Admin Kasir)
-- store_id boleh NULL khusus untuk role = 'super_admin' (akses lintas toko)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- store_id = NULL diizinkan untuk super_admin (platform-level admin)
  store_id TEXT REFERENCES public.stores(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('owner', 'staff', 'super_admin')) DEFAULT 'owner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Constraint: non-super_admin wajib punya store_id
  CONSTRAINT profiles_store_required CHECK (
    role = 'super_admin' OR store_id IS NOT NULL
  )
);

-- ----------------------------------------------------------------------------
-- 3. TABEL STAFF (Aset Pegawai / Eksekutor Layanan)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id TEXT NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  nickname TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  joined_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ktp_photo_url TEXT,
  profile_photo_url TEXT,
  specialty TEXT NOT NULL DEFAULT '',
  commission_rate NUMERIC NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. TABEL SERVICES (Katalog Layanan & Preset Kategori)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id TEXT NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'Utama',
  name TEXT NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  stamps_earned INTEGER NOT NULL DEFAULT 1 CHECK (stamps_earned >= 0),
  reminder_days INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. TABEL CUSTOMERS (Pelanggan Lintas Toko & Loyalitas)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.normalize_phone_628(raw_phone TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  digits TEXT;
BEGIN
  digits := regexp_replace(coalesce(raw_phone, ''), '\D', '', 'g');
  IF digits = '' THEN
    RETURN '';
  END IF;
  IF left(digits, 2) = '62' THEN
    RETURN digits;
  END IF;
  IF left(digits, 1) = '0' THEN
    RETURN '62' || substr(digits, 2);
  END IF;
  IF left(digits, 1) = '8' THEN
    RETURN '62' || digits;
  END IF;
  RETURN digits;
END;
$$;

CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id TEXT NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  whatsapp_number TEXT NOT NULL,
  full_name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  asset_note TEXT NOT NULL DEFAULT '',
  stamps_count INTEGER NOT NULL DEFAULT 0 CHECK (stamps_count >= 0),
  total_visits INTEGER NOT NULL DEFAULT 0 CHECK (total_visits >= 0),
  next_reminder_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_customers_store_wa UNIQUE (store_id, whatsapp_number)
);

-- Trigger otomatis normalisasi nomor WA customer ke 628
CREATE OR REPLACE FUNCTION public.trg_normalize_customer_phone()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.whatsapp_number := public.normalize_phone_628(NEW.whatsapp_number);
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_normalize_customer_wa ON public.customers;
CREATE TRIGGER trg_normalize_customer_wa
  BEFORE INSERT OR UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_normalize_customer_phone();

-- ----------------------------------------------------------------------------
-- 6. TABEL VISITS (Transaksi Kunjungan & Uang Tips)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id TEXT NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  service_summary TEXT NOT NULL,
  amount_paid NUMERIC NOT NULL DEFAULT 0,
  tip_amount NUMERIC NOT NULL DEFAULT 0,
  stamps_earned INTEGER NOT NULL DEFAULT 1,
  is_reward_redeemed BOOLEAN NOT NULL DEFAULT FALSE,
  service_note TEXT NOT NULL DEFAULT '',
  photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index Performa Multi-Tenant
CREATE INDEX IF NOT EXISTS idx_profiles_store_id ON public.profiles(store_id);
CREATE INDEX IF NOT EXISTS idx_staff_store_id ON public.staff(store_id);
CREATE INDEX IF NOT EXISTS idx_services_store_id ON public.services(store_id);
CREATE INDEX IF NOT EXISTS idx_customers_store_id ON public.customers(store_id);
CREATE INDEX IF NOT EXISTS idx_customers_next_reminder ON public.customers(store_id, next_reminder_date);
CREATE INDEX IF NOT EXISTS idx_visits_store_created ON public.visits(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_customer_created ON public.visits(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_staff_created ON public.visits(staff_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. HELPER FUNCTIONS OTORISASI TENANT
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_store_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT store_id
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;

-- Policies: stores
DROP POLICY IF EXISTS "stores_select_policy" ON public.stores;
CREATE POLICY "stores_select_policy" ON public.stores
  FOR SELECT TO authenticated
  USING (id = public.get_my_store_id() OR public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "stores_update_policy" ON public.stores;
CREATE POLICY "stores_update_policy" ON public.stores
  FOR UPDATE TO authenticated
  USING (
    (id = public.get_my_store_id() AND public.get_my_role() = 'owner')
    OR public.get_my_role() = 'super_admin'
  )
  WITH CHECK (
    (id = public.get_my_store_id() AND public.get_my_role() = 'owner')
    OR public.get_my_role() = 'super_admin'
  );

DROP POLICY IF EXISTS "stores_insert_policy" ON public.stores;
CREATE POLICY "stores_insert_policy" ON public.stores
  FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "stores_delete_policy" ON public.stores;
CREATE POLICY "stores_delete_policy" ON public.stores
  FOR DELETE TO authenticated
  USING (public.get_my_role() = 'super_admin');

-- Policies: profiles
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR store_id = public.get_my_store_id()
    OR public.get_my_role() = 'super_admin'
  );

DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
CREATE POLICY "profiles_insert_policy" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid() OR public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
CREATE POLICY "profiles_update_policy" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.get_my_role() = 'super_admin')
  WITH CHECK (id = auth.uid() OR public.get_my_role() = 'super_admin');

-- Policies: staff
DROP POLICY IF EXISTS "staff_all_policy" ON public.staff;
CREATE POLICY "staff_all_policy" ON public.staff
  FOR ALL TO authenticated
  USING (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin')
  WITH CHECK (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin');

-- Policies: services
DROP POLICY IF EXISTS "services_all_policy" ON public.services;
CREATE POLICY "services_all_policy" ON public.services
  FOR ALL TO authenticated
  USING (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin')
  WITH CHECK (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin');

-- Policies: customers
DROP POLICY IF EXISTS "customers_all_policy" ON public.customers;
CREATE POLICY "customers_all_policy" ON public.customers
  FOR ALL TO authenticated
  USING (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin')
  WITH CHECK (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin');

-- Policies: visits
DROP POLICY IF EXISTS "visits_all_policy" ON public.visits;
CREATE POLICY "visits_all_policy" ON public.visits
  FOR ALL TO authenticated
  USING (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin')
  WITH CHECK (store_id = public.get_my_store_id() OR public.get_my_role() = 'super_admin');

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE BUCKET: staff-docs (Foto KTP Pegawai)
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('staff-docs', 'staff-docs', false)
ON CONFLICT (id) DO NOTHING;

-- RLS Storage Objects: Hanya role 'owner' di store terkait
DROP POLICY IF EXISTS "staff_docs_owner_select" ON storage.objects;
CREATE POLICY "staff_docs_owner_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'staff-docs'
    AND (
      public.get_my_role() = 'super_admin'
      OR (
        public.get_my_role() = 'owner'
        AND (storage.foldername(name))[1] = public.get_my_store_id()
      )
    )
  );

DROP POLICY IF EXISTS "staff_docs_owner_insert" ON storage.objects;
CREATE POLICY "staff_docs_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'staff-docs'
    AND (
      public.get_my_role() = 'super_admin'
      OR (
        public.get_my_role() = 'owner'
        AND (storage.foldername(name))[1] = public.get_my_store_id()
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 10. ONBOARDING OTOMATIS: Toko, Profile, Staff Awal, & Preset Layanan
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.onboard_new_store(
  p_user_id UUID,
  p_business_type TEXT,
  p_store_name TEXT,
  p_owner_name TEXT,
  p_owner_phone TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_store_id TEXT;
  v_default_reminder INTEGER;
  v_specialty_title TEXT;
  v_store_record public.stores%ROWTYPE;
BEGIN
  -- Tentukan default_reminder_days & specialty awal per segmen
  CASE lower(trim(p_business_type))
    WHEN 'barbershop' THEN
      v_default_reminder := 25;
      v_specialty_title := 'Master Capster / Owner';
    WHEN 'salon' THEN
      v_default_reminder := 30;
      v_specialty_title := 'Senior Stylist / Owner';
    WHEN 'carwash' THEN
      v_default_reminder := 14;
      v_specialty_title := 'Lead Detailer / Owner';
    WHEN 'bengkel' THEN
      v_default_reminder := 60;
      v_specialty_title := 'Kepala Mekanik / Owner';
    ELSE
      v_default_reminder := 25;
      v_specialty_title := 'General Manager';
  END CASE;

  -- 1. Buat Store (ID digenerate otomatis via Trigger [JENIS_3]-[INISIAL_4]-[URUT])
  INSERT INTO public.stores (
    name,
    business_type,
    phone,
    default_reminder_days,
    stamps_for_reward
  ) VALUES (
    trim(p_store_name),
    lower(trim(p_business_type)),
    trim(p_owner_phone),
    v_default_reminder,
    5
  ) RETURNING * INTO v_store_record;

  v_store_id := v_store_record.id;

  -- 2. Buat Profile Owner
  INSERT INTO public.profiles (
    id,
    store_id,
    full_name,
    whatsapp_number,
    role
  ) VALUES (
    p_user_id,
    v_store_id,
    trim(p_owner_name),
    trim(p_owner_phone),
    'owner'
  )
  ON CONFLICT (id) DO UPDATE SET
    store_id = EXCLUDED.store_id,
    full_name = EXCLUDED.full_name,
    whatsapp_number = EXCLUDED.whatsapp_number,
    role = 'owner';

  -- 3. Buat 1 Data Staff Awal (Nama Owner)
  INSERT INTO public.staff (
    store_id,
    full_name,
    nickname,
    whatsapp_number,
    specialty,
    is_active
  ) VALUES (
    v_store_id,
    trim(p_owner_name),
    split_part(trim(p_owner_name), ' ', 1),
    trim(p_owner_phone),
    v_specialty_title,
    TRUE
  );

  -- 4. Masukkan Preset Layanan Awal Sesuai Segmen
  CASE lower(trim(p_business_type))
    WHEN 'barbershop' THEN
      INSERT INTO public.services (store_id, category, name, price, stamps_earned, reminder_days) VALUES
        (v_store_id, 'Potong Rambut', 'Potong Rambut Reguler', 50000, 1, 25),
        (v_store_id, 'Cukur & Grooming', 'Cukur Jenggot & Kumis', 30000, 1, 14),
        (v_store_id, 'Treatment', 'Hair Tonic & Pijat Kepala', 25000, 1, 25),
        (v_store_id, 'Paket', 'Paket Komplit Gentleman', 95000, 2, 25);

    WHEN 'salon' THEN
      INSERT INTO public.services (store_id, category, name, price, stamps_earned, reminder_days) VALUES
        (v_store_id, 'Styling', 'Hair Cut & Blow Dry', 75000, 1, 30),
        (v_store_id, 'Perawatan Rambut', 'Creambath Tradisional', 90000, 1, 21),
        (v_store_id, 'Nail Care', 'Manicure & Pedicure Spa', 120000, 2, 30),
        (v_store_id, 'Coloring', 'Hair Coloring & Treatment', 250000, 3, 45);

    WHEN 'carwash' THEN
      INSERT INTO public.services (store_id, category, name, price, stamps_earned, reminder_days) VALUES
        (v_store_id, 'Cuci Eksterior', 'Cuci Mobil Hidrolik & Salju', 50000, 1, 14),
        (v_store_id, 'Perawatan Kaca', 'Waxing & Pembersih Jamur Kaca', 150000, 2, 30),
        (v_store_id, 'Engine Care', 'Cuci Ruang Mesin (Engine Bay)', 85000, 1, 30),
        (v_store_id, 'Detailing', 'Full Interior & Eksterior Detailing', 350000, 3, 60);

    WHEN 'bengkel' THEN
      INSERT INTO public.services (store_id, category, name, price, stamps_earned, reminder_days) VALUES
        (v_store_id, 'Servis Rutin', 'Ganti Oli & Servis Ringan', 85000, 1, 60),
        (v_store_id, 'Tune Up', 'Tune-up Injeksi & Pembersihan Throttle', 120000, 2, 90),
        (v_store_id, 'Sistem Rem', 'Servis Rem Depan & Belakang', 65000, 1, 60),
        (v_store_id, 'Perawatan Total', 'Overhaul & Servis Komplit Kendaraan', 450000, 4, 180);
  END CASE;

  RETURN jsonb_build_object(
    'success', true,
    'store_id', v_store_id,
    'store_name', v_store_record.name,
    'business_type', v_store_record.business_type
  );
END;
$$;

-- Trigger Otomatis saat registrasi via Supabase Auth jika metadata disertakan
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_biz_type TEXT;
  v_biz_name TEXT;
  v_owner_name TEXT;
  v_owner_phone TEXT;
BEGIN
  v_biz_type := coalesce(NEW.raw_user_meta_data->>'business_type', 'barbershop');
  v_biz_name := coalesce(NEW.raw_user_meta_data->>'business_name', 'Solah Store');
  v_owner_name := coalesce(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  v_owner_phone := coalesce(NEW.raw_user_meta_data->>'whatsapp_number', '');

  -- Jalankan fungsi onboarding
  PERFORM public.onboard_new_store(
    NEW.id,
    v_biz_type,
    v_biz_name,
    v_owner_name,
    v_owner_phone
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 11. DATA SEED DEMO (4 SEGMEN: Barbershop, Salon, Carwash, Bengkel)
-- ----------------------------------------------------------------------------

INSERT INTO public.stores (id, name, business_type, phone, address, default_reminder_days, stamps_for_reward) VALUES
  ('BRB-KLAS-001', 'Klasik Cuts Barber', 'barbershop', '081234567890', 'Jl. Kemang Raya No. 42, Jakarta Selatan', 25, 5),
  ('SLN-CANT-002', 'Cantika Beauty Salon', 'salon', '081298765432', 'Jl. Sukajadi No. 12, Bandung', 30, 5),
  ('CRW-RINJ-003', 'Rinjani Auto Carwash', 'carwash', '081355667788', 'Jl. MT Haryono No. 88, Semarang', 14, 5),
  ('BNK-SOLA-004', 'Solah Motor Garage', 'bengkel', '085611223344', 'Jl. Kaliurang KM 5, Yogyakarta', 60, 5)
ON CONFLICT (id) DO NOTHING;

-- Seed Staff
INSERT INTO public.staff (id, store_id, full_name, nickname, whatsapp_number, specialty) VALUES
  ('11111111-1111-1111-1111-111111111101', 'BRB-KLAS-001', 'Rizky Pratama', 'Rizky', '081234567891', 'Taper Fade & Beard Styling'),
  ('11111111-1111-1111-1111-111111111102', 'BRB-KLAS-001', 'Dimas Aditya', 'Dimas', '081234567892', 'Classic Scissor Cut'),
  ('22222222-2222-2222-2222-222222222201', 'SLN-CANT-002', 'Siti Rahma', 'Siti', '081298765431', 'Coloring & Keratin Treatment'),
  ('33333333-3333-3333-3333-333333333301', 'CRW-RINJ-003', 'Ahmad Dani', 'Ahmad', '081355667781', 'Ceramic Coating & Detailing'),
  ('44444444-4444-4444-4444-444444444401', 'BNK-SOLA-004', 'Wahyu Hidayat', 'Wahyu', '085611223341', 'Spesialis Mesin & Injeksi')
ON CONFLICT (id) DO NOTHING;

-- Seed Services
INSERT INTO public.services (store_id, category, name, price, stamps_earned, reminder_days) VALUES
  ('BRB-KLAS-001', 'Potong Rambut', 'Potong Rambut Reguler', 50000, 1, 25),
  ('BRB-KLAS-001', 'Cukur & Grooming', 'Cukur Jenggot & Kumis', 30000, 1, 14),
  ('BRB-KLAS-001', 'Treatment', 'Hair Tonic & Pijat Kepala', 25000, 1, 25),
  ('BRB-KLAS-001', 'Paket', 'Paket Komplit Gentleman', 95000, 2, 25),

  ('SLN-CANT-002', 'Styling', 'Hair Cut & Blow Dry', 75000, 1, 30),
  ('SLN-CANT-002', 'Perawatan Rambut', 'Creambath Tradisional', 90000, 1, 21),
  ('SLN-CANT-002', 'Nail Care', 'Manicure & Pedicure Spa', 120000, 2, 30),

  ('CRW-RINJ-003', 'Cuci Eksterior', 'Cuci Mobil Hidrolik & Salju', 50000, 1, 14),
  ('CRW-RINJ-003', 'Perawatan Kaca', 'Waxing & Pembersih Jamur Kaca', 150000, 2, 30),
  ('CRW-RINJ-003', 'Detailing', 'Full Interior & Eksterior Detailing', 350000, 3, 60),

  ('BNK-SOLA-004', 'Servis Rutin', 'Ganti Oli & Servis Ringan', 85000, 1, 60),
  ('BNK-SOLA-004', 'Tune Up', 'Tune-up Injeksi & Pembersihan Throttle', 120000, 2, 90),
  ('BNK-SOLA-004', 'Sistem Rem', 'Servis Rem Depan & Belakang', 65000, 1, 60)
ON CONFLICT DO NOTHING;

-- Seed Customers
INSERT INTO public.customers (id, store_id, whatsapp_number, full_name, asset_note, stamps_count, total_visits, next_reminder_date) VALUES
  ('11111111-cccc-1111-1111-111111111101', 'BRB-KLAS-001', '6281234567890', 'Andi Pratama', 'Samping taper fade 1mm, atas gunting tipis', 3, 8, CURRENT_DATE - INTERVAL '3 days'),
  ('11111111-cccc-1111-1111-111111111102', 'BRB-KLAS-001', '6281298765432', 'Reza Mahendra', 'Mid skin fade 0.5mm, atas textured crop', 5, 10, CURRENT_DATE + INTERVAL '10 days'),
  ('33333333-cccc-3333-3333-333333333301', 'CRW-RINJ-003', '6281355667788', 'Hendra Kusuma', 'B 1234 SOL - Honda CR-V Hitam', 4, 6, CURRENT_DATE - INTERVAL '1 days'),
  ('44444444-cccc-4444-4444-444444444401', 'BNK-SOLA-004', '6285611223344', 'Budi Santoso', 'D 5678 ONE - Vario 160 (KM 12.500)', 2, 4, CURRENT_DATE - INTERVAL '5 days')
ON CONFLICT (store_id, whatsapp_number) DO NOTHING;

GRANT EXECUTE ON FUNCTION public.onboard_new_store(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated, anon;
