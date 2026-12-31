import { useState } from 'react';
import { ClipboardPlus, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '../ui';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function TreatmentPlanBuilder({ patients = [], exercises = [], onCreatePlan }) {
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [title, setTitle] = useState('');
  const [goals, setGoals] = useState('');
  const [clinicianNotes, setClinicianNotes] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  const addExerciseRow = () => {
    const first = exercises[0];
    if (!first) return;
    setRows((prev) => [
      ...prev,
      {
        exercise_id: first.id,
        sets: first.default_sets || 2,
        reps: first.default_reps || 10,
        rest_seconds: first.default_rest_seconds || 45,
        weekly_schedule: ['Mon', 'Wed', 'Fri'],
        clinician_instructions: '',
      },
    ]);
  };

  const updateRow = (index, patch) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };

  const toggleDay = (index, day) => {
    const row = rows[index];
    const has = row.weekly_schedule.includes(day);
    updateRow(index, {
      weekly_schedule: has ? row.weekly_schedule.filter((d) => d !== day) : [...row.weekly_schedule, day],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientId || !title.trim() || rows.length === 0) return;
    setSaving(true);
    try {
      await onCreatePlan?.({
        patient_id: Number(patientId),
        title: title.trim(),
        goals,
        clinician_notes: clinicianNotes,
        start_date: startDate,
        end_date: endDate,
        exercises: rows,
      });
      setTitle('');
      setGoals('');
      setClinicianNotes('');
      setRows([]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="flex items-center gap-3 mb-5">
        <div className="h-10 w-10 rounded-lg bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center">
          <ClipboardPlus className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Personalized Treatment Plan Builder</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Creates a new versioned plan for the selected patient and archives the previous active version. Exercises are clinician-prescribed only.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Patient"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            options={patients.map((p) => ({ value: p.id, label: `${p.name} — ${p.primary_condition || 'Intake'}` }))}
          />
          <Input
            label="Plan Title"
            required
            placeholder="e.g. Knee ROM & Strength — Phase 3"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input label="Target End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Treatment Goals</label>
            <textarea
              rows={2}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="Functional outcomes and target pain thresholds"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Clinician Instructions / Precautions</label>
            <textarea
              rows={2}
              value={clinicianNotes}
              onChange={(e) => setClinicianNotes(e.target.value)}
              placeholder="Safety limits and progression criteria"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Prescribed Exercises ({rows.length})</h4>
            <Button size="sm" variant="secondary" onClick={addExerciseRow}>
              <Plus className="h-3.5 w-3.5" /> Add Exercise
            </Button>
          </div>

          {rows.map((row, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                <div className="md:col-span-2">
                  <Select
                    label="Exercise"
                    value={row.exercise_id}
                    onChange={(e) => updateRow(idx, { exercise_id: Number(e.target.value) })}
                    options={exercises.map((ex) => ({ value: ex.id, label: ex.name }))}
                  />
                </div>
                <Input label="Sets" type="number" min="1" value={row.sets} onChange={(e) => updateRow(idx, { sets: Number(e.target.value) })} />
                <Input label="Reps" type="number" min="1" value={row.reps} onChange={(e) => updateRow(idx, { reps: Number(e.target.value) })} />
                <div className="flex items-end gap-2">
                  <Input label="Rest (s)" type="number" min="10" value={row.rest_seconds} onChange={(e) => updateRow(idx, { rest_seconds: Number(e.target.value) })} />
                  <Button variant="ghost" size="sm" aria-label="Remove exercise" onClick={() => setRows((p) => p.filter((_, i) => i !== idx))}>
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500 mr-1">Schedule:</span>
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(idx, d)}
                    className={`px-2 py-0.5 text-xs rounded border cursor-pointer ${
                      row.weekly_schedule.includes(d)
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <Input
                label="Specific Instructions"
                placeholder="e.g. Stop before 90° if discomfort occurs"
                value={row.clinician_instructions}
                onChange={(e) => updateRow(idx, { clinician_instructions: e.target.value })}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <Badge variant="neutral">Version history preserved automatically</Badge>
          <Button type="submit" variant="teal" disabled={saving || !rows.length || !patientId}>
            {saving ? 'Assigning...' : 'Assign Treatment Plan'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
