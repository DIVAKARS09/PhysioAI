import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  HeartPulse,
  Home,
  MessageSquare,
  Play,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { AppointmentsPanel, MessagingPanel, NotificationsPanel } from '../components/clinical/CommunicationPanels';
import { Badge, BarTrendChart, Button, Card, EmptyState, Skeleton, StatCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isDemo } = useAuth();
  const { language, t } = useLanguage();
  const { addToast } = useToast();

  const viewingPatient = location.state?.impersonatedPatient || null;
  const activePatientId = viewingPatient?.id || user?.id;

  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const loadData = useCallback(async () => {
    if (!activePatientId) return;
    setLoading(true);
    try {
      const [sum, appts, notifs] = await Promise.all([
        dataService.getPatientSummary(activePatientId),
        dataService.getAppointments(viewingPatient ? { id: activePatientId, role: 'patient' } : user),
        dataService.getNotifications(activePatientId),
      ]);
      setSummary(sum);
      setAppointments(appts.appointments || []);
      setNotifications(notifs.notifications || []);
    } catch (err) {
      addToast(err.message || 'Failed to load patient records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activePatientId, viewingPatient, user, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activePlan = summary?.plans?.find((p) => p.status === 'active') || summary?.plans?.[0] || null;
  const latestLog = summary?.healthLogs?.[0] || null;
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const painSeries = (summary?.healthLogs || [])
    .slice(0, 7)
    .reverse()
    .map((l) => ({
      label: new Date(l.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: l.pain_score,
    }));

  const fatigueSeries = (summary?.healthLogs || [])
    .slice(0, 7)
    .reverse()
    .map((l) => ({
      label: new Date(l.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: l.fatigue_score,
    }));

  const navItems = [
    { id: 'home', label: t('overview'), icon: Home },
    { id: 'progress', label: t('progress'), icon: TrendingUp },
    { id: 'appointments', label: t('appointments'), icon: Calendar },
    { id: 'messages', label: t('messages'), icon: MessageSquare },
    { id: 'notifications', label: t('notifications'), icon: Bell, badge: unreadCount },
  ];

  const doctorPeers = activePlan?.doctor_id
    ? [{ id: activePlan.doctor_id, name: activePlan.doctor_name || 'Assigned Physiotherapist' }]
    : [];

  return (
    <AppShell
      title={viewingPatient ? `Patient View: ${viewingPatient.name}` : `Hello, ${user?.name || 'Patient'}`}
      subtitle={summary?.profile?.primary_condition || 'Your clinician-prescribed rehabilitation portal'}
      roleLabel={viewingPatient ? 'Doctor Preview' : 'Patient'}
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      isDemoMode={isDemo}
      onSignOut={() => {
        if (viewingPatient) navigate('/doctor-dashboard');
        else {
          logout();
          navigate('/login');
        }
      }}
      headerActions={
        <Button
          size="sm"
          variant="teal"
          onClick={() => navigate('/health-log', { state: { patientId: activePatientId, latestLog } })}
        >
          <HeartPulse className="h-4 w-4" />
          <span className="hidden sm:inline">{t('healthCheckIn')}</span>
        </Button>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : activeTab === 'home' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Prescribed Exercises"
              value={activePlan?.exercises?.length || 0}
              helper={activePlan ? `Plan v${activePlan.version}` : 'Awaiting clinician plan'}
              icon={Play}
            />
            <StatCard
              label="Recorded Sessions"
              value={summary?.sessions?.length || 0}
              helper="Measured / manual sessions"
              icon={ShieldCheck}
            />
            <StatCard
              label="Latest Pain Score"
              value={latestLog ? `${latestLog.pain_score}/10` : '—'}
              helper="Patient-reported"
              icon={HeartPulse}
              badge={latestLog ? <Badge variant={latestLog.pain_score >= 6 ? 'amber' : 'teal'}>Reported</Badge> : null}
            />
            <StatCard
              label="Upcoming Visits"
              value={appointments.filter((a) => a.status === 'scheduled').length}
              helper="Clinic & teleconsultation"
              icon={Calendar}
            />
          </div>

          <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <Badge variant="blue">Active Treatment Plan</Badge>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {activePlan?.title || 'No treatment plan assigned yet'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                {activePlan?.goals || 'Your physiotherapist will assign exercises after your initial rehabilitation assessment.'}
              </p>
              {activePlan?.clinician_notes && (
                <p className="text-xs text-amber-800 dark:text-amber-300 pt-1">
                  <strong>Clinician note:</strong> {activePlan.clinician_notes}
                </p>
              )}
            </div>
            <Button
              size="lg"
              variant="primary"
              disabled={!activePlan?.exercises?.length}
              onClick={() => navigate('/exercise', { state: { plan: activePlan } })}
            >
              <Play className="h-5 w-5" /> {t('startSession')}
            </Button>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Today&apos;s Prescribed Exercises</h3>
              {!activePlan?.exercises?.length ? (
                <EmptyState
                  icon={Play}
                  title="Awaiting prescribed exercises"
                  description="Patients only receive exercises explicitly prescribed by their physiotherapist."
                />
              ) : (
                <div className="space-y-3">
                  {activePlan.exercises.map((ex, i) => (
                    <Card key={ex.id || i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-lg bg-sky-50 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-900 dark:text-white text-base">
                            {language === 'ta' && ex.name_ta ? ex.name_ta : ex.name}
                          </h4>
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {ex.sets} sets × {ex.reps} reps • Rest {ex.rest_seconds}s
                          </p>
                          {ex.weekly_schedule?.length > 0 && (
                            <p className="text-xs text-slate-500 mt-0.5">Days: {ex.weekly_schedule.join(', ')}</p>
                          )}
                          {ex.clinician_instructions && (
                            <p className="text-xs text-teal-700 dark:text-teal-300 mt-1">{ex.clinician_instructions}</p>
                          )}
                        </div>
                      </div>
                      <Badge variant={ex.ai_tracking_compatible ? 'teal' : 'neutral'}>
                        {ex.ai_tracking_compatible ? 'AI Tracked' : 'Guided'}
                      </Badge>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Session History</h3>
              {!summary?.sessions?.length ? (
                <EmptyState icon={TrendingUp} title="No sessions yet" description="Start an AI session to record measured movement data." />
              ) : (
                <div className="space-y-3">
                  {summary.sessions.slice(0, 5).map((s) => (
                    <Card key={s.id} padding="p-4" className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {new Date(s.started_at).toLocaleDateString()}
                        </span>
                        <Badge variant="blue">{Math.round((s.duration_seconds || 0) / 60)} min</Badge>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {s.total_reps_completed} reps • {s.total_sets_completed} sets • Confidence: {s.average_confidence ?? 'N/A'}%
                      </p>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : activeTab === 'progress' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Pain Score Trend (0–10)</h3>
              <Badge variant="blue">Patient-Reported</Badge>
            </div>
            <BarTrendChart items={painSeries} max={10} unit="/10" colorClass="bg-amber-500" />
          </Card>
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Fatigue Trend (0–10)</h3>
              <Badge variant="blue">Patient-Reported</Badge>
            </div>
            <BarTrendChart items={fatigueSeries} max={10} unit="/10" colorClass="bg-teal-600" />
          </Card>
        </div>
      ) : activeTab === 'appointments' ? (
        <AppointmentsPanel appointments={appointments} canCreate={false} />
      ) : activeTab === 'messages' ? (
        <MessagingPanel
          currentUser={user}
          peers={doctorPeers}
          loadMessages={(peerId) => dataService.getMessages(user.id, peerId)}
          onSend={async (peerId, body) => dataService.sendMessage(user, peerId, body)}
        />
      ) : (
        <NotificationsPanel
          notifications={notifications}
          onMarkRead={async (id) => {
            await dataService.markNotificationRead(id, activePatientId);
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
          }}
        />
      )}
    </AppShell>
  );
}
