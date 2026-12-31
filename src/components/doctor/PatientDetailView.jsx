import { useState } from 'react';
import { ArrowLeft, Download, Save } from 'lucide-react';
import ClinicalAssessmentsModule from './ClinicalAssessmentsModule';
import ClinicalNotesModule from './ClinicalNotesModule';
import AISessionMonitoringModule from './AISessionMonitoringModule';
import TreatmentPlanBuilder from '../clinical/TreatmentPlanBuilder';
import { Badge, Button, Card, Input, SvgLineChart } from '../ui';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'history', label: 'Medical History' },
  { id: 'assessment', label: 'Clinical Assessment' },
  { id: 'plan', label: 'Treatment Plan' },
  { id: 'sessions', label: 'AI Sessions' },
  { id: 'logs', label: 'Health Logs' },
  { id: 'notes', label: 'Clinical Notes' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'reports', label: 'Reports' },
];

export default function PatientDetailView({
  summary,
  exercises = [],
  assessments = [],
  notes = [],
  appointments = [],
  onBack,
  onSaveMedicalProfile,
  onSaveAssessment,
  onCreatePlan,
  onCreateNote,
  onDownloadPdf,
}) {
  const [tab, setTab] = useState('overview');
  const profile = summary?.profile || {};
  const [medForm, setMedForm] = useState({
    primary_condition: profile.primary_condition || '',
    medical_history: profile.medical_history || '',
    surgical_history: profile.surgical_history || '',
    current_medications: profile.current_medications || '',
    allergies: profile.allergies || '',
    contraindications: profile.contraindications || '',
    baseline_assessment: profile.baseline_assessment || '',
  });
  const [savingMed, setSavingMed] = useState(false);

  const patientAppts = appointments.filter((a) => Number(a.patient_id) === Number(profile.id));
  const logs = summary?.healthLogs || [];
  const activePlan = (summary?.plans || []).find((p) => p.status === 'active');

  const logLabels = logs.slice(0, 10).reverse().map((l) => new Date(l.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
  const painSeries = logs.slice(0, 10).reverse().map((l) => Number(l.pain_score));
  const fatigueSeries = logs.slice(0, 10).reverse().map((l) => Number(l.fatigue_score));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" /> Back to Patients
          </Button>
          <div className="h-11 w-11 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 font-bold flex items-center justify-center shrink-0">
            {(profile.name || 'P').charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight font-['Manrope','Inter',sans-serif]">
              {profile.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ID #{profile.id} • {profile.primary_condition || 'Intake'} • {profile.email}
            </p>
          </div>
        </div>
        <Button size="sm" variant="teal" onClick={() => onDownloadPdf?.(profile.id)}>
          <Download className="h-4 w-4" /> Export Patient PDF
        </Button>
      </div>

      {/* 9-Tab Bar */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700 pb-px">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === item.id
                ? 'border-sky-700 text-sky-700 dark:border-sky-400 dark:text-sky-300'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="space-y-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Active Plan</p>
            <p className="font-bold text-slate-900 dark:text-white">{activePlan?.title || 'None assigned'}</p>
            <p className="text-xs text-slate-500">
              {activePlan ? `v${activePlan.version} • ${(activePlan.exercises || []).length} exercises` : 'Assign a plan in the Treatment Plan tab.'}
            </p>
          </Card>
          <Card className="space-y-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Recorded Sessions</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{summary?.sessions?.length || 0}</p>
            <p className="text-xs text-slate-500">Measured AI & manual sessions</p>
          </Card>
          <Card className="space-y-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Latest Pain Score</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{logs[0] ? `${logs[0].pain_score}/10` : '—'}</p>
            <Badge variant="blue">Patient-Reported</Badge>
          </Card>
          <Card className="lg:col-span-2 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white">Symptom Trajectory</h3>
            <SvgLineChart
              labels={logLabels}
              max={10}
              series={[
                { name: 'Pain', color: '#d97706', values: painSeries },
                { name: 'Fatigue', color: '#0d9488', values: fatigueSeries },
              ]}
            />
          </Card>
          <Card className="space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white">Clinical Alerts & Contraindications</h3>
            <p className="text-sm text-amber-800 dark:text-amber-300">{profile.contraindications || 'No contraindications recorded.'}</p>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-700">
              Allergies: {profile.allergies || 'None reported'}
            </p>
          </Card>
        </div>
      )}

      {tab === 'history' && (
        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">Medical History & Baseline Profile</h3>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingMed(true);
              try {
                await onSaveMedicalProfile?.(profile.id, medForm);
              } finally {
                setSavingMed(false);
              }
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Primary Condition" value={medForm.primary_condition} onChange={(e) => setMedForm({ ...medForm, primary_condition: e.target.value })} />
              <Input label="Allergies" value={medForm.allergies} onChange={(e) => setMedForm({ ...medForm, allergies: e.target.value })} />
              <Input label="Current Medications" value={medForm.current_medications} onChange={(e) => setMedForm({ ...medForm, current_medications: e.target.value })} />
              <Input label="Contraindications" value={medForm.contraindications} onChange={(e) => setMedForm({ ...medForm, contraindications: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Medical History</label>
              <textarea rows={2} value={medForm.medical_history} onChange={(e) => setMedForm({ ...medForm, medical_history: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Surgical History</label>
              <textarea rows={2} value={medForm.surgical_history} onChange={(e) => setMedForm({ ...medForm, surgical_history: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Baseline Rehabilitation Assessment</label>
              <textarea rows={2} value={medForm.baseline_assessment} onChange={(e) => setMedForm({ ...medForm, baseline_assessment: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <Button type="submit" variant="teal" disabled={savingMed}>
              <Save className="h-4 w-4" /> {savingMed ? 'Saving...' : 'Save Medical Profile'}
            </Button>
          </form>
        </Card>
      )}

      {tab === 'assessment' && (
        <ClinicalAssessmentsModule
          patients={[profile]}
          assessments={assessments}
          fixedPatientId={profile.id}
          onSaveAssessment={onSaveAssessment}
        />
      )}

      {tab === 'plan' && (
        <TreatmentPlanBuilder
          patients={[profile]}
          exercises={exercises}
          existingPlans={summary?.plans || []}
          onCreatePlan={onCreatePlan}
        />
      )}

      {tab === 'sessions' && (
        <AISessionMonitoringModule
          sessions={(summary?.sessions || []).map((s) => ({ ...s, patient_name: profile.name }))}
          fixedPatientId={profile.id}
        />
      )}

      {tab === 'logs' && (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Pain</th>
                <th className="px-4 py-3">Fatigue</th>
                <th className="px-4 py-3">Swelling</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {logs.length === 0 ? (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-500">No health logs recorded yet.</td></tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{new Date(l.logged_at).toLocaleString()}</td>
                    <td className="px-4 py-3"><Badge variant={l.pain_score >= 6 ? 'amber' : 'teal'}>{l.pain_score}/10</Badge></td>
                    <td className="px-4 py-3">{l.fatigue_score}/10</td>
                    <td className="px-4 py-3 capitalize">{l.swelling}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{l.notes || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'notes' && (
        <ClinicalNotesModule
          patients={[profile]}
          notes={notes}
          fixedPatientId={profile.id}
          onCreateNote={onCreateNote}
        />
      )}

      {tab === 'appointments' && (
        <Card className="space-y-3">
          {patientAppts.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No appointments scheduled for this patient.</p>
          ) : (
            patientAppts.map((a) => (
              <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{new Date(a.scheduled_at).toLocaleString()}</p>
                  <p className="text-xs text-slate-500">{a.visit_type} • {a.duration_minutes} min</p>
                </div>
                <Badge variant={a.status === 'scheduled' ? 'blue' : 'neutral'} className="capitalize">{a.status}</Badge>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'reports' && (
        <Card className="space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white">Patient Clinical Summary Report</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Includes treatment plan details, patient-reported pain/fatigue logs, recorded AI telemetry, and clinician baseline assessment.
          </p>
          <Button variant="teal" onClick={() => onDownloadPdf?.(profile.id)}>
            <Download className="h-4 w-4" /> Download PDF Report
          </Button>
        </Card>
      )}
    </div>
  );
}
