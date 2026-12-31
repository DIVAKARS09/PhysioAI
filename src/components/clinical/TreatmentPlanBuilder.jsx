import { useState } from 'react';
import { ArrowDown, ArrowUp, ClipboardPlus, GripVertical, History, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '../ui';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function TreatmentPlanBuilder({ patients = [], exercises = [], existingPlans = [], onCreatePlan }) {
  const activeExercises = exercises.filter((e) => e.is_active !== false && e.is_active !== 0);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [title, setTitle] = useState('');
  const [phase, setPhase] = useState('Phase 1 — Pain & Mobility');
  const [goals, setGoals] = useState('');
  const [milestones, setMilestones] = useState('');
  const [clinicianNotes, setClinicianNotes] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [rows, setRows] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);
  const [saving, setSaving] = useState(false);

  const addExerciseRow = () => {
    const first = activeExercises[0];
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

  const moveRow = (from, to) => {
    if (to < 0 || to >= rows.length || from === to) return;
    setRows((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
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
        phase,
        goals,
        milestones: milestones.split('\n').map((s) => s.trim()).filter(Boolean),
        clinician_notes: clinicianNotes,
        start_date: startDate,
        end_date: endDate,
        exercises: rows,
      });
      setTitle('');
      setGoals('');
      setMilestones('');
      setClinicianNotes('');
      setRows([]);
    } finally {
      setSaving(false);
    }
  };

  const patientHistory = existingPlans.filter((p) => Number(p.patient_id) === Number(patientId));

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-lg bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center">
            <ClipboardPlus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
              Personalized Treatment Plan Builder
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag to reorder prescribed exercises. Patients receive only clinician-approved prescriptions; previous active plans are version-archived.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              label="Patient"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              options={patients.map((p) => ({ value: p.id, label: p.name }))}
            />
            <Input label="Plan Title *" required placeholder="e.g. Knee ROM & Strength" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Select
              label="Treatment Phase"
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              options={[
                { value: 'Phase 1 — Pain & Mobility', label: 'Phase 1 — Pain & Mobility' },
                { value: 'Phase 2 — Strength & Control', label: 'Phase 2 — Strength & Control' },
                { value: 'Phase 3 — Return to Function', label: 'Phase 3 — Return to Function' },
              ]}
            />
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Rehabilitation Goals</label>
              <textarea rows={2} value={goals} onChange={(e) => setGoals(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Milestones (one per line)</label>
              <textarea rows={2} value={milestones} onChange={(e) => setMilestones(e.target.value)} placeholder="120° pain-free flexion" className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Precautions & Clinician Notes</label>
              <textarea rows={2} value={clinicianNotes} onChange={(e) => setClinicianNotes(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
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
              <div
                key={idx}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) moveRow(dragIdx, idx);
                  setDragIdx(null);
                }}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold cursor-grab">
                    <GripVertical className="h-4 w-4" /> Step {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveRow(idx, idx - 1)} disabled={idx === 0} aria-label="Move up" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => moveRow(idx, idx + 1)} disabled={idx === rows.length - 1} aria-label="Move down" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setRows((p) => p.filter((_, i) => i !== idx))} aria-label="Remove" className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                  <div className="md:col-span-2">
                    <Select
                      label="Exercise"
                      value={row.exercise_id}
                      onChange={(e) => updateRow(idx, { exercise_id: Number(e.target.value) })}
                      options={activeExercises.map((ex) => ({ value: ex.id, label: ex.name }))}
                    />
                  </div>
                  <Input label="Sets" type="number" min="1" value={row.sets} onChange={(e) => updateRow(idx, { sets: Number(e.target.value) })} />
                  <Input label="Reps" type="number" min="1" value={row.reps} onChange={(e) => updateRow(idx, { reps: Number(e.target.value) })} />
                  <Input label="Rest (s)" type="number" min="10" value={row.rest_seconds} onChange={(e) => updateRow(idx, { rest_seconds: Number(e.target.value) })} />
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
                <Input label="Clinician Instructions" placeholder="Target movement cue or ROM limit" value={row.clinician_instructions} onChange={(e) => updateRow(idx, { clinician_instructions: e.target.value })} />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Badge variant="neutral">Clinician approval & version history preserved</Badge>
            <Button type="submit" variant="teal" disabled={saving || !rows.length || !patientId}>
              {saving ? 'Assigning...' : 'Approve & Assign Plan'}
            </Button>
          </div>
        </form>
      </Card>

      {patientHistory.length > 0 && (
        <Card className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="h-4 w-4 text-sky-700 dark:text-sky-400" /> Plan Version History
          </h4>
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {patientHistory.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">
                    {p.title} <span className="text-xs font-normal text-slate-500">v{p.version}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.start_date}{p.end_date ? ` → ${p.end_date}` : ''} • {(p.exercises || []).length} exercises
                  </p>
                </div>
                <Badge variant={p.status === 'active' ? 'teal' : 'neutral'} className="capitalize">{p.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
