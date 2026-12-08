-- ============================================================================
-- Informia — Esquema PostgreSQL para Supabase (con Row Level Security)
-- Ejecutar en el SQL Editor de Supabase al crear el proyecto.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper para actualizar updated_at automáticamente
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Perfiles de Profesionales
-- ----------------------------------------------------------------------------
create table if not exists public.professional_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  title text not null default 'Lic. en Psicopedagogía',
  license_info text not null default '',
  clinic_header text not null default '',
  contact_email text not null default '',
  phone text not null default '',
  signature_path text,
  style_examples jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_professional_profiles_updated_at on public.professional_profiles;
create trigger trg_professional_profiles_updated_at
  before update on public.professional_profiles
  for each row execute function public.set_updated_at();

-- Crea perfil vacío automáticamente cuando se registra un usuario nuevo
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.professional_profiles (id, full_name, contact_email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Pacientes
-- ----------------------------------------------------------------------------
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  birth_date date not null,
  gender text not null default 'X' check (gender in ('M', 'F', 'X')),
  school_name text,
  education_level text not null default '',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_patients_owner on public.patients(owner_id);

drop trigger if exists trg_patients_updated_at on public.patients;
create trigger trg_patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Catálogo de Tests (plantillas personalizadas opcionales)
-- ----------------------------------------------------------------------------
create table if not exists public.test_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  code text not null,
  name text not null,
  short_name text not null,
  category text not null,
  schema jsonb not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  unique (owner_id, code)
);

-- ----------------------------------------------------------------------------
-- 4. Informes Psicopedagógicos
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  previous_report_id uuid references public.reports(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'review', 'final')),
  report_title text not null default 'INFORME PSICOPEDAGÓGICO (PERFIL NEUROCOGNITIVO)',
  evaluation_date date not null default current_date,
  age_at_evaluation text not null default '',
  education_snapshot text not null default '',
  referral_source text not null default '',
  reason_for_consultation text not null default '',
  attitude_during_eval text not null default '',
  clinical_perception jsonb not null default '{
    "hypotheses": "",
    "diagnosis_mode": "presumptive",
    "diagnostic_impression": "",
    "diagnostic_codes": [],
    "needs_cud": false,
    "needs_mai": false,
    "needs_at": false,
    "key_family_notes": "",
    "key_school_notes": "",
    "referrals": []
  }'::jsonb,
  generated_sections jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reports_owner on public.reports(owner_id);
create index if not exists idx_reports_patient on public.reports(patient_id);

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Resultados de Tests por Informe
-- ----------------------------------------------------------------------------
create table if not exists public.report_test_results (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  report_id uuid not null references public.reports(id) on delete cascade,
  template_code text not null,
  variant text,
  display_order integer not null default 0,
  raw_scores jsonb not null default '{}'::jsonb,
  computed_analysis jsonb not null default '{}'::jsonb,
  behavioral_observation text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_test_results_report on public.report_test_results(report_id);

drop trigger if exists trg_test_results_updated_at on public.report_test_results;
create trigger trg_test_results_updated_at
  before update on public.report_test_results
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.professional_profiles enable row level security;
alter table public.patients enable row level security;
alter table public.test_templates enable row level security;
alter table public.reports enable row level security;
alter table public.report_test_results enable row level security;

-- professional_profiles
create policy "profiles_select_own" on public.professional_profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.professional_profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.professional_profiles
  for update using (auth.uid() = id);

-- patients
create policy "patients_all_own" on public.patients
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- test_templates (globales + propias)
create policy "templates_select_global_or_own" on public.test_templates
  for select using (owner_id is null or auth.uid() = owner_id);
create policy "templates_write_own" on public.test_templates
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- reports
create policy "reports_all_own" on public.reports
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- report_test_results
create policy "test_results_all_own" on public.report_test_results
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- ----------------------------------------------------------------------------
-- 7. Bucket de Storage para firmas profesionales (privado por carpeta = uid)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('signatures', 'signatures', false)
on conflict (id) do nothing;

create policy "signatures_select_own" on storage.objects
  for select using (
    bucket_id = 'signatures'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "signatures_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'signatures'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "signatures_update_own" on storage.objects
  for update using (
    bucket_id = 'signatures'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "signatures_delete_own" on storage.objects
  for delete using (
    bucket_id = 'signatures'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
