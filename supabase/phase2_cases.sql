-- Phase 2: structured case-taking records.
-- Run once in Supabase SQL Editor after Phase 1.
create table if not exists public.case_records (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  chief_complaint text not null check (char_length(chief_complaint) between 1 and 5000),
  duration text,
  location text,
  sensation text,
  aggravation text,
  amelioration text,
  concomitants text,
  mental_generals text,
  physical_generals text,
  past_history text,
  family_history text,
  other_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists case_records_created_by_idx on public.case_records(created_by);
create index if not exists case_records_patient_id_idx on public.case_records(patient_id);
grant select, insert, update, delete on public.case_records to authenticated;
alter table public.case_records enable row level security;
drop policy if exists "Practitioners can view own cases" on public.case_records;
create policy "Practitioners can view own cases" on public.case_records for select to authenticated using (auth.uid() = created_by);
drop policy if exists "Practitioners can insert own cases" on public.case_records;
create policy "Practitioners can insert own cases" on public.case_records for insert to authenticated with check (auth.uid() = created_by and exists (select 1 from public.patients p where p.id = patient_id and p.created_by = auth.uid()));
drop policy if exists "Practitioners can update own cases" on public.case_records;
create policy "Practitioners can update own cases" on public.case_records for update to authenticated using (auth.uid() = created_by) with check (auth.uid() = created_by and exists (select 1 from public.patients p where p.id = patient_id and p.created_by = auth.uid()));
drop policy if exists "Practitioners can delete own cases" on public.case_records;
create policy "Practitioners can delete own cases" on public.case_records for delete to authenticated using (auth.uid() = created_by);
