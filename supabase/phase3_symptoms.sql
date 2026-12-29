-- Phase 3: symptom extraction drafts reviewed by the practitioner.
create table if not exists public.symptom_entries (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.case_records(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  symptom_text text not null check (char_length(symptom_text) between 1 and 2000),
  category text not null check (category in ('Mental general','Physical general','Particular','Modality','Concomitant','Other')),
  source_field text not null,
  review_status text not null default 'reviewed' check (review_status in ('draft','reviewed','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists symptom_entries_case_id_idx on public.symptom_entries(case_id);
create index if not exists symptom_entries_created_by_idx on public.symptom_entries(created_by);
grant select, insert, update, delete on public.symptom_entries to authenticated;
alter table public.symptom_entries enable row level security;
drop policy if exists "Practitioners can view own symptom entries" on public.symptom_entries;
create policy "Practitioners can view own symptom entries" on public.symptom_entries for select to authenticated using (auth.uid() = created_by);
drop policy if exists "Practitioners can insert own symptom entries" on public.symptom_entries;
create policy "Practitioners can insert own symptom entries" on public.symptom_entries for insert to authenticated with check (
  auth.uid() = created_by and exists (
    select 1 from public.case_records c
    where c.id = case_id and c.patient_id = symptom_entries.patient_id and c.created_by = auth.uid()
  )
);
drop policy if exists "Practitioners can update own symptom entries" on public.symptom_entries;
create policy "Practitioners can update own symptom entries" on public.symptom_entries for update to authenticated using (auth.uid() = created_by) with check (auth.uid() = created_by);
drop policy if exists "Practitioners can delete own symptom entries" on public.symptom_entries;
create policy "Practitioners can delete own symptom entries" on public.symptom_entries for delete to authenticated using (auth.uid() = created_by);
