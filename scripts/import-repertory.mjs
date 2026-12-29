import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const input = process.argv[2];
if (!input) {
  console.error('Usage: node --env-file=.env.local scripts/import-repertory.mjs data/kent-rubrics.csv');
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Add the service-role key to .env.local WITHOUT a NEXT_PUBLIC_ prefix. Never expose it in browser code or commit it.');
  process.exit(1);
}
if (!fs.existsSync(input)) {
  console.error('CSV file not found:', input);
  process.exit(1);
}

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field.replace(/\r$/, '')); if (row.some(v => v.trim())) rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  row.push(field.replace(/\r$/, ''));
  if (row.some(v => v.trim())) rows.push(row);
  if (!rows.length) throw new Error('CSV is empty.');
  const headers = rows.shift().map(h => h.trim());
  return rows.map((values, index) => Object.fromEntries(headers.map((h, i) => [h, (values[i] ?? '').trim()])));
}

const required = ['repertory_name','edition','section','rubric_path','rubric_text','source_reference'];
const rows = parseCSV(fs.readFileSync(input, 'utf8'));
for (const name of required) {
  if (!Object.hasOwn(rows[0], name)) throw new Error('CSV missing required column: ' + name);
}
const records = rows.map((r, i) => {
  for (const key of required) if (!r[key]) throw new Error('Row ' + (i + 2) + ' has an empty ' + key);
  if (r.rubric_text.length > 500) throw new Error('Row ' + (i + 2) + ': rubric_text exceeds 500 characters.');
  return {
    repertory_name: r.repertory_name,
    edition: r.edition,
    section: r.section,
    rubric_path: r.rubric_path,
    rubric_text: r.rubric_text,
    source_reference: r.source_reference,
    // Imports remain hidden from search until a human checks them against the cited source.
    is_verified: false
  };
});
if (!records.length) throw new Error('No data rows found.');
const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
let imported = 0;
for (let i = 0; i < records.length; i += 200) {
  const batch = records.slice(i, i + 200);
  const { error } = await supabase.from('repertory_rubrics').insert(batch);
  if (error) {
    console.error('Import stopped at row', i + 1, ':', error.message);
    process.exit(1);
  }
  imported += batch.length;
  console.log('Imported', imported, 'of', records.length, '(unverified; not yet searchable)');
}
console.log('Import complete. Review every entry against its original source before marking it verified.');
