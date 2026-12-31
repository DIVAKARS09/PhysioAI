import { useState } from 'react';
import { FilePenLine, Plus, Printer, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Select } from '../ui';

export default function ClinicalNotesModule({ patients = [], notes = [], fixedPatientId = null, onCreateNote }) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    patient_id: fixedPatientId || patients[0]?.id || '',
    note_type: 'consultation',
    title: '',
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
    follow_up_instructions: '',
  });
  const [saving, setSaving] = useState(false);

  const visibleNotes = notes.filter((n) => {
    if (fixedPatientId && Number(n.patient_id) !== Number(fixedPatientId)) return false;
    if (filterType !== 'all' && n.note_type !== filterType) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (n.title || '').toLowerCase().includes(q) ||
      (n.patient_name || '').toLowerCase().includes(q) ||
      (n.subjective || '').toLowerCase().includes(q) ||
      (n.assessment || '').toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetPatient = fixedPatientId || form.patient_id;
    if (!targetPatient || !form.title.trim()) return;
    setSaving(true);
    try {
      await onCreateNote?.({ ...form, patient_id: Number(targetPatient), title: form.title.trim() });
      setForm({
        patient_id: fixedPatientId || patients[0]?.id || '',
        note_type: 'consultation',
        title: '',
        subjective: '',
        objective: '',
        assessment: '',
        plan: '',
        follow_up_instructions: '',
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
            Clinical Notes (SOAP)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Structured Subjective, Objective, Assessment, and Plan documentation linked to clinician identity.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button size="sm" onClick={() => setShowForm((s) => !s)}>
            <Plus className="h-4 w-4" /> {showForm ? 'Close' : 'New SOAP Note'}
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {!fixedPatientId && (
                <Select
                  label="Patient"
                  value={form.patient_id}
                  onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                  options={patients.map((p) => ({ value: p.id, label: p.name }))}
                />
              )}
              <Select
                label="Note Type"
                value={form.note_type}
                onChange={(e) => setForm({ ...form, note_type: e.target.value })}
                options={[
                  { value: 'consultation', label: 'Consultation' },
                  { value: 'assessment', label: 'Assessment' },
                  { value: 'treatment', label: 'Treatment Observation' },
                  { value: 'progress', label: 'Progress Evaluation' },
                  { value: 'follow_up', label: 'Follow-Up' },
                ]}
              />
              <Input
                label="Note Title *"
                required
                placeholder="e.g. Week 3 Mobility Review"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'subjective', label: 'S — Subjective (Patient symptoms & feedback)' },
                { key: 'objective', label: 'O — Objective (Measured ROM, strength, observations)' },
                { key: 'assessment', label: 'A — Assessment (Clinical impression & progress)' },
                { key: 'plan', label: 'P — Plan (Next treatment steps & adjustments)' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-1.5">
                    {field.label}
                  </label>
                  <textarea
                    rows={3}
                    value={form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <Input
              label="Follow-Up Instructions"
              value={form.follow_up_instructions}
              onChange={(e) => setForm({ ...form, follow_up_instructions: e.target.value })}
              placeholder="Home precautions, warning signs, and next review timing..."
            />

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" variant="teal" disabled={saving}>
                {saving ? 'Saving...' : 'Save SOAP Note'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clinical notes by title, patient, or content..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
          />
        </div>
        <Select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="sm:w-48"
          options={[
            { value: 'all', label: 'All Note Types' },
            { value: 'consultation', label: 'Consultation' },
            { value: 'assessment', label: 'Assessment' },
            { value: 'treatment', label: 'Treatment' },
            { value: 'progress', label: 'Progress' },
            { value: 'follow_up', label: 'Follow-Up' },
          ]}
        />
      </div>

      {visibleNotes.length === 0 ? (
        <EmptyState icon={FilePenLine} title="No clinical notes found" description="Create a structured SOAP note to document consultations and progress." />
      ) : (
        <div className="space-y-4">
          {visibleNotes.map((n) => (
            <Card key={n.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-slate-900 dark:text-white">{n.title}</h4>
                    <Badge variant="blue" className="capitalize">{n.note_type?.replace('_', ' ')}</Badge>
                    <Badge variant="neutral">{n.patient_name || 'Patient'}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(n.created_at).toLocaleString()} • Signed by {n.doctor_name || 'Clinician'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-bold uppercase text-sky-700 dark:text-sky-400">Subjective</span>
                  <p className="text-slate-700 dark:text-slate-200 mt-1">{n.subjective || '—'}</p>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-bold uppercase text-teal-700 dark:text-teal-400">Objective</span>
                  <p className="text-slate-700 dark:text-slate-200 mt-1">{n.objective || '—'}</p>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">Assessment</span>
                  <p className="text-slate-700 dark:text-slate-200 mt-1">{n.assessment || '—'}</p>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">Plan</span>
                  <p className="text-slate-700 dark:text-slate-200 mt-1">{n.plan || '—'}</p>
                </div>
              </div>
              {n.follow_up_instructions && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>Follow-up:</strong> {n.follow_up_instructions}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
