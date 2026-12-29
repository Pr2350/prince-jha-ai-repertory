'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BookOpen, Search, CheckCircle2, Save, AlertCircle } from 'lucide-react';

type Symptom = { id: string; symptom_text: string; category: string };
type Rubric = {
  id: string;
  repertory_name: string;
  edition: string | null;
  section: string | null;
  rubric_path: string;
  rubric_text: string;
  source_reference: string;
};

export default function RubricMapping({ caseId }: { caseId: string }) {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [terms, setTerms] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, Rubric[]>>({});
  const [chosen, setChosen] = useState<Record<string, Rubric>>({});
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setMessage('Database connection is unavailable.'); setLoading(false); return; }
      const { data, error } = await supabase
        .from('symptom_entries')
        .select('id,symptom_text,category')
        .eq('case_id', caseId)
        .eq('review_status', 'reviewed')
        .order('created_at', { ascending: true });
      if (!active) return;
      if (error) setMessage('Could not load reviewed symptoms: ' + error.message);
      else setSymptoms(data ?? []);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [caseId]);

  async function searchRubrics(symptomId: string) {
    const term = (terms[symptomId] ?? '').trim();
    if (!supabase || term.length < 2) { setMessage('Enter at least two letters to search.'); return; }
    setSearching(symptomId);
    setMessage('');
    const pattern = '%' + term.replace(/[%_]/g, '') + '%';
    const [byText, byPath] = await Promise.all([
      supabase.from('repertory_rubrics')
        .select('id,repertory_name,edition,section,rubric_path,rubric_text,source_reference')
        .eq('is_verified', true).ilike('rubric_text', pattern).limit(12),
      supabase.from('repertory_rubrics')
        .select('id,repertory_name,edition,section,rubric_path,rubric_text,source_reference')
        .eq('is_verified', true).ilike('rubric_path', pattern).limit(12)
    ]);
    setSearching(null);
    if (byText.error || byPath.error) {
      setMessage('Rubric search failed: ' + (byText.error?.message || byPath.error?.message));
      return;
    }
    const merged = [...(byText.data ?? []), ...(byPath.data ?? [])] as Rubric[];
    const unique = Array.from(new Map(merged.map(item => [item.id, item])).values()).slice(0, 15);
    setResults(current => ({ ...current, [symptomId]: unique }));
    if (!unique.length) setMessage('No verified rubric matches found. Try a shorter or more exact term, or import a verified repertory dataset.');
  }

  function choose(symptomId: string, rubric: Rubric) {
    setChosen(current => ({ ...current, [symptomId]: rubric }));
    setMessage('Rubric selected for practitioner review. Save your selections when ready.');
  }

  async function saveSelections() {
    if (!supabase) { setMessage('Database connection is unavailable.'); return; }
    const entries = Object.entries(chosen);
    if (!entries.length) { setMessage('Select at least one rubric first.'); return; }
    setSaving(true);
    const payload = entries.map(([symptom_entry_id, rubric]) => ({
      case_id: caseId,
      symptom_entry_id,
      rubric_id: rubric.id,
      review_status: 'approved'
    }));
    const { error } = await supabase.from('case_rubric_selections')
      .upsert(payload, { onConflict: 'symptom_entry_id,rubric_id', ignoreDuplicates: true });
    setSaving(false);
    if (error) { setMessage('Could not save rubric selections: ' + error.message); return; }
    setMessage(entries.length + ' rubric selection(s) saved for this case.');
  }

  if (loading) return <section className="case-section rubric-panel"><p className="muted">Loading reviewed symptoms…</p></section>;

  return <section className="case-section rubric-panel">
    <div>
      <p className="eyebrow">PHASE 4 · REPERTORY MAPPING</p>
      <h2><BookOpen size={18}/> Search verified repertory rubrics</h2>
      <p className="muted">Search the imported rubric library using words from each reviewed symptom. Confirm every match yourself.</p>
    </div>
    <div className="rubric-notice"><AlertCircle size={16}/> Only verified database entries are searchable. An empty result means the matching repertory data may not yet be imported.</div>
    {symptoms.length === 0 ? <p className="muted">No reviewed symptoms were found for this case.</p> : symptoms.map(symptom => (
      <div className="rubric-symptom" key={symptom.id}>
        <div className="rubric-symptom-heading"><b>{symptom.symptom_text}</b><span>{symptom.category}</span></div>
        <div className="rubric-search-row">
          <input value={terms[symptom.id] ?? ''} onChange={e => setTerms(current => ({ ...current, [symptom.id]: e.target.value }))} placeholder="Search rubric words…" aria-label={'Search rubric for ' + symptom.symptom_text}/>
          <button type="button" className="primary" onClick={() => searchRubrics(symptom.id)} disabled={searching === symptom.id}><Search size={15}/>{searching === symptom.id ? 'Searching…' : 'Search'}</button>
        </div>
        {(results[symptom.id] ?? []).map(rubric => (
          <div className={'rubric-result ' + (chosen[symptom.id]?.id === rubric.id ? 'selected' : '')} key={rubric.id}>
            <div><b>{rubric.rubric_text}</b><p>{rubric.rubric_path}</p><small>{rubric.repertory_name}{rubric.edition ? ' · ' + rubric.edition : ''}{rubric.section ? ' · ' + rubric.section : ''}</small><small className="rubric-source">Source: {rubric.source_reference}</small></div>
            <button type="button" className="text-button" onClick={() => choose(symptom.id, rubric)}>{chosen[symptom.id]?.id === rubric.id ? 'Selected' : 'Select'}</button>
          </div>
        ))}
        {chosen[symptom.id] && <p className="case-success"><CheckCircle2 size={15}/> Selected: {chosen[symptom.id].rubric_text}</p>}
      </div>
    ))}
    <button type="button" className="primary" onClick={saveSelections} disabled={saving || Object.keys(chosen).length === 0}><Save size={16}/>{saving ? 'Saving selections…' : 'Save selected rubrics'}</button>
    {message && <p className={message.includes('saved') || message.includes('Selected') ? 'case-success' : 'feedback'}>{message}</p>}
  </section>;
}
