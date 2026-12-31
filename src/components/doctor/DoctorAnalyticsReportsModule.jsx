import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Badge, BarTrendChart, Button, Card, Input, Select, SvgLineChart } from '../ui';
import { exportExcelCsv } from '../../services/reportExport';

export function RecoveryAnalyticsModule({ patients = [], sessions = [], healthLogs = [], assessments = [] }) {
  const [selectedPatient, setSelectedPatient] = useState('all');
  const [rangeDays, setRangeDays] = useState(30);
  const [nowMs] = useState(() => Date.now());

  const cutoff = nowMs - Number(rangeDays) * 24 * 60 * 60 * 1000;
  const scopedLogs = healthLogs
    .filter((l) => (selectedPatient === 'all' || Number(l.patient_id) === Number(selectedPatient)) && new Date(l.logged_at).getTime() >= cutoff)
    .sort((a, b) => new Date(a.logged_at) - new Date(b.logged_at));

  const scopedSessions = sessions.filter(
    (s) => (selectedPatient === 'all' || Number(s.patient_id) === Number(selectedPatient)) && new Date(s.started_at).getTime() >= cutoff
  );

  const scopedAssessments = assessments.filter(
    (a) => selectedPatient === 'all' || Number(a.patient_id) === Number(selectedPatient)
  );

  const labels = scopedLogs.map((l) => new Date(l.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
  const painVals = scopedLogs.map((l) => Number(l.pain_score));
  const fatigueVals = scopedLogs.map((l) => Number(l.fatigue_score));

  const romPoints = scopedSessions
    .flatMap((s) => (s.assessments || []).filter((a) => a.rom_max_deg !== null && a.rom_max_deg !== undefined).map((a) => ({ label: new Date(s.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), value: Number(a.rom_max_deg) })));

  const baselineAssessment = scopedAssessments[scopedAssessments.length - 1];
  const latestAssessment = scopedAssessments[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
            Recovery Analytics
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real recorded telemetry and symptom logs. Sources are separated cleanly into measured, patient-reported, and clinician-assessed.
          </p>
        </div>
        <div className="flex gap-2">
          <Select
            value={selectedPatient}
            onChange={(e) => setSelectedPatient(e.target.value)}
            className="w-44"
            options={[{ value: 'all', label: 'All Patients' }, ...patients.map((p) => ({ value: p.id, label: p.name }))]}
          />
          <Select
            value={rangeDays}
            onChange={(e) => setRangeDays(e.target.value)}
            className="w-36"
            options={[
              { value: 7, label: 'Last 7 days' },
              { value: 30, label: 'Last 30 days' },
              { value: 90, label: 'Last 90 days' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Pain & Fatigue Trends</h3>
            <Badge variant="blue">Patient-Reported</Badge>
          </div>
          <SvgLineChart
            labels={labels}
            max={10}
            series={[
              { name: 'Pain (0–10)', color: '#d97706', values: painVals },
              { name: 'Fatigue (0–10)', color: '#0d9488', values: fatigueVals },
            ]}
          />
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Measured Peak ROM</h3>
            <Badge variant="teal">Measured AI</Badge>
          </div>
          <BarTrendChart items={romPoints} max={180} unit="°" colorClass="bg-sky-700" />
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Sessions Completed per Patient</h3>
            <Badge variant="neutral">Recorded</Badge>
          </div>
          <BarTrendChart
            items={patients
              .filter((p) => selectedPatient === 'all' || Number(p.id) === Number(selectedPatient))
              .map((p) => ({ label: p.name.split(' ')[0], value: p.completed_sessions || 0 }))}
            colorClass="bg-teal-600"
          />
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Baseline vs Latest Assessment</h3>
            <Badge variant="teal">Clinician-Assessed</Badge>
          </div>
          {!baselineAssessment ? (
            <p className="text-sm text-slate-500 py-6 text-center">No clinician assessments recorded for this filter.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-slate-500">Baseline</p>
                <p className="font-bold text-slate-900 dark:text-white mt-1">Pain: {baselineAssessment.pain_score ?? '—'}/10</p>
                <p className="text-xs text-slate-500">{new Date(baselineAssessment.assessed_at).toLocaleDateString()}</p>
              </div>
              <div className="p-3 rounded-lg bg-teal-50/70 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800">
                <p className="text-xs font-semibold uppercase text-teal-700 dark:text-teal-300">Latest</p>
                <p className="font-bold text-slate-900 dark:text-white mt-1">Pain: {latestAssessment?.pain_score ?? '—'}/10</p>
                <p className="text-xs text-slate-500">{new Date(latestAssessment.assessed_at).toLocaleDateString()}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function ReportsExportsModule({ patients = [], onDownloadPatientPdf }) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const handleExportCsv = () => {
    exportExcelCsv({
      filename: `PhysioAI_Clinical_Report_${new Date().toISOString().slice(0, 10)}`,
      headers: ['Patient ID', 'Name', 'Email', 'Condition', 'Stage', 'Latest Pain (0-10)', 'Latest Fatigue (0-10)', 'Sessions Recorded', 'Date Filter'],
      rows: patients.map((p) => [
        p.id,
        p.name,
        p.email,
        p.primary_condition || '',
        p.rehab_stage || '',
        p.latest_pain_score ?? '',
        p.latest_fatigue_score ?? '',
        p.completed_sessions ?? 0,
        `${fromDate || 'start'}..${toDate || 'now'}`,
      ]),
    });
  };

  return (
    <Card className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
            Clinical Reports & Exports
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate print-friendly summaries, patient PDFs, and Excel-compatible CSV exports.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button variant="teal" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
        <Input label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        <Input label="To Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-700">
        {patients.map((p) => (
          <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
              <p className="text-xs text-slate-500">
                ID #{p.id} • {p.primary_condition || 'Intake'} • {p.completed_sessions || 0} sessions recorded
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => onDownloadPatientPdf?.(p.id)}>
              <Download className="h-3.5 w-3.5" /> Download PDF
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
