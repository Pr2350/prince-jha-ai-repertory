-- Phase 5: complete repertorisation data model.
-- Rubrics and remedy-grade relationships are separate. Never expose unverified source transcriptions.
-- Import only public-domain or properly licensed source data and verify every grade against the cited edition.

create table if not exists public.repertory_remedies (
  id uuid primary key default gen_random_uuid(),
  repertory_name text not null,
  edition text not null,
  remedy_name text not null,
  remedy_abbreviation text not null,
  source_reference text not null,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (repertory_name, edition, remedy_abbreviation)
);

create table if not exists public.repertory_remedy_grades (
  id uuid primary key default gen_random_uuid(),
  rubric_id uuid not null references public.repertory_rubrics(id) on delete cascade,
  remedy_id uuid not null references public.repertory_remedies(id) on delete restrict,
  grade smallint not null check (grade between 1 and 3),
  source_reference text not null,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (rubric_id, remedy_id)
);

create index if not exists repertory_remedy_grades_rubric_idx
  on public.repertory_remedy_grades(rubric_id);
create index if not exists repertory_remedy_grades_remedy_idx
  on public.repertory_remedy_grades(remedy_id);

alter table public.repertory_remedies enable row level security;
alter table public.repertory_remedy_grades enable row level security;

grant select on public.repertory_remedies to authenticated;
grant select on public.repertory_remedy_grades to authenticated;

drop policy if exists "Authenticated users can read verified repertory remedies" on public.repertory_remedies;
create policy "Authenticated users can read verified repertory remedies"
  on public.repertory_remedies for select to authenticated
  using (is_verified = true);

drop policy if exists "Authenticated users can read verified remedy grades" on public.repertory_remedy_grades;
create policy "Authenticated users can read verified remedy grades"
  on public.repertory_remedy_grades for select to authenticated
  using (
    is_verified = true
    and exists (
      select 1 from public.repertory_rubrics r
      where r.id = rubric_id and r.is_verified = true
    )
    and exists (
      select 1 from public.repertory_remedies m
      where m.id = remedy_id and m.is_verified = true
    )
  );

-- Each calculation is saved with the exact approved rubric set used.
create table if not exists public.case_repertorisation_runs (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.case_records(id) on delete cascade,
  repertory_name text not null,
  edition text not null,
  scoring_method text not null default 'kent_grade_sum',
  status text not null default 'draft'
    check (status in ('draft','calculated','reviewed','superseded')),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.case_repertorisation_run_rubrics (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.case_repertorisation_runs(id) on delete cascade,
  case_rubric_selection_id uuid not null references public.case_rubric_selections(id) on delete restrict,
  weight numeric(6,2) not null default 1 check (weight > 0),
  unique (run_id, case_rubric_selection_id)
);

create table if not exists public.case_repertorisation_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.case_repertorisation_runs(id) on delete cascade,
  remedy_id uuid not null references public.repertory_remedies(id) on delete restrict,
  total_score numeric(12,2) not null default 0,
  rubric_coverage integer not null default 0 check (rubric_coverage >= 0),
  total_rubrics integer not null default 0 check (total_rubrics >= 0),
  rank integer check (rank > 0),
  calculation_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (run_id, remedy_id)
);

create index if not exists case_repertorisation_runs_case_idx
  on public.case_repertorisation_runs(case_id);
create index if not exists case_repertorisation_results_run_rank_idx
  on public.case_repertorisation_results(run_id, rank);

alter table public.case_repertorisation_runs enable row level security;
alter table public.case_repertorisation_run_rubrics enable row level security;
alter table public.case_repertorisation_results enable row level security;

grant select, insert, update, delete on public.case_repertorisation_runs to authenticated;
grant select, insert, update, delete on public.case_repertorisation_run_rubrics to authenticated;
grant select, insert, update, delete on public.case_repertorisation_results to authenticated;

drop policy if exists "Practitioners manage own repertorisation runs" on public.case_repertorisation_runs;
create policy "Practitioners manage own repertorisation runs"
  on public.case_repertorisation_runs for all to authenticated
  using (
    auth.uid() = created_by
    and exists (
      select 1 from public.case_records c
      where c.id = case_id and c.created_by = auth.uid()
    )
  )
  with check (
    auth.uid() = created_by
    and exists (
      select 1 from public.case_records c
      where c.id = case_id and c.created_by = auth.uid()
    )
  );

drop policy if exists "Practitioners manage own run rubrics" on public.case_repertorisation_run_rubrics;
create policy "Practitioners manage own run rubrics"
  on public.case_repertorisation_run_rubrics for all to authenticated
  using (
    exists (
      select 1 from public.case_repertorisation_runs run
      where run.id = run_id and run.created_by = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.case_repertorisation_runs run
      join public.case_rubric_selections s
        on s.id = case_rubric_selection_id and s.case_id = run.case_id
      where run.id = run_id and run.created_by = auth.uid()
        and s.created_by = auth.uid() and s.review_status = 'approved'
    )
  );

drop policy if exists "Practitioners manage own repertorisation results" on public.case_repertorisation_results;
create policy "Practitioners manage own repertorisation results"
  on public.case_repertorisation_results for all to authenticated
  using (
    exists (
      select 1 from public.case_repertorisation_runs run
      where run.id = run_id and run.created_by = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.case_repertorisation_runs run
      where run.id = run_id and run.created_by = auth.uid()
    )
  );

-- NOTE: This migration creates the data structure only. It does not import grades,
-- assert that OCR is accurate, or calculate rankings. The scoring engine must only
-- use verified rubric-grade rows and must record its calculation method and inputs.
