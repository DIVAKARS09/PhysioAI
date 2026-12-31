import { useState } from 'react';
import { Activity, Eye, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Modal } from '../ui';

export default function AISessionMonitoringModule({ sessions = [], fixedPatientId = null }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const filtered = sessions.filter((s) => {
    if (fixedPatientId && Number(s.patient_id) !== Number(fixedPatientId)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const exMatch = (s.assessments || []).some((a) => (a.exercise_name || '').toLowerCase().includes(q));
    return (s.patient_name || '').toLowerCase().includes(q) || exMatch;
  });

  const formatDuration = (sec) => {
    if (!sec) return '—';
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    return `${m}m ${r}s`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
            AI Session Monitoring
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Recorded joint angles, ROM, symmetry, confidence, and posture deviations. Missing tracking values remain blank rather than fabricated.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by patient or exercise..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Activity} title="No AI sessions recorded" description="Sessions completed inside the AI Exercise Studio will appear here with measured telemetry." />
      ) : (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[760px]">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3">Date</th>
                {!fixedPatientId && <th className="px-4 py-3">Patient</th>}
                <th className="px-4 py-3">Exercises</th>
                <th className="px-4 py-3">Reps / Sets</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Confidence</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {filtered.map((s) => {
                const exNames = (s.assessments || []).map((a) => a.exercise_name).filter(Boolean).join(', ') || 'No movement data';
                const hasAi = (s.assessments || []).some((a) => a.data_source === 'measured_ai');
                return (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-200">
                      {new Date(s.started_at).toLocaleDateString()}
                    </td>
                    {!fixedPatientId && <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.patient_name || 'Patient'}</td>}
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">{exNames}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                      {s.total_reps_completed ?? 0} reps / {s.total_sets_completed ?? 0} sets
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatDuration(s.duration_seconds)}</td>
                    <td className="px-4 py-3">
                      {s.average_confidence !== null && s.average_confidence !== undefined ? (
                        <Badge variant={s.average_confidence >= 70 ? 'teal' : 'amber'}>{s.average_confidence}%</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">Unavailable</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={hasAi ? 'blue' : 'neutral'}>{hasAi ? 'AI Measured' : 'Manual / Seed'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="secondary" onClick={() => setSelected(s)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Session #${selected?.id} — ${selected?.patient_name || 'Patient'}`}
        subtitle={selected ? `${new Date(selected.started_at).toLocaleString()} • Duration ${formatDuration(selected.duration_seconds)}` : ''}
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
              AI tracking values are assistive measurements only and require physiotherapist validation before clinical reliance.
            </div>
            {(selected.assessments || []).length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No per-exercise assessments were captured (tracking may have been paused or unavailable).</p>
            ) : (
              selected.assessments.map((a, idx) => (
                <Card key={idx} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-slate-900 dark:text-white">{a.exercise_name}</h4>
                    <div className="flex gap-1.5">
                      <Badge variant={a.data_source === 'measured_ai' ? 'blue' : 'neutral'}>
                        {a.data_source === 'measured_ai' ? 'Measured AI' : 'Manual Fallback'}
                      </Badge>
                      <Badge variant={a.clinician_validated ? 'teal' : 'amber'}>
                        {a.clinician_validated ? 'Validated' : 'Unvalidated'}
                      </Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60">
                      <span className="text-slate-500 block">Reps / Sets</span>
                      <span className="font-bold text-slate-900 dark:text-white">{a.reps_completed ?? 0} / {a.sets_completed ?? 0}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60">
                      <span className="text-slate-500 block">ROM Range</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {a.rom_min_deg !== null && a.rom_max_deg !== null ? `${a.rom_min_deg}°–${a.rom_max_deg}°` : 'Missing'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60">
                      <span className="text-slate-500 block">L/R Symmetry</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {a.left_right_symmetry_pct !== null ? `${a.left_right_symmetry_pct}%` : 'Missing'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60">
                      <span className="text-slate-500 block">Tracking Conf.</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {a.tracking_confidence_pct !== null ? `${a.tracking_confidence_pct}%` : 'Missing'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500">Recorded Posture Deviations:</span>
                    {Array.isArray(a.posture_warnings) && a.posture_warnings.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {a.posture_warnings.map((w, wi) => (
                          <Badge key={wi} variant="amber">
                            {typeof w === 'string' ? w : `${w.label} (${w.count}×)`}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 ml-2">None recorded.</span>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
