-- Run this in Supabase Dashboard > SQL Editor for your existing project.
-- Phase 1 schema: practitioner profiles and private patient records.
create table if not exists public.practitioner_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  age smallint check (age is null or age between 0 and 125),
  sex text check (sex is null or sex in ('Female','Male','Other')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists patients_created_by_idx on public.patients(created_by);

-- Explicit Data API privileges; row-level security below still limits each practitioner to their own rows.
grant select, insert, update on public.practitioner_profiles to authenticated;
grant select, insert, update, delete on public.patients to authenticated;
alter table public.practitioner_profiles enable row level security;
alter table public.patients enable row level security;

drop policy if exists "Practitioners can view own profile" on public.practitioner_profiles;
create policy "Practitioners can view own profile" on public.practitioner_profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "Practitioners can insert own profile" on public.practitioner_profiles;
create policy "Practitioners can insert own profile" on public.practitioner_profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Practitioners can update own profile" on public.practitioner_profiles;
create policy "Practitioners can update own profile" on public.practitioner_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Practitioners can view own patients" on public.patients;
create policy "Practitioners can view own patients" on public.patients for select to authenticated using (auth.uid() = created_by);
drop policy if exists "Practitioners can insert own patients" on public.patients;
create policy "Practitioners can insert own patients" on public.patients for insert to authenticated with check (auth.uid() = created_by);
drop policy if exists "Practitioners can update own patients" on public.patients;
create policy "Practitioners can update own patients" on public.patients for update to authenticated using (auth.uid() = created_by) with check (auth.uid() = created_by);
drop policy if exists "Practitioners can delete own patients" on public.patients;
create policy "Practitioners can delete own patients" on public.patients for delete to authenticated using (auth.uid() = created_by);
