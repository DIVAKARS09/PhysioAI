import { useState } from 'react';
import { ClipboardCheck, Plus, Stethoscope } from 'lucide-react';
import AnatomicalBodyChart from './AnatomicalBodyChart';
import { formatRegionLabel } from './bodyRegions';
import { Badge, Button, Card, EmptyState, Input, Select } from '../ui';

const emptyForm = (defaultPatientId) => ({
  patient_id: defaultPatientId || '',
  assessment_type: 'initial',
  presenting_complaints: '',
  medical_history: '',
  pain_score: 4,
  affected_regions: [],
  rom_joint: 'Knee Flexion',
  rom_degrees: '',
  strength_muscle: 'Quadriceps',
  strength_grade: '4/5',
  functional_limitations: '',
  rehab_goals: '',
  precautions: '',
  observations: '',
});

export default function ClinicalAssessmentsModule({
  patients = [],
  assessments = [],
  fixedPatientId = null,
  onSaveAssessment,
}) {
  const [showForm, setShowForm] = useState(Boolean(fixedPatientId));
  const [form, setForm] = useState(() => emptyForm(fixedPatientId || patients[0]?.id));
  const [saving, setSaving] = useState(false);

  const visibleAssessments = fixedPatientId
    ? assessments.filter((a) => Number(a.patient_id) === Number(fixedPatientId))
    : assessments;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetPatient = fixedPatientId || form.patient_id;
    if (!targetPatient || !form.presenting_complaints.trim()) return;
    setSaving(true);
    try {
      await onSaveAssessment?.(Number(targetPatient), {
        assessment_type: form.assessment_type,
        presenting_complaints: form.presenting_complaints.trim(),
        medical_history: form.medical_history.trim(),
        pain_score: Number(form.pain_score),
        affected_regions: form.affected_regions,
        rom_measurements: form.rom_degrees ? { [form.rom_joint]: Number(form.rom_degrees) } : {},
        muscle_strength: form.strength_muscle ? { [form.strength_muscle]: form.strength_grade } : {},
        functional_limitations: form.functional_limitations.trim(),
        rehab_goals: form.rehab_goals.trim(),
        precautions: form.precautions.trim(),
        observations: form.observations.trim(),
        assessed_at: new Date().toISOString(),
      });
      setForm(emptyForm(fixedPatientId || patients[0]?.id));
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
            Clinical Assessments
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Structured physiotherapist-recorded baseline & follow-up examinations with anatomical region mapping.
          </p>
        </div>
        <Button onClick={() => setShowForm((s) => !s)}>
          <Plus className="h-4 w-4" /> {showForm ? 'Close Form' : 'New Assessment'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {!fixedPatientId && (
                  <Select
                    label="Patient"
                    value={form.patient_id}
                    onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    options={patients.map((p) => ({ value: p.id, label: p.name }))}
                  />
                )}
                <Select
                  label="Assessment Type"
                  value={form.assessment_type}
                  onChange={(e) => setForm({ ...form, assessment_type: e.target.value })}
                  options={[
                    { value: 'initial', label: 'Initial Assessment' },
                    { value: 'follow_up', label: 'Follow-Up Reassessment' },
                    { value: 'discharge', label: 'Discharge Evaluation' },
                  ]}
                />
                <Input
                  label="Pain Score (0–10)"
                  type="number"
                  min="0"
                  max="10"
                  value={form.pain_score}
                  onChange={(e) => setForm({ ...form, pain_score: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Presenting Complaints *</label>
                <textarea
                  required
                  rows={2}
                  value={form.presenting_complaints}
                  onChange={(e) => setForm({ ...form, presenting_complaints: e.target.value })}
                  placeholder="Primary pain location, onset, aggravating and relieving factors..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="ROM Measurement (Joint)" value={form.rom_joint} onChange={(e) => setForm({ ...form, rom_joint: e.target.value })} />
                <Input label="Active ROM (degrees)" type="number" placeholder="e.g. 115" value={form.rom_degrees} onChange={(e) => setForm({ ...form, rom_degrees: e.target.value })} />
                <Input label="Muscle Group (MMT)" value={form.strength_muscle} onChange={(e) => setForm({ ...form, strength_muscle: e.target.value })} />
                <Select
                  label="Strength Grade (0–5)"
                  value={form.strength_grade}
                  onChange={(e) => setForm({ ...form, strength_grade: e.target.value })}
                  options={['0/5', '1/5', '2/5', '3/5', '4/5', '5/5'].map((g) => ({ value: g, label: g }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Relevant Medical History" value={form.medical_history} onChange={(e) => setForm({ ...form, medical_history: e.target.value })} />
                <Input label="Functional Limitations" value={form.functional_limitations} onChange={(e) => setForm({ ...form, functional_limitations: e.target.value })} />
                <Input label="Rehabilitation Goals" value={form.rehab_goals} onChange={(e) => setForm({ ...form, rehab_goals: e.target.value })} />
                <Input label="Precautions & Contraindications" value={form.precautions} onChange={(e) => setForm({ ...form, precautions: e.target.value })} />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Clinical Observations</label>
                <textarea
                  rows={2}
                  value={form.observations}
                  onChange={(e) => setForm({ ...form, observations: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" variant="teal" disabled={saving}>
                  <ClipboardCheck className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Assessment'}
                </Button>
              </div>
            </div>

            <div>
              <AnatomicalBodyChart
                selected={form.affected_regions}
                onChange={(regions) => setForm({ ...form, affected_regions: regions })}
              />
            </div>
          </form>
        </Card>
      )}

      {visibleAssessments.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No clinical assessments recorded"
          description="Document an initial or follow-up assessment to capture ROM, strength, and body-region findings."
        />
      ) : (
        <div className="space-y-4">
          {visibleAssessments.map((a) => (
            <Card key={a.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-slate-900 dark:text-white">{a.patient_name || 'Patient'}</h4>
                    <Badge variant="blue" className="capitalize">{(a.assessment_type || 'initial').replace('_', ' ')}</Badge>
                    <Badge variant="teal">Clinician-Assessed</Badge>
                    {a.pain_score !== null && a.pain_score !== undefined && (
                      <Badge variant={a.pain_score >= 6 ? 'amber' : 'neutral'}>Pain {a.pain_score}/10</Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(a.assessed_at).toLocaleString()} • By {a.doctor_name || 'Clinician'}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200">{a.presenting_complaints}</p>

              {(a.affected_regions || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {a.affected_regions.map((r) => (
                    <Badge key={r} variant="neutral">{formatRegionLabel(r)}</Badge>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="font-semibold text-slate-500 block">ROM</span>
                  <span className="text-slate-800 dark:text-slate-100">
                    {a.rom_measurements && Object.keys(a.rom_measurements).length
                      ? Object.entries(a.rom_measurements).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}°`).join(', ')
                      : 'Not recorded'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 block">Muscle Strength</span>
                  <span className="text-slate-800 dark:text-slate-100">
                    {a.muscle_strength && Object.keys(a.muscle_strength).length
                      ? Object.entries(a.muscle_strength).map(([k, v]) => `${k}: ${v}`).join(', ')
                      : 'Not recorded'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 block">Goals</span>
                  <span className="text-slate-800 dark:text-slate-100">{a.rehab_goals || '—'}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 block">Precautions</span>
                  <span className="text-amber-700 dark:text-amber-300">{a.precautions || '—'}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
