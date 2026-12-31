import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, Input } from '../ui';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export default function DoctorProfileSettingsModule({ user, isDemo, onSaveProfile, mode = 'profile' }) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    specialty: user?.specialty || 'Orthopaedic Physiotherapy',
    clinic_name: user?.clinic_name || 'PhysioAI Rehabilitation Clinic',
    license_number: user?.license_number || '',
  });
  const [painThreshold, setPainThreshold] = useState(6);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile?.(form);
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'settings') {
    return (
      <div className="space-y-6 max-w-2xl">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Workspace Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200 block mb-2">Theme</span>
              <div className="flex gap-2">
                {['light', 'dark'].map((t) => (
                  <Button key={t} size="sm" variant={theme === t ? 'primary' : 'secondary'} onClick={() => setTheme(t)} className="capitalize">
                    {t}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200 block mb-2">Language</span>
              <div className="flex gap-2">
                <Button size="sm" variant={language === 'en' ? 'primary' : 'secondary'} onClick={() => setLanguage('en')}>English</Button>
                <Button size="sm" variant={language === 'ta' ? 'primary' : 'secondary'} onClick={() => setLanguage('ta')}>தமிழ்</Button>
              </div>
            </div>
          </div>
          <div className="pt-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 block mb-1">
              High Pain Alert Threshold ({painThreshold}/10)
            </label>
            <input type="range" min="4" max="9" value={painThreshold} onChange={(e) => setPainThreshold(Number(e.target.value))} className="w-full accent-sky-700" />
            <p className="text-xs text-slate-500">Flags patients in clinical review queues when reported pain meets or exceeds this score.</p>
          </div>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-600" /> Environment & Data Privacy
            </h3>
            <Badge variant={isDemo ? 'amber' : 'teal'}>{isDemo ? 'Demo Mode' : 'Live API'}</Badge>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isDemo
              ? 'Demo data is isolated in browser localStorage and never mixed with real patient records. Set VITE_DEMO_MODE=false and point VITE_API_URL to your Express + MySQL server for production use.'
              : 'Connected to the authenticated Express v1 API with JWT sessions, role-based access control, and audit logging.'}
          </p>
        </Card>
      </div>
    );
  }

  return (
    <Card className="max-w-2xl">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Clinician Profile</h2>
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Specialty" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
          <Input label="Clinic Name" value={form.clinic_name} onChange={(e) => setForm({ ...form, clinic_name: e.target.value })} />
          <Input label="Registration / License #" value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
        </div>
        <Button type="submit" variant="teal" disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </form>
    </Card>
  );
}
