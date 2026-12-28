-- Consultorios compartidos (generales para todos los profesionales autenticados)
create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text not null unique,
  address text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_clinics_name on public.clinics(name);

drop trigger if exists trg_clinics_updated_at on public.clinics;
create trigger trg_clinics_updated_at
  before update on public.clinics
  for each row execute function public.set_updated_at();

alter table public.clinics enable row level security;

drop policy if exists "clinics_select_authenticated" on public.clinics;
create policy "clinics_select_authenticated" on public.clinics
  for select to authenticated using (true);

drop policy if exists "clinics_insert_authenticated" on public.clinics;
create policy "clinics_insert_authenticated" on public.clinics
  for insert to authenticated with check (true);

drop policy if exists "clinics_update_authenticated" on public.clinics;
create policy "clinics_update_authenticated" on public.clinics
  for update to authenticated using (true) with check (true);
