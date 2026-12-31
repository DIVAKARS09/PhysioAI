import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Download,
  FilePenLine,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  UserCircle,
  Users,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ExerciseLibraryPanel from '../components/clinical/ExerciseLibraryPanel';
import TreatmentPlanBuilder from '../components/clinical/TreatmentPlanBuilder';
import { MessagingPanel, NotificationsPanel } from '../components/clinical/CommunicationPanels';
import ClinicalAssessmentsModule from '../components/doctor/ClinicalAssessmentsModule';
import ClinicalNotesModule from '../components/doctor/ClinicalNotesModule';
import AISessionMonitoringModule from '../components/doctor/AISessionMonitoringModule';
import CalendarAppointmentsModule from '../components/doctor/CalendarAppointmentsModule';
import { RecoveryAnalyticsModule, ReportsExportsModule } from '../components/doctor/DoctorAnalyticsReportsModule';
import DoctorProfileSettingsModule from '../components/doctor/DoctorProfileSettingsModule';
import PatientDetailView from '../components/doctor/PatientDetailView';
import { Badge, Button, Card, ColumnBarChart, EmptyState, Select, Skeleton, StatCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { exportPatientPdf } from '../services/reportExport';

const PAGE_SIZE = 8;

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { user, logout, isDemo } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [patients, setPatients] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [plans, setPlans] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [healthLogs, setHealthLogs] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [notes, setNotes] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Patient Management filters, sorting & pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);
  const [selectedPatientSummary, setSelectedPatientSummary] = useState(null);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [pts, exs, pls, sess, logs, asses, nts, appts, notifs] = await Promise.all([
        dataService.getDoctorPatients(user),
        dataService.getExercises(),
        dataService.getAllTreatmentPlans(user),
        dataService.getAllDoctorSessions(user),
        dataService.getDoctorHealthLogs(user),
        dataService.getClinicalAssessments(),
        dataService.getClinicalNotes(),
        dataService.getAppointments(user),
        dataService.getNotifications(user.id),
      ]);
      setPatients(pts.patients || []);
      setExercises(exs.exercises || []);
      setPlans(pls.plans || []);
      setSessions(sess.sessions || []);
      setHealthLogs(logs.logs || []);
      setAssessments(asses.assessments || []);
      setNotes(nts.notes || []);
      setAppointments(appts.appointments || []);
      setNotifications(notifs.notifications || []);
    } catch (err) {
      addToast(err.message || 'Could not load clinic workspace.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activePlansCount = plans.filter((p) => p.status === 'active').length;
  const attentionPatients = patients.filter((p) => (p.latest_pain_score ?? 0) >= 6 || (p.completed_sessions ?? 0) === 0);
  const upcomingAppointments = appointments
    .filter((a) => new Date(a.scheduled_at).getTime() >= Date.now() && a.status === 'scheduled')
    .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // Real adherence metric: % of assigned patients with at least 1 recorded session in last 7 days
  const adherencePct = useMemo(() => {
    if (!patients.length) return null;
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeLast7 = patients.filter((p) =>
      sessions.some((s) => Number(s.patient_id) === Number(p.id) && new Date(s.started_at).getTime() >= weekAgo)
    ).length;
    return Math.round((activeLast7 / patients.length) * 100);
  }, [patients, sessions]);

  // Weekly activity derived ONLY from actual recorded sessions
  const weeklyActivity = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const next = new Date(d.getTime() + 86400000);
      const count = sessions.filter((s) => {
        const ts = new Date(s.started_at).getTime();
        return ts >= d.getTime() && ts < next.getTime();
      }).length;
      days.push({ label: d.toLocaleDateString('en-US', { weekday: 'short' }), value: count });
    }
    return days;
  }, [sessions]);

  // Patient Management filtering, sorting, pagination
  const processedPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = patients
      .filter((p) => {
        const matchesQ = !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q) || (p.primary_condition || '').toLowerCase().includes(q);
        const matchesStatus =
          statusFilter === 'all'
            ? true
            : statusFilter === 'attention'
            ? (p.latest_pain_score ?? 0) >= 6 || (p.completed_sessions ?? 0) === 0
            : (p.latest_pain_score ?? 0) < 6 && (p.completed_sessions ?? 0) > 0;
        return matchesQ && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'pain_desc') return (b.latest_pain_score ?? -1) - (a.latest_pain_score ?? -1);
        if (sortBy === 'sessions_desc') return (b.completed_sessions ?? 0) - (a.completed_sessions ?? 0);
        return a.name.localeCompare(b.name);
      });
    return list;
  }, [patients, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(processedPatients.length / PAGE_SIZE));
  const pagedPatients = processedPatients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openPatientDetail = async (patientId) => {
    try {
      const sum = await dataService.getPatientSummary(patientId);
      setSelectedPatientSummary(sum);
      setActiveTab('patients');
    } catch (err) {
      addToast(err.message || 'Could not load patient chart.', 'error');
    }
  };

  const downloadPatientPdf = async (patientId) => {
    try {
      const sum = await dataService.getPatientSummary(patientId);
      exportPatientPdf({
        patient: sum.profile,
        medicalProfile: sum.profile,
        healthLogs: sum.healthLogs,
        sessions: sum.sessions,
        isDemo,
      });
      addToast('Clinical PDF report downloaded.', 'success');
    } catch (err) {
      addToast(err.message || 'Could not generate PDF.', 'error');
    }
  };

  const navGroups = [
    {
      id: 'workspace',
      label: t('workspace'),
      items: [
        { id: 'overview', label: t('overview'), icon: LayoutDashboard },
        { id: 'patients', label: t('patients'), icon: Users },
        { id: 'assessments', label: t('clinicalAssessments'), icon: ClipboardCheck },
        { id: 'plans', label: t('treatmentPlans'), icon: ClipboardList },
        { id: 'exercises', label: t('exercises'), icon: BookOpen },
        { id: 'monitoring', label: t('aiMonitoring'), icon: Activity },
      ],
    },
    {
      id: 'operations',
      label: t('clinicalOps'),
      items: [
        { id: 'appointments', label: t('appointments'), icon: Calendar },
        { id: 'calendar', label: t('calendar'), icon: CalendarDays },
        { id: 'messages', label: t('messages'), icon: MessageSquare },
        { id: 'notes', label: t('clinicalNotes'), icon: FilePenLine },
      ],
    },
    {
      id: 'analytics',
      label: t('analyticsGroup'),
      items: [
        { id: 'analytics', label: t('analytics'), icon: Activity },
        { id: 'reports', label: t('reports'), icon: FileText },
      ],
    },
    {
      id: 'account',
      label: t('accountGroup'),
      items: [
        { id: 'notifications', label: t('notifications'), icon: Bell, badge: unreadCount },
        { id: 'profile', label: t('profile'), icon: UserCircle },
        { id: 'settings', label: t('settings'), icon: Settings },
      ],
    },
  ];

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId !== 'patients') setSelectedPatientSummary(null);
  };

  return (
    <AppShell
      title="Physiotherapist Command Portal"
      subtitle={`Welcome, ${user?.name || 'Doctor'} — Clinician-supervised rehabilitation management`}
      roleLabel="Physiotherapist"
      user={user}
      navGroups={navGroups}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      isDemoMode={isDemo}
      onSignOut={() => {
        logout();
        navigate('/login');
      }}
      headerActions={
        <Button size="sm" variant="teal" onClick={() => setActiveTab('plans')}>
          <ClipboardList className="h-4 w-4" />
          <span className="hidden sm:inline">New Plan</span>
        </Button>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Skeleton className="h-64 lg:col-span-2" />
            <Skeleton className="h-64" />
          </div>
        </div>
      ) : activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* 6 KPI Bento Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard label="Assigned Patients" value={patients.length} icon={Users} helper="Authorized caseload" accent="sky" />
            <StatCard label="Active Plans" value={activePlansCount} icon={ClipboardList} helper="Clinician-approved" accent="teal" />
            <StatCard label="Sessions Completed" value={sessions.length} icon={CheckCircle2} helper="Recorded sessions" accent="sky" />
            <StatCard label="Review Needed" value={attentionPatients.length} icon={AlertCircle} helper="Pain ≥6 or 0 sessions" accent="amber" />
            <StatCard label="Upcoming Visits" value={upcomingAppointments.length} icon={Calendar} helper="Scheduled ahead" accent="teal" />
            <StatCard label="7-Day Activity" value={adherencePct !== null ? `${adherencePct}%` : '—'} icon={Activity} helper="Patients active" accent="sky" />
          </div>

          {/* Bento Row 1: Weekly Chart + Attention Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
                    Weekly Rehabilitation Activity
                  </h2>
                  <p className="text-xs text-slate-500">Actual recorded exercise sessions over the past 7 days</p>
                </div>
                <Badge variant="teal">Measured</Badge>
              </div>
              <ColumnBarChart items={weeklyActivity} height={190} />
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
                  Clinical Review Queue
                </h2>
                <Badge variant={attentionPatients.length ? 'amber' : 'teal'}>{attentionPatients.length}</Badge>
              </div>
              {attentionPatients.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">No patients currently flagged for urgent review.</p>
              ) : (
                <div className="space-y-2">
                  {attentionPatients.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => openPatientDetail(p.id)}
                      className="w-full text-left p-3 rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-900/15 hover:bg-amber-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{p.name}</p>
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          {p.latest_pain_score >= 6 ? `Pain reported: ${p.latest_pain_score}/10` : 'No recorded sessions yet'}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-amber-700 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Bento Row 2: Upcoming Visits + Recent AI Sessions + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming Schedule</h3>
                <button type="button" onClick={() => setActiveTab('calendar')} className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer">
                  Open Calendar
                </button>
              </div>
              {upcomingAppointments.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">No upcoming appointments.</p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingAppointments.slice(0, 4).map((a) => (
                    <div key={a.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{a.patient_name}</p>
                        <p className="text-xs text-slate-500">{new Date(a.scheduled_at).toLocaleString()}</p>
                      </div>
                      <Badge variant="blue" className="capitalize">{a.visit_type.replace('_', ' ')}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent AI Sessions</h3>
                <button type="button" onClick={() => setActiveTab('monitoring')} className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer">
                  Monitor All
                </button>
              </div>
              {sessions.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">No sessions recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {sessions.slice(0, 4).map((s) => (
                    <div key={s.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{s.patient_name}</p>
                        <p className="text-xs text-slate-500">{s.total_reps_completed} reps • {Math.round((s.duration_seconds || 0) / 60)} min</p>
                      </div>
                      <Badge variant="teal">{s.average_confidence ?? '—'}%</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Health Check-Ins</h3>
              {healthLogs.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">No patient check-ins recorded.</p>
              ) : (
                <div className="space-y-2.5">
                  {healthLogs.slice(0, 4).map((l) => (
                    <div key={l.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{l.patient_name}</p>
                        <p className="text-xs text-slate-500">Swelling: {l.swelling} • Fatigue: {l.fatigue_score}/10</p>
                      </div>
                      <Badge variant={l.pain_score >= 6 ? 'amber' : 'neutral'}>Pain {l.pain_score}/10</Badge>
                    </div>
                  ))}
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => setActiveTab('assessments')}>
                  <ClipboardCheck className="h-3.5 w-3.5" /> New Assessment
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setActiveTab('notes')}>
                  <FilePenLine className="h-3.5 w-3.5" /> SOAP Note
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : activeTab === 'patients' && selectedPatientSummary ? (
        <PatientDetailView
          summary={selectedPatientSummary}
          exercises={exercises}
          assessments={assessments}
          notes={notes}
          appointments={appointments}
          onBack={() => setSelectedPatientSummary(null)}
          onDownloadPdf={downloadPatientPdf}
          onSaveMedicalProfile={async (patientId, payload) => {
            await dataService.updateMedicalProfile(patientId, payload);
            addToast('Medical history updated.', 'success');
            openPatientDetail(patientId);
            loadAll();
          }}
          onSaveAssessment={async (patientId, payload) => {
            await dataService.createClinicalAssessment(patientId, payload, user);
            addToast('Clinical assessment saved.', 'success');
            loadAll();
          }}
          onCreatePlan={async (payload) => {
            await dataService.createTreatmentPlan(payload, user);
            addToast('Treatment plan approved and assigned.', 'success');
            openPatientDetail(payload.patient_id);
            loadAll();
          }}
          onCreateNote={async (payload) => {
            await dataService.createClinicalNote(payload, user);
            addToast('SOAP clinical note saved.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'patients' ? (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">Patient Management</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Authorized patients assigned to your physiotherapy caseload.</p>
          </div>

          <Card padding="p-0" className="overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-col md:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search by patient name, email, or condition..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="w-36"
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    { value: 'attention', label: 'Needs Review' },
                    { value: 'stable', label: 'Active & Stable' },
                  ]}
                />
                <Select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-40"
                  options={[
                    { value: 'name', label: 'Sort: Name (A–Z)' },
                    { value: 'pain_desc', label: 'Sort: Highest Pain' },
                    { value: 'sessions_desc', label: 'Sort: Most Sessions' },
                  ]}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[820px]">
                <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Condition / Stage</th>
                    <th className="px-4 py-3">Latest Pain</th>
                    <th className="px-4 py-3">Sessions</th>
                    <th className="px-4 py-3">Last Session</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {pagedPatients.length === 0 ? (
                    <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">No assigned patients match your criteria.</td></tr>
                  ) : (
                    pagedPatients.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 font-bold text-xs flex items-center justify-center shrink-0">
                              {p.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                              <p className="text-xs text-slate-500">ID #{p.id} • {p.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-700 dark:text-slate-200">{p.primary_condition || 'Intake'}</p>
                          <p className="text-xs text-slate-500 capitalize">{p.rehab_stage || 'intake'}</p>
                        </td>
                        <td className="px-4 py-3">
                          {p.latest_pain_score !== null && p.latest_pain_score !== undefined ? (
                            <Badge variant={p.latest_pain_score >= 6 ? 'amber' : 'teal'}>{p.latest_pain_score}/10</Badge>
                          ) : (
                            <span className="text-xs text-slate-400">No log</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{p.completed_sessions || 0}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {p.last_session_at ? new Date(p.last_session_at).toLocaleDateString() : 'Never'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="primary" onClick={() => openPatientDetail(p.id)}>Open Chart</Button>
                            <Button size="sm" variant="ghost" onClick={() => downloadPatientPdf(p.id)} aria-label="Download PDF">
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="p-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
                <span>Page {page} of {totalPages} ({processedPatients.length} patients)</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
                  <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : activeTab === 'assessments' ? (
        <ClinicalAssessmentsModule
          patients={patients}
          assessments={assessments}
          onSaveAssessment={async (patientId, payload) => {
            await dataService.createClinicalAssessment(patientId, payload, user);
            addToast('Clinical assessment saved.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'plans' ? (
        <TreatmentPlanBuilder
          patients={patients}
          exercises={exercises}
          existingPlans={plans}
          onCreatePlan={async (payload) => {
            await dataService.createTreatmentPlan(payload, user);
            addToast('Treatment plan approved and assigned.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'exercises' ? (
        <ExerciseLibraryPanel
          exercises={exercises}
          canManage
          onCreateExercise={async (payload) => {
            await dataService.createExercise(payload, user.email);
            addToast('Exercise added to library.', 'success');
            loadAll();
          }}
          onUpdateExercise={async (id, patch) => {
            await dataService.updateExercise(id, patch, user.email);
            addToast('Exercise updated.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'monitoring' ? (
        <AISessionMonitoringModule sessions={sessions} />
      ) : activeTab === 'appointments' || activeTab === 'calendar' ? (
        <CalendarAppointmentsModule
          appointments={appointments}
          patients={patients}
          initialView={activeTab === 'calendar' ? 'month' : 'list'}
          onCreate={async (payload) => {
            await dataService.createAppointment(payload, user);
            addToast('Appointment scheduled.', 'success');
            loadAll();
          }}
          onUpdate={async (id, patch) => {
            try {
              await dataService.updateAppointment(id, patch, user);
              addToast('Appointment updated.', 'success');
              loadAll();
            } catch (err) {
              addToast(err.message || 'Could not update appointment.', 'error');
            }
          }}
        />
      ) : activeTab === 'messages' ? (
        <MessagingPanel
          currentUser={user}
          peers={patients}
          loadMessages={(peerId) => dataService.getMessages(user.id, peerId)}
          onSend={async (peerId, body) => dataService.sendMessage(user, peerId, body)}
        />
      ) : activeTab === 'notes' ? (
        <ClinicalNotesModule
          patients={patients}
          notes={notes}
          onCreateNote={async (payload) => {
            await dataService.createClinicalNote(payload, user);
            addToast('SOAP clinical note saved.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'analytics' ? (
        <RecoveryAnalyticsModule patients={patients} sessions={sessions} healthLogs={healthLogs} assessments={assessments} />
      ) : activeTab === 'reports' ? (
        <ReportsExportsModule patients={patients} onDownloadPatientPdf={downloadPatientPdf} />
      ) : activeTab === 'notifications' ? (
        <NotificationsPanel
          notifications={notifications}
          onMarkRead={async (id) => {
            await dataService.markNotificationRead(id, user.id);
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
          }}
        />
      ) : activeTab === 'profile' ? (
        <DoctorProfileSettingsModule
          user={user}
          isDemo={isDemo}
          mode="profile"
          onSaveProfile={async (patch) => {
            await dataService.updateDoctorProfile(user.id, patch);
            addToast('Clinician profile saved.', 'success');
          }}
        />
      ) : (
        <DoctorProfileSettingsModule user={user} isDemo={isDemo} mode="settings" />
      )}
    </AppShell>
  );
}
