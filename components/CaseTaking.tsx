'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ClipboardList, Save, CheckCircle2, Sparkles, Plus, Trash2 } from 'lucide-react';
import RubricMapping from '@/components/RubricMapping';

type Patient = { id: string; full_name: string; age: number | null; sex: string | null; created_at: string };
type Category = 'Mental general' | 'Physical general' | 'Particular' | 'Modality' | 'Concomitant' | 'Other';
type Draft = { id: string; text: string; category: Category; source: string };

const categories: Category[] = ['Mental general', 'Physical general', 'Particular', 'Modality', 'Concomitant', 'Other'];

function splitPhrases(value: string): string[] {
  return value.split(/\n|;|(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
}

export default function CaseTaking({ patients, userId }: { patients: Patient[]; userId: string }) {
  const [patientId, setPatientId] = useState('');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [duration, setDuration] = useState('');
  const [location, setLocation] = useState('');
  const [sensation, setSensation] = useState('');
  const [aggravation, setAggravation] = useState('');
  const [amelioration, setAmelioration] = useState('');
  const [concomitants, setConcomitants] = useState('');
  const [mentalGenerals, setMentalGenerals] = useState('');
  const [physicalGenerals, setPhysicalGenerals] = useState('');
  const [pastHistory, setPastHistory] = useState('');
  const [familyHistory, setFamilyHistory] = useState('');
  const [otherNotes, setOtherNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const [savedCaseId, setSavedCaseId] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [symptomsSaved, setSymptomsSaved] = useState(false);
  const [savingSymptoms, setSavingSymptoms] = useState(false);

  async function saveCase(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setSaved(false);
    if (!supabase) { setMessage('Database connection is unavailable.'); return; }
    if (!patientId) { setMessage('Please select a patient first.'); return; }
    if (!chiefComplaint.trim()) { setMessage('Please enter the chief complaint.'); return; }
    setSaving(true);
    const { data, error } = await supabase.from('case_records').insert({
      created_by: userId, patient_id: patientId, chief_complaint: chiefComplaint.trim(),
      duration: duration.trim() || null, location: location.trim() || null,
      sensation: sensation.trim() || null, aggravation: aggravation.trim() || null,
      amelioration: amelioration.trim() || null, concomitants: concomitants.trim() || null,
      mental_generals: mentalGenerals.trim() || null, physical_generals: physicalGenerals.trim() || null,
      past_history: pastHistory.trim() || null, family_history: familyHistory.trim() || null,
      other_notes: otherNotes.trim() || null
    }).select('id').single();
    setSaving(false);
    if (error || !data) { setMessage('Could not save case: ' + (error?.message || 'No case ID returned')); return; }
    setSavedCaseId(data.id);
    setSaved(true);
    setMessage('Case record saved. You can now extract and review symptom drafts.');
  }

  function extractSymptoms() {
    const sources: { label: string; value: string; category: Category }[] = [
      { label: 'Chief complaint', value: chiefComplaint, category: 'Particular' },
      { label: 'Location / extension', value: location, category: 'Particular' },
      { label: 'Sensation / character', value: sensation, category: 'Particular' },
      { label: 'Aggravation', value: aggravation, category: 'Modality' },
      { label: 'Amelioration', value: amelioration, category: 'Modality' },
      { label: 'Concomitants', value: concomitants, category: 'Concomitant' },
      { label: 'Mental generals', value: mentalGenerals, category: 'Mental general' },
      { label: 'Physical generals', value: physicalGenerals, category: 'Physical general' }
    ];
    const next: Draft[] = sources.flatMap(source => splitPhrases(source.value).map((text, index) => ({
      id: source.label + '-' + index + '-' + text.slice(0, 12), text, category: source.category, source: source.label
    })));
    setDrafts(next);
    setSymptomsSaved(false);
    setMessage(next.length ? 'Review each extracted phrase. You can edit its wording or category.' : 'No symptom text found. Add symptom details to the form first.');
  }

  function updateDraft(id: string, patch: Partial<Draft>) {
    setDrafts(current => current.map(item => item.id === id ? { ...item, ...patch } : item));
    setSymptomsSaved(false);
  }

  async function saveSymptoms() {
    if (!supabase || !savedCaseId) { setMessage('Save the case record first.'); return; }
    const clean = drafts.filter(item => item.text.trim());
    if (!clean.length) { setMessage('There are no symptom drafts to save.'); return; }
    setSavingSymptoms(true);
    const { error } = await supabase.from('symptom_entries').insert(clean.map(item => ({
      case_id: savedCaseId, patient_id: patientId, created_by: userId,
      symptom_text: item.text.trim(), category: item.category, source_field: item.source,
      review_status: 'reviewed'
    })));
    setSavingSymptoms(false);
    if (error) { setMessage('Could not save symptoms: ' + error.message); return; }
    setSymptomsSaved(true);
    setMessage(clean.length + ' reviewed symptom entries saved successfully.');
  }

  const field = (label: string, value: string, setter: (v: string) => void, placeholder: string) => (
    <label className="case-field">{label}<textarea value={value} onChange={e => setter(e.target.value)} placeholder={placeholder} rows={3} /></label>
  );

  return <div className="case-page">
    <div className="page-heading"><div><p className="eyebrow">PHASE 2 · STRUCTURED CASE-TAKING</p><h1>New clinical case</h1><p className="muted">Record the patient's story in structured sections. Review all entries for accuracy.</p></div></div>
    {patients.length === 0 ? <div className="empty-state"><h3>Create a patient record first</h3><p>Open Patients and add a patient before starting a case.</p></div> :
    <form className="case-form" onSubmit={saveCase}>
      <section className="case-section"><h2><ClipboardList size={18}/> Patient & chief complaint</h2>
        <label className="case-field">Select patient<select required value={patientId} onChange={e => {setPatientId(e.target.value);setSavedCaseId('');setDrafts([]);setSymptomsSaved(false);}}><option value="">Choose a patient…</option>{patients.map(p => <option key={p.id} value={p.id}>{p.full_name}{p.age !== null ? ' · ' + p.age + ' years' : ''}</option>)}</select></label>
        {field('Chief complaint *', chiefComplaint, setChiefComplaint, 'Describe the main problem in the patient’s own words…')}
        {field('Duration / onset', duration, setDuration, 'When did it begin? Sudden or gradual?')}
      </section>
      <section className="case-section"><h2>Characteristic symptoms</h2>
        <div className="case-grid">{field('Location / extension', location, setLocation, 'Where is it? Does it extend anywhere?')}{field('Sensation / character', sensation, setSensation, 'Burning, stitching, throbbing, etc. — record patient’s words.')}{field('Aggravation', aggravation, setAggravation, 'What makes it worse? Time, position, weather, food, etc.')}{field('Amelioration', amelioration, setAmelioration, 'What makes it better?')}{field('Concomitants', concomitants, setConcomitants, 'What symptoms occur along with the complaint?')}</div>
      </section>
      <section className="case-section"><h2>Generals & history</h2>
        <div className="case-grid">{field('Mental generals', mentalGenerals, setMentalGenerals, 'Mood, fears, memory, reactions — use neutral factual notes.')}{field('Physical generals', physicalGenerals, setPhysicalGenerals, 'Appetite, thirst, temperature, sleep, perspiration, etc.')}{field('Past history', pastHistory, setPastHistory, 'Relevant past illnesses and treatments.')}{field('Family history', familyHistory, setFamilyHistory, 'Relevant family history.')}</div>
        {field('Other clinical notes', otherNotes, setOtherNotes, 'Additional observations or details to verify.')}
      </section>
      <p className="case-disclaimer">This form stores clinical notes only. Symptom grouping is a draft organisational aid, not a diagnosis or remedy recommendation.</p>
      <button className="primary" type="submit" disabled={saving || !!savedCaseId}><Save size={16}/>{saving ? 'Saving case…' : savedCaseId ? 'Case record saved' : 'Save case record'}</button>
      {message && <p className={saved || symptomsSaved ? 'case-success' : 'feedback'}>{(saved || symptomsSaved) && <CheckCircle2 size={16}/>} {message}</p>}
    </form>}
    {savedCaseId && <section className="case-section symptom-panel">
      <div><p className="eyebrow">PHASE 3 · SYMPTOM ORGANISATION</p><h2><Sparkles size={18}/> Extract & classify symptoms</h2><p className="muted">Creates draft phrases from the fields above. Check every phrase and category before saving.</p></div>
      <button className="primary" type="button" onClick={extractSymptoms}><Sparkles size={16}/> Extract symptom drafts</button>
      {drafts.length > 0 && <><div className="symptom-count">{drafts.length} draft phrases · practitioner review required</div>{drafts.map(item => <div className="symptom-draft" key={item.id}>
        <div className="symptom-source">From: {item.source}</div>
        <textarea aria-label="Edit symptom phrase" value={item.text} onChange={e => updateDraft(item.id,{text:e.target.value})} rows={2}/>
        <select aria-label="Symptom category" value={item.category} onChange={e => updateDraft(item.id,{category:e.target.value as Category})}>{categories.map(category=><option key={category}>{category}</option>)}</select>
        <button type="button" className="symptom-remove" onClick={()=>{setDrafts(current=>current.filter(d=>d.id!==item.id));setSymptomsSaved(false);}}><Trash2 size={15}/> Remove</button>
      </div>)}
      <button type="button" className="primary" onClick={saveSymptoms} disabled={savingSymptoms || symptomsSaved}><Save size={16}/>{savingSymptoms ? 'Saving symptoms…' : symptomsSaved ? 'Symptoms saved' : 'Save reviewed symptoms'}</button>
      {symptomsSaved && <p className="case-success"><CheckCircle2 size={16}/> Reviewed symptom entries are stored with this case.</p>}
      </>}
    </section>}
    {savedCaseId && symptomsSaved && <RubricMapping caseId={savedCaseId}/>}
  </div>;
}
