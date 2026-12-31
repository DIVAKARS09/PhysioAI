import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import AITracker from '../components/ai/AITracker';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import {
  createVoiceCommandListener,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
} from '../services/voiceAssistant';
import { DEFAULT_EXERCISE_LIBRARY } from '../shared/exerciseCatalog';
import { Badge, Button, Card } from '../components/ui';

export default function ExerciseSession() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { addToast } = useToast();

  const plan = location.state?.plan || null;
  const exercises =
    plan?.exercises?.length > 0
      ? plan.exercises
      : DEFAULT_EXERCISE_LIBRARY.filter((e) => e.ai_tracking_compatible).slice(0, 4).map((e) => ({
          ...e,
          sets: e.default_sets,
          reps: e.default_reps,
          rest_seconds: e.default_rest_seconds,
        }));

  const [exerciseIdx, setExerciseIdx] = useState(0);
  const current = exercises[exerciseIdx];

  const [status, setStatus] = useState('idle'); // idle | running | paused | resting | summary
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [sessionStartedAt, setSessionStartedAt] = useState(null);
  const [completedAssessments, setCompletedAssessments] = useState([]);

  const [telemetry, setTelemetry] = useState({
    pausedForConfidence: false,
    guidance: 'Position yourself in frame and click Start Session.',
    confidencePct: 0,
    phase: 'ready',
    leftAngle: null,
    rightAngle: null,
    primaryAngle: null,
    symmetryPct: null,
    repsInSet: 0,
    totalReps: 0,
    completedSets: 0,
    warnings: [],
  });

  // Voice assistant settings
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceRate, setVoiceRate] = useState(0.95);
  const [voiceVolume, setVoiceVolume] = useState(1);
  const [micActive, setMicActive] = useState(false);
  const [micStatus, setMicStatus] = useState(isSpeechRecognitionSupported() ? 'idle' : 'unsupported');
  const listenerRef = useRef(null);
  const engineRef = useRef(null);

  const say = useCallback(
    (msg) => speakText(msg, { language, enabled: voiceEnabled, rate: voiceRate, volume: voiceVolume }),
    [language, voiceEnabled, voiceRate, voiceVolume]
  );

  // Elapsed session clock
  useEffect(() => {
    if (status !== 'running' && status !== 'resting') return undefined;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  // Rest countdown clock
  useEffect(() => {
    if (status !== 'resting') return undefined;
    const id = setTimeout(() => {
      if (restLeft <= 1) {
        setRestLeft(0);
        setStatus('running');
        say(language === 'ta' ? 'ஓய்வு நேரம் முடிந்தது. அடுத்த தொகுப்பை தொடங்குங்கள்.' : 'Rest finished. Begin your next set.');
      } else {
        setRestLeft((r) => r - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [status, restLeft, language, say]);

  const handleEngineReady = useCallback((engine) => {
    engineRef.current = engine;
  }, []);

  const captureCurrentAssessment = useCallback(() => {
    if (!engineRef.current || !current) return null;
    const summary = engineRef.current.getSummary();
    return {
      exercise_id: current.exercise_id || current.id,
      exercise_name: current.name,
      ...summary,
    };
  }, [current]);

  const handleTelemetry = useCallback(
    (data) => {
      setTelemetry(data);
      if (!data.event) return;

      if (data.event.type === 'rep_complete') {
        say(`${t('repCompleted')} ${data.event.repsInSet}`);
      } else if (data.event.type === 'set_complete') {
        const restSecs = Number(current?.rest_seconds) || 45;
        setRestLeft(restSecs);
        setStatus('resting');
        say(`${t('setCompleted')}. ${t('restTime')} ${restSecs} seconds.`);
      } else if (data.event.type === 'exercise_complete') {
        say(language === 'ta' ? 'பயிற்சி முடிந்தது.' : 'Exercise complete. Tap next exercise or stop to save.');
        addToast(`${current.name} completed.`, 'success');
      }
    },
    [current, language, say, t, addToast]
  );

  const handleStart = useCallback(() => {
    if (!sessionStartedAt) setSessionStartedAt(new Date().toISOString());
    setStatus('running');
    say(t('sessionStarted'));
  }, [sessionStartedAt, say, t]);

  const handlePause = useCallback(() => {
    setStatus('paused');
    say(t('sessionPaused'));
  }, [say, t]);

  const handleStopAndSave = useCallback(async () => {
    stopSpeaking();
    listenerRef.current?.stop();
    setMicActive(false);

    const currentSnapshot = captureCurrentAssessment();
    const allAssessments = [...completedAssessments];
    if (currentSnapshot && (currentSnapshot.reps_completed > 0 || currentSnapshot.rom_avg_deg !== null)) {
      allAssessments.push(currentSnapshot);
    }
    setCompletedAssessments(allAssessments);
    setStatus('summary');

    if (user?.id) {
      try {
        const avgConf = allAssessments.filter((a) => a.tracking_confidence_pct !== null);
        const average_confidence = avgConf.length
          ? Math.round((avgConf.reduce((s, a) => s + a.tracking_confidence_pct, 0) / avgConf.length) * 10) / 10
          : null;

        await dataService.recordSession({
          patient_id: user.id,
          plan_id: plan?.id || null,
          started_at: sessionStartedAt || new Date().toISOString(),
          duration_seconds: elapsedSec,
          status: 'completed',
          average_confidence,
          assessments: allAssessments,
        });
        addToast('Exercise session saved.', 'success');
      } catch (err) {
        addToast(err.message || 'Could not save session.', 'error');
      }
    }
  }, [captureCurrentAssessment, completedAssessments, elapsedSec, plan, sessionStartedAt, user, addToast]);

  // Toggle voice command recognition
  const toggleMic = () => {
    if (!isSpeechRecognitionSupported()) return;
    if (micActive) {
      listenerRef.current?.stop();
      setMicActive(false);
      return;
    }
    listenerRef.current = createVoiceCommandListener({
      language,
      onCommand: (action) => {
        if (action === 'start' || action === 'resume') handleStart();
        else if (action === 'pause') handlePause();
        else if (action === 'stop') handleStopAndSave();
      },
      onStatusChange: (s) => setMicStatus(s),
    });
    listenerRef.current?.start();
    setMicActive(true);
  };

  useEffect(() => {
    return () => {
      stopSpeaking();
      listenerRef.current?.stop();
    };
  }, []);

  const switchExercise = (delta) => {
    const nextIdx = exerciseIdx + delta;
    if (nextIdx < 0 || nextIdx >= exercises.length) return;
    const snap = captureCurrentAssessment();
    if (snap && (snap.reps_completed > 0 || snap.rom_avg_deg !== null)) {
      setCompletedAssessments((prev) => [...prev, snap]);
    }
    setExerciseIdx(nextIdx);
    setTelemetry((prev) => ({ ...prev, repsInSet: 0, totalReps: 0, completedSets: 0, primaryAngle: null, leftAngle: null, rightAngle: null, symmetryPct: null }));
    if (status === 'resting') setStatus('running');
  };

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (status === 'summary') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 flex items-center justify-center">
        <Card className="max-w-2xl w-full space-y-5" padding="p-6 md:p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Session Summary</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Duration: {formatClock(elapsedSec)} • Recorded from live camera geometry (no simulated reps)
              </p>
            </div>
            <Badge variant="teal">Completed</Badge>
          </div>

          {completedAssessments.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-300 py-4">
              No measured repetitions were captured during this session. Ensure full-body framing and lighting during your next session.
            </p>
          ) : (
            <div className="space-y-3">
              {completedAssessments.map((a, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">{a.exercise_name}</span>
                    <Badge variant={a.data_source === 'measured_ai' ? 'blue' : 'neutral'}>
                      {a.data_source === 'measured_ai' ? 'Measured AI' : 'Manual Fallback'}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Reps: <strong>{a.reps_completed}</strong> • Sets: <strong>{a.sets_completed}</strong> • Avg Confidence:{' '}
                    <strong>{a.tracking_confidence_pct ?? 'N/A'}%</strong>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ROM: {a.rom_min_deg ?? '—'}° to {a.rom_max_deg ?? '—'}° (avg {a.rom_avg_deg ?? '—'}°) • Symmetry: {a.left_right_symmetry_pct ?? '—'}%
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
            {t('disclaimer')}
          </p>

          <Button onClick={() => navigate(user?.role === 'doctor' ? '/doctor-dashboard' : '/patient-dashboard')} className="w-full">
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                {language === 'ta' && current?.name_ta ? current.name_ta : current?.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Exercise {exerciseIdx + 1} of {exercises.length} • {current?.camera_position || 'Full body in frame'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="blue"><Timer className="h-3.5 w-3.5" /> {formatClock(elapsedSec)}</Badge>
            <Badge variant={telemetry.confidencePct >= 55 ? 'teal' : 'amber'}>
              Confidence {telemetry.confidencePct}%
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Live Studio Preview */}
          <div className="lg:col-span-2 space-y-4">
            <AITracker
              exercise={current}
              isRunning={status === 'running'}
              isPaused={status === 'paused' || status === 'resting'}
              onTelemetry={handleTelemetry}
              onEngineReady={handleEngineReady}
            />

            {status === 'resting' && (
              <Card className="border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-900/20 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">{t('restTime')}</p>
                  <p className="text-3xl font-bold text-teal-900 dark:text-white">{restLeft}s</p>
                </div>
                <Button variant="teal" size="sm" onClick={() => setStatus('running')}>Skip Rest</Button>
              </Card>
            )}

            {/* Primary Controls */}
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={exerciseIdx === 0} onClick={() => switchExercise(-1)}>
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <Button variant="secondary" size="sm" disabled={exerciseIdx >= exercises.length - 1} onClick={() => switchExercise(1)}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                {status === 'running' ? (
                  <Button variant="secondary" onClick={handlePause}>
                    <Pause className="h-4 w-4" /> Pause
                  </Button>
                ) : (
                  <Button onClick={handleStart}>
                    <Play className="h-4 w-4" /> {status === 'paused' ? 'Resume' : 'Start Session'}
                  </Button>
                )}
                <Button variant="danger" onClick={handleStopAndSave}>
                  <Square className="h-4 w-4" /> Stop & Save
                </Button>
              </div>
            </Card>
          </div>

          {/* Right Telemetry & Instructions Rail */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Card>
                <p className="text-xs font-semibold uppercase text-slate-500">Reps (Set)</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  {telemetry.repsInSet}
                  <span className="text-base font-medium text-slate-400"> / {current?.reps || 10}</span>
                </p>
              </Card>
              <Card>
                <p className="text-xs font-semibold uppercase text-slate-500">Sets Done</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  {telemetry.completedSets}
                  <span className="text-base font-medium text-slate-400"> / {current?.sets || 2}</span>
                </p>
              </Card>
              <Card>
                <p className="text-xs font-semibold uppercase text-slate-500">Joint Angle</p>
                <p className="text-2xl font-bold text-sky-700 dark:text-sky-300 mt-1">
                  {telemetry.primaryAngle !== null ? `${telemetry.primaryAngle}°` : '—'}
                </p>
                <p className="text-[11px] text-slate-500">
                  L: {telemetry.leftAngle ?? '—'}° • R: {telemetry.rightAngle ?? '—'}°
                </p>
              </Card>
              <Card>
                <p className="text-xs font-semibold uppercase text-slate-500">Symmetry</p>
                <p className="text-2xl font-bold text-teal-700 dark:text-teal-300 mt-1">
                  {telemetry.symmetryPct !== null ? `${telemetry.symmetryPct}%` : '—'}
                </p>
                <p className="text-[11px] text-slate-500 capitalize">Phase: {telemetry.phase.replace('_', ' ')}</p>
              </Card>
            </div>

            <Card className={telemetry.pausedForConfidence || telemetry.warnings.length ? 'border-amber-300 dark:border-amber-700' : ''}>
              <div className="flex items-start gap-2.5">
                {telemetry.pausedForConfidence || telemetry.warnings.length ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <Activity className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Posture Guidance</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{telemetry.guidance}</p>
                </div>
              </div>
            </Card>

            {/* Voice Assistant Panel */}
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{t('voiceAssistant')} ({language === 'ta' ? 'தமிழ்' : 'English'})</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVoiceEnabled((v) => !v)}
                    aria-label="Toggle voice guidance"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    {voiceEnabled ? <Volume2 className="h-4 w-4 text-sky-700" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMic}
                    disabled={micStatus === 'unsupported'}
                    aria-label="Toggle voice commands"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
                  >
                    {micActive ? <Mic className="h-4 w-4 text-teal-600" /> : <MicOff className="h-4 w-4 text-slate-400" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
                <label className="space-y-1">
                  <span>Speed ({voiceRate.toFixed(2)}x)</span>
                  <input type="range" min="0.7" max="1.3" step="0.05" value={voiceRate} onChange={(e) => setVoiceRate(Number(e.target.value))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <span>Volume ({Math.round(voiceVolume * 100)}%)</span>
                  <input type="range" min="0" max="1" step="0.1" value={voiceVolume} onChange={(e) => setVoiceVolume(Number(e.target.value))} className="w-full" />
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                {micStatus === 'unsupported'
                  ? 'Voice commands unavailable in this browser — use manual controls.'
                  : t('voiceCommandsHint')}
              </p>
            </Card>

            {/* Exercise Demo & Instructions */}
            <Card className="space-y-3">
              {current?.media_url && (
                <img
                  src={current.media_url}
                  alt={`${current.name} demo`}
                  className="w-full h-36 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              )}
              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {(language === 'ta' && current?.instructions_ta?.length ? current.instructions_ta : current?.instructions || []).map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              {current?.precautions && (
                <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 rounded-md p-2">
                  {current.precautions}
                </p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
