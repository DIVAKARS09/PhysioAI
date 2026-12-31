import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  BookOpen,
  Calendar,
  ClipboardList,
  Download,
  FileText,
  MessageSquare,
  Search,
  Users,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ExerciseLibraryPanel from '../components/clinical/ExerciseLibraryPanel';
import TreatmentPlanBuilder from '../components/clinical/TreatmentPlanBuilder';
import { AppointmentsPanel, MessagingPanel, NotificationsPanel } from '../components/clinical/CommunicationPanels';
import { Badge, BarTrendChart, Button, Card, EmptyState, Skeleton, StatCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { exportExcelCsv, exportPatientPdf } from '../services/reportExport';

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { user, logout, isDemo } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('patients');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPain, setFilterPain] = useState('all');

  const [patients, setPatients] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedSummary, setSelectedSummary] = useState(null);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [pts, exs, appts, notifs] = await Promise.all([
        dataService.getDoctorPatients(user),
        dataService.getExercises(),
        dataService.getAppointments(user),
        dataService.getNotifications(user.id),
      ]);
      setPatients(pts.patients || []);
      setExercises(exs.exercises || []);
      setAppointments(appts.appointments || []);
      setNotifications(notifs.notifications || []);
    } catch (err) {
      addToast(err.message || 'Could not load clinic data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredPatients = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q) || (p.primary_condition || '').toLowerCase().includes(q);
    const matchesFilter =
      filterPain === 'all'
        ? true
        : filterPain === 'attention'
        ? (p.latest_pain_score ?? 0) >= 6 || p.completed_sessions === 0
        : (p.latest_pain_score ?? 0) < 6;
    return matchesSearch && matchesFilter;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalRecordedSessions = patients.reduce((sum, p) => sum + (Number(p.completed_sessions) || 0), 0);
  const attentionCount = patients.filter((p) => (p.latest_pain_score ?? 0) >= 6).length;

  const openPatientReport = async (patientId, download = false) => {
    try {
      const sum = await dataService.getPatientSummary(patientId);
      setSelectedSummary(sum);
      if (download) {
        exportPatientPdf({
          patient: sum.profile,
          medicalProfile: sum.profile,
          healthLogs: sum.healthLogs,
          sessions: sum.sessions,
          isDemo,
        });
        addToast('Patient PDF report downloaded.', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Failed to load patient summary.', 'error');
    }
  };

  const handleExportCsv = () => {
    exportExcelCsv({
      filename: `PhysioAI_Patients_${new Date().toISOString().slice(0, 10)}`,
      headers: ['Name', 'Email', 'Condition', 'Stage', 'Latest Pain (0-10)', 'Latest Fatigue (0-10)', 'Recorded Sessions'],
      rows: patients.map((p) => [
        p.name,
        p.email,
        p.primary_condition || '',
        p.rehab_stage || '',
        p.latest_pain_score ?? '',
        p.latest_fatigue_score ?? '',
        p.completed_sessions ?? 0,
      ]),
    });
    addToast('Excel-compatible CSV exported.', 'success');
  };

  const navItems = [
    { id: 'patients', label: t('patients'), icon: Users },
    { id: 'exercises', label: t('exercises'), icon: BookOpen },
    { id: 'plans', label: t('treatmentPlans'), icon: ClipboardList },
    { id: 'analytics', label: t('analytics'), icon: Activity },
    { id: 'appointments', label: t('appointments'), icon: Calendar },
    { id: 'messages', label: t('messages'), icon: MessageSquare },
    { id: 'reports', label: t('reports'), icon: FileText },
    { id: 'notifications', label: t('notifications'), icon: Bell, badge: unreadCount },
  ];

  return (
    <AppShell
      title="Clinician Portal"
      subtitle={`Welcome, ${user?.name || 'Doctor'} — Assigned patient oversight`}
      roleLabel="Physiotherapist"
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      isDemoMode={isDemo}
      onSignOut={() => {
        logout();
        navigate('/login');
      }}
    >
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : activeTab === 'patients' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Assigned Patients" value={patients.length} helper="Authorized access only" icon={Users} />
            <StatCard label="Recorded Sessions" value={totalRecordedSessions} helper="Measured AI / manual" icon={Activity} />
            <StatCard label="High Pain Alerts (>=6)" value={attentionCount} helper="Patient-reported check-ins" icon={Bell} />
            <StatCard label="Scheduled Visits" value={appointments.length} helper="Clinic & teleconsultation" icon={Calendar} />
          </div>

          <Card padding="p-0" className="overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search assigned patients..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="flex gap-2">
                {['all', 'attention', 'stable'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilterPain(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                      filterPain === key
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Condition</th>
                    <th className="px-4 py-3">Pain (Reported)</th>
                    <th className="px-4 py-3">Sessions</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {filteredPatients.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-slate-500">
                        No assigned patients match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPatients.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.email}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.primary_condition || 'Intake'}</td>
                        <td className="px-4 py-3">
                          {p.latest_pain_score !== null && p.latest_pain_score !== undefined ? (
                            <Badge variant={p.latest_pain_score >= 6 ? 'amber' : 'teal'}>{p.latest_pain_score}/10</Badge>
                          ) : (
                            <span className="text-xs text-slate-400">No log</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{p.completed_sessions || 0}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => navigate('/patient-dashboard', { state: { impersonatedPatient: { id: p.id, name: p.name } } })}
                            >
                              Open View
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => openPatientReport(p.id, true)}>
                              <Download className="h-4 w-4" /> PDF
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {selectedSummary && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">Clinical Snapshot: {selectedSummary.profile.name}</h3>
                <Badge variant="neutral">Clinician-Assessed</Badge>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{selectedSummary.profile.baseline_assessment || 'No baseline note recorded.'}</p>
            </Card>
          )}
        </div>
      ) : activeTab === 'exercises' ? (
        <ExerciseLibraryPanel
          exercises={exercises}
          canManage
          onCreateExercise={async (payload) => {
            await dataService.createExercise(payload, user.email);
            addToast('Exercise added to library.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'plans' ? (
        <TreatmentPlanBuilder
          patients={patients}
          exercises={exercises}
          onCreatePlan={async (payload) => {
            await dataService.createTreatmentPlan(payload, user);
            addToast('New versioned treatment plan assigned.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'analytics' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Patient Pain Comparison</h3>
              <Badge variant="blue">Patient-Reported</Badge>
            </div>
            <BarTrendChart
              items={patients.filter((p) => p.latest_pain_score !== null).map((p) => ({ label: p.name.split(' ')[0], value: p.latest_pain_score }))}
              max={10}
              unit="/10"
              colorClass="bg-amber-500"
            />
          </Card>
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Recorded Sessions per Patient</h3>
              <Badge variant="teal">Measured</Badge>
            </div>
            <BarTrendChart
              items={patients.map((p) => ({ label: p.name.split(' ')[0], value: p.completed_sessions || 0 }))}
              colorClass="bg-sky-700"
            />
          </Card>
        </div>
      ) : activeTab === 'appointments' ? (
        <AppointmentsPanel
          appointments={appointments}
          patients={patients}
          canCreate
          onCreate={async (payload) => {
            await dataService.createAppointment(payload, user);
            addToast('Appointment scheduled.', 'success');
            loadAll();
          }}
        />
      ) : activeTab === 'messages' ? (
        <MessagingPanel
          currentUser={user}
          peers={patients}
          loadMessages={(peerId) => dataService.getMessages(user.id, peerId)}
          onSend={async (peerId, body) => dataService.sendMessage(user, peerId, body)}
        />
      ) : activeTab === 'reports' ? (
        <Card className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Clinical Report Exports</h3>
              <p className="text-sm text-slate-500">Exports clearly distinguish measured, patient-reported, and clinician-assessed records.</p>
            </div>
            <Button variant="teal" onClick={handleExportCsv}>
              <Download className="h-4 w-4" /> Export Excel (CSV)
            </Button>
          </div>
          {patients.length === 0 ? (
            <EmptyState icon={FileText} title="No patients assigned" description="Assigned patient reports will appear here." />
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-700">
              {patients.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.primary_condition || 'Intake'} • {p.completed_sessions || 0} sessions</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => openPatientReport(p.id, true)}>
                    <Download className="h-3.5 w-3.5" /> Patient PDF
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <NotificationsPanel
          notifications={notifications}
          onMarkRead={async (id) => {
            await dataService.markNotificationRead(id, user.id);
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
          }}
        />
      )}
    </AppShell>
  );
}
