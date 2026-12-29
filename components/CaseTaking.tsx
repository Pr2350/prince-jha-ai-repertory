'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ClipboardList, Save, CheckCircle2 } from 'lucide-react';

type Patient = { id: string; full_name: string; age: number | null; sex: string | null; created_at: string };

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

  async function saveCase(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setSaved(false);
    if (!supabase) { setMessage('Database connection is unavailable.'); return; }
    if (!patientId) { setMessage('Please select a patient first.'); return; }
    if (!chiefComplaint.trim()) { setMessage('Please enter the chief complaint.'); return; }
    setSaving(true);
    const { error } = await supabase.from('case_records').insert({
      created_by: userId,
      patient_id: patientId,
      chief_complaint: chiefComplaint.trim(),
      duration: duration.trim() || null,
      location: location.trim() || null,
      sensation: sensation.trim() || null,
      aggravation: aggravation.trim() || null,
      amelioration: amelioration.trim() || null,
      concomitants: concomitants.trim() || null,
      mental_generals: mentalGenerals.trim() || null,
      physical_generals: physicalGenerals.trim() || null,
      past_history: pastHistory.trim() || null,
      family_history: familyHistory.trim() || null,
      other_notes: otherNotes.trim() || null
    });
    setSaving(false);
    if (error) { setMessage('Could not save case: ' + error.message); return; }
    setSaved(true);
    setMessage('Case record saved successfully.');
    setChiefComplaint(''); setDuration(''); setLocation(''); setSensation('');
    setAggravation(''); setAmelioration(''); setConcomitants('');
    setMentalGenerals(''); setPhysicalGenerals(''); setPastHistory('');
    setFamilyHistory(''); setOtherNotes('');
  }

  const field = (label: string, value: string, setter: (v: string) => void, placeholder: string) => (
    <label className="case-field">{label}<textarea value={value} onChange={e => setter(e.target.value)} placeholder={placeholder} rows={3} /></label>
  );

  return <div className="case-page">
    <div className="page-heading"><div><p className="eyebrow">PHASE 2 · STRUCTURED CASE-TAKING</p><h1>New clinical case</h1><p className="muted">Record the patient's story in structured sections. Review all entries for accuracy.</p></div></div>
    {patients.length === 0 ? <div className="empty-state"><h3>Create a patient record first</h3><p>Open Patients and add a patient before starting a case.</p></div> :
    <form className="case-form" onSubmit={saveCase}>
      <section className="case-section"><h2><ClipboardList size={18}/> Patient & chief complaint</h2>
        <label className="case-field">Select patient<select required value={patientId} onChange={e => setPatientId(e.target.value)}><option value="">Choose a patient…</option>{patients.map(p => <option key={p.id} value={p.id}>{p.full_name}{p.age !== null ? ' · ' + p.age + ' years' : ''}</option>)}</select></label>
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
      <p className="case-disclaimer">This form stores clinical notes only. It does not diagnose, select a remedy, or recommend potency or dosage.</p>
      <button className="primary" type="submit" disabled={saving}><Save size={16}/>{saving ? 'Saving case…' : 'Save case record'}</button>
      {message && <p className={saved ? 'case-success' : 'feedback'}>{saved && <CheckCircle2 size={16}/>} {message}</p>}
    </form>}
  </div>;
}
