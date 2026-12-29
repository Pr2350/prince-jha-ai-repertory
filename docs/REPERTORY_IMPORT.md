# Repertory data import workflow

## Approved starting sources

1. J. T. Kent, *Repertory of the Homoeopathic Materia Medica*, 1897–1899, two volumes, Wellcome Collection Public Domain Mark: https://wellcomecollection.org/works/aguw48nw
2. C. M. F. von Boenninghausen / C. M. Boger, *Boenninghausen's Characteristics and Repertory*, 1905, Wellcome Collection Public Domain Mark: https://wellcomecollection.org/works/mtw7nxyz

Retain the exact edition and source citation. Do not import modern editions, modern repertory databases, or scraped datasets unless their licence expressly permits reuse. A public-domain scan does not make every later transcription or edition public domain.

## CSV format

Use `data/kent-rubrics-template.csv`. Required columns:

- `repertory_name`: e.g. Kent's Repertory
- `edition`: exact publication/edition
- `section`: chapter name
- `rubric_path`: complete hierarchy, e.g. `HEAD > PAIN > throbbing`
- `rubric_text`: exact rubric/subrubric wording from the source
- `source_reference`: stable source URL plus printed page and/or scan page

One row per searchable rubric/subrubric. Do not invent remedies or grades; those need a separately designed, source-traceable data model.

## Import

1. Add a private service-role key to the local `.env.local` as `SUPABASE_SERVICE_ROLE_KEY=...`. Do not prefix it with `NEXT_PUBLIC_`, paste it into chat, commit it, or put it in browser code. Keep `.env.local` out of Git.
2. Put the completed CSV at `data/kent-rubrics.csv`.
3. Run:
   `node --env-file=.env.local scripts/import-repertory.mjs data/kent-rubrics.csv`
4. Imported rows are deliberately `is_verified=false`; the search UI will not show them.
5. A qualified reviewer must compare each row to the cited original scan. Only then mark the reviewed rows verified in Supabase. Do not bulk-verify OCR output.

The importer requires an already-applied Phase 4 schema. It inserts in batches of 200. Re-running the same CSV can create duplicates; do not rerun an import unless you have first checked and cleaned up the prior batch.

## Quality and clinical safeguards

- Keep original spelling, punctuation, hierarchy, remedy abbreviations and grade marks.
- Record OCR uncertainty; never silently guess illegible text.
- Keep source page references on every entry.
- Separate rubrics from remedy-grade relationships; preserve the original grade scale.
- Search results are reference material for practitioner review, not diagnosis or automatic prescribing.
