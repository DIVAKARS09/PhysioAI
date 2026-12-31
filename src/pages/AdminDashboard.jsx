import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileClock, Settings, ShieldCheck, Users } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Badge, Button, Card, Select, Skeleton, StatCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout, isDemo } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ users: [], auditLogs: [], settings: [] });
  const [assignDoctor, setAssignDoctor] = useState('');
  const [assignPatient, setAssignPatient] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dataService.getAdminOverview();
      setData(res);
      const doc = res.users.find((u) => u.role === 'doctor');
      const pat = res.users.find((u) => u.role === 'patient');
      if (doc) setAssignDoctor(doc.id);
      if (pat) setAssignPatient(pat.id);
    } catch (err) {
      addToast(err.message || 'Failed to load admin console.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    load();
  }, [load]);

  const doctors = data.users.filter((u) => u.role === 'doctor');
  const patients = data.users.filter((u) => u.role === 'patient');

  const navItems = [
    { id: 'users', label: 'Users & Assignments', icon: Users },
    { id: 'audit', label: 'Audit Logs', icon: FileClock },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <AppShell
      title="Administrator Console"
      subtitle="Access governance, doctor-patient assignments, and audit logs"
      roleLabel="Admin"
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
        <Skeleton className="h-64" />
      ) : activeTab === 'users' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Total Users" value={data.users.length} icon={Users} />
            <StatCard label="Physiotherapists" value={doctors.length} icon={ShieldCheck} />
            <StatCard label="Patients" value={patients.length} icon={Users} />
          </div>

          <Card>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Assign Patient to Doctor</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <Select label="Doctor" value={assignDoctor} onChange={(e) => setAssignDoctor(e.target.value)} options={doctors.map((d) => ({ value: d.id, label: d.name }))} />
              <Select label="Patient" value={assignPatient} onChange={(e) => setAssignPatient(e.target.value)} options={patients.map((p) => ({ value: p.id, label: p.name }))} />
              <Button
                variant="teal"
                disabled={!assignDoctor || !assignPatient}
                onClick={async () => {
                  await dataService.assignDoctorPatient(assignDoctor, assignPatient);
                  addToast('Doctor-patient assignment updated.', 'success');
                  load();
                }}
              >
                Save Assignment
              </Button>
            </div>
          </Card>

          <Card padding="p-0" className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="px-4 py-3"><Badge variant={u.role === 'admin' ? 'blue' : u.role === 'doctor' ? 'teal' : 'neutral'}>{u.role}</Badge></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 capitalize">{u.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : activeTab === 'audit' ? (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Resource</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {data.auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{l.actor_email || 'system'}</td>
                  <td className="px-4 py-3"><Badge variant="blue">{l.action}</Badge></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{l.resource_type}#{l.resource_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <Card className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Application Settings</h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {data.settings.map((s) => (
              <div key={s.setting_key} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{s.setting_key}</span>
                <span className="text-sm text-slate-900 dark:text-white">{JSON.stringify(s.setting_value)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </AppShell>
  );
}
