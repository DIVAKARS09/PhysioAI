import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { Badge, Button, Card } from '../components/ui';

export default function HealthLogEntry() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToast } = useToast();

  const targetPatientId = location.state?.patientId || user?.id;
  const latest = location.state?.latestLog;

  const [pain, setPain] = useState(latest?.pain_score ?? 2);
  const [fatigue, setFatigue] = useState(latest?.fatigue_score ?? 2);
  const [swelling, setSwelling] = useState(latest?.swelling || 'none');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetPatientId) return;
    setSaving(true);
    try {
      await dataService.submitHealthLog({
        patient_id: targetPatientId,
        pain_score: Number(pain),
        fatigue_score: Number(fatigue),
        swelling,
        notes: notes.trim(),
      });
      addToast('Daily health check-in recorded (patient-reported).', 'success');
      navigate(-1);
    } catch (err) {
      addToast(err.message || 'Could not save check-in.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <Card padding="p-6 md:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Daily Health Check-In</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Record how you feel today so your physiotherapist can review real symptom trends.
              </p>
            </div>
            <Badge variant="blue">Patient-Reported</Badge>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="pain-slider" className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Pain Level
                </label>
                <span className="text-lg font-bold text-sky-700 dark:text-sky-300">{pain} / 10</span>
              </div>
              <input
                id="pain-slider"
                type="range"
                min="0"
                max="10"
                value={pain}
                onChange={(e) => setPain(e.target.value)}
                className="w-full accent-sky-700"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>0 — No pain</span>
                <span>5 — Moderate</span>
                <span>10 — Severe</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="fatigue-slider" className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Fatigue Level
                </label>
                <span className="text-lg font-bold text-teal-700 dark:text-teal-300">{fatigue} / 10</span>
              </div>
              <input
                id="fatigue-slider"
                type="range"
                min="0"
                max="10"
                value={fatigue}
                onChange={(e) => setFatigue(e.target.value)}
                className="w-full accent-teal-600"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>0 — Well rested</span>
                <span>10 — Exhausted</span>
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">Joint Swelling</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['none', 'mild', 'moderate', 'severe'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSwelling(level)}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-medium capitalize cursor-pointer ${
                      swelling === level
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="health-notes" className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
                Notes / Symptom Location
              </label>
              <textarea
                id="health-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe any stiffness, discomfort, or improvements..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" size="lg" disabled={saving} className="w-full">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Check-In'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
