import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, Globe, Loader2, Moon, ShieldCheck, Stethoscope, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { DEMO_ACCOUNTS, dataService } from '../services/dataService';
import { Badge, Button, Card, Input } from '../components/ui';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register, isDemo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { addToast } = useToast();

  const [mode, setMode] = useState('login'); // login | register | forgot
  const [role, setRole] = useState('patient');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const routeForRole = (assignedRole) => {
    if (assignedRole === 'admin') return '/admin-dashboard';
    if (assignedRole === 'doctor') return '/doctor-dashboard';
    return '/patient-dashboard';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'forgot') {
        const res = await dataService.requestPasswordReset(email);
        addToast(res.message || 'Reset request submitted.', 'info');
        setMode('login');
        return;
      }

      if (mode === 'register') {
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        if (!acceptedConsent) throw new Error('You must accept data processing consent to continue.');
        const user = await register({
          name,
          email,
          phone,
          password,
          role,
          preferred_language: language,
          accepted_consent: acceptedConsent,
        });
        addToast('Account created. Verification email flow prepared.', 'success');
        navigate(routeForRole(user.role));
        return;
      }

      const user = await login({ email, password });
      addToast(`Welcome back, ${user.name}.`, 'success');
      navigate(routeForRole(user.role));
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoRole) => {
    const acc = DEMO_ACCOUNTS[demoRole];
    if (!acc) return;
    setRole(demoRole);
    setMode('login');
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-sky-700 text-white flex items-center justify-center">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">{t('brand')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('tagline')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isDemo ? 'amber' : 'teal'} className="hidden sm:inline-flex">
            {isDemo ? t('demoBadge') : t('liveBadge')}
          </Badge>
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" /> {language === 'en' ? 'தமிழ்' : 'EN'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="hidden lg:block space-y-5 pr-4">
            <Badge variant="teal">Clinician-Supervised AI Rehabilitation</Badge>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
              Structured physiotherapy tracking, personalized treatment plans, and guided sessions.
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Built for patients, physiotherapists, and clinic administrators with real-time MediaPipe pose geometry,
              bilingual English & Tamil voice guidance, and clear separation of measured, patient-reported, and clinician-assessed data.
            </p>
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Clinical Safety Notice:</strong> {t('disclaimer')}
            </div>
          </div>

          <Card padding="p-6 sm:p-8" className="shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {mode === 'login' ? 'Sign in to your portal' : mode === 'register' ? 'Create an account' : 'Password recovery'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {mode === 'forgot'
                  ? 'Enter your email address to request a recovery token.'
                  : 'Access your assigned rehabilitation workspace securely.'}
              </p>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 mb-5">
                <button
                  type="button"
                  onClick={() => setRole('patient')}
                  className={`flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium cursor-pointer ${
                    role === 'patient' ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <User className="h-4 w-4" /> Patient
                </button>
                <button
                  type="button"
                  onClick={() => setRole('doctor')}
                  className={`flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium cursor-pointer ${
                    role === 'doctor' ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Stethoscope className="h-4 w-4" /> Doctor
                </button>
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20 p-3 text-sm text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <Input id="name" label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Karthik Subramanian" />
                  <Input id="phone" label="Phone Number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98400 00000" />
                </>
              )}

              <Input id="email" label="Email Address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@clinic.org" />

              {mode !== 'forgot' && (
                <Input
                  id="password"
                  label="Password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              )}

              {mode === 'register' && (
                <>
                  <Input
                    id="confirmPassword"
                    label="Confirm Password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={acceptedConsent}
                      onChange={(e) => setAcceptedConsent(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      I consent to processing my rehabilitation logs and profile data for clinician-supervised care. Camera analysis remains opt-in inside exercise sessions.
                    </span>
                  </label>
                </>
              )}

              <Button type="submit" disabled={submitting} size="lg" className="w-full">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Request Recovery Link'}
              </Button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode(mode === 'register' ? 'login' : 'register');
                }}
                className="font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                {mode === 'register' ? 'Already have an account? Sign in' : 'Need an account? Register'}
              </button>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('forgot');
                  }}
                  className="text-slate-500 hover:text-slate-700 dark:text-slate-400 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>

            {isDemo && mode === 'login' && (
              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Demo Mode Quick Fill (Password: Password123)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <Button size="sm" variant="secondary" onClick={() => fillDemo('patient')}>
                    <User className="h-3.5 w-3.5" /> Patient
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => fillDemo('doctor')}>
                    <Stethoscope className="h-3.5 w-3.5" /> Doctor
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => fillDemo('admin')}>
                    <ShieldCheck className="h-3.5 w-3.5" /> Admin
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
