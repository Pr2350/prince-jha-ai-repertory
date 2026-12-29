-- Phase 4: verified repertory rubric library and practitioner-reviewed case mappings.
-- Import only public-domain or properly licensed repertory data with traceable source references.

create table if not exists public.repertory_rubrics (
  id uuid primary key default gen_random_uuid(),
  repertory_name text not null,
  edition text,
  section text,
  rubric_path text not null,
  rubric_text text not null check (char_length(rubric_text) between 1 and 500),
  source_reference text not null,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists repertory_rubrics_text_idx
  on public.repertory_rubrics using gin (to_tsvector('simple', rubric_text));
create index if not exists repertory_rubrics_path_idx
  on public.repertory_rubrics using gin (to_tsvector('simple', rubric_path));

grant select on public.repertory_rubrics to authenticated;
alter table public.repertory_rubrics enable row level security;
drop policy if exists "Authenticated users can read verified repertory rubrics" on public.repertory_rubrics;
create policy "Authenticated users can read verified repertory rubrics"
  on public.repertory_rubrics for select to authenticated
  using (is_verified = true);

create table if not exists public.case_rubric_selections (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.case_records(id) on delete cascade,
  symptom_entry_id uuid not null references public.symptom_entries(id) on delete cascade,
  rubric_id uuid not null references public.repertory_rubrics(id) on delete restrict,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  review_status text not null default 'approved'
    check (review_status in ('suggested','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (symptom_entry_id, rubric_id)
);

create index if not exists case_rubric_selections_case_idx
  on public.case_rubric_selections(case_id);
create index if not exists case_rubric_selections_owner_idx
  on public.case_rubric_selections(created_by);

grant select, insert, update, delete on public.case_rubric_selections to authenticated;
alter table public.case_rubric_selections enable row level security;

drop policy if exists "Practitioners can view own rubric selections" on public.case_rubric_selections;
create policy "Practitioners can view own rubric selections"
  on public.case_rubric_selections for select to authenticated
  using (auth.uid() = created_by);

drop policy if exists "Practitioners can insert own rubric selections" on public.case_rubric_selections;
create policy "Practitioners can insert own rubric selections"
  on public.case_rubric_selections for insert to authenticated
  with check (
    auth.uid() = created_by
    and exists (
      select 1 from public.case_records c
      where c.id = case_id and c.created_by = auth.uid()
    )
    and exists (
      select 1 from public.symptom_entries s
      where s.id = symptom_entry_id and s.case_id = case_rubric_selections.case_id
        and s.created_by = auth.uid() and s.review_status = 'reviewed'
    )
    and exists (
      select 1 from public.repertory_rubrics r
      where r.id = rubric_id and r.is_verified = true
    )
  );

drop policy if exists "Practitioners can update own rubric selections" on public.case_rubric_selections;
create policy "Practitioners can update own rubric selections"
  on public.case_rubric_selections for update to authenticated
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

drop policy if exists "Practitioners can delete own rubric selections" on public.case_rubric_selections;
create policy "Practitioners can delete own rubric selections"
  on public.case_rubric_selections for delete to authenticated
  using (auth.uid() = created_by);
