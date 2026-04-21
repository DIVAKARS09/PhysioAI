import { useEffect, useState, useRef } from 'react';
import { Camera, Mic, Activity, ArrowLeft, Pause, Play, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AITracker from '../components/AITracker';
import exercisePlan from '../shared/exercisePlan.json';

export default function ExerciseSession() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [reps, setReps] = useState(0);
  const [feedback, setFeedback] = useState('Position yourself in frame to start.');
  const [isGoodForm, setIsGoodForm] = useState(true);
  const lastInstructionRef = useRef('');
  const issueLabelRef = useRef('');
  const [exerciseComplete, setExerciseComplete] = useState(false);
  const currentExercise = exercisePlan[Math.min(currentExerciseIndex, exercisePlan.length - 1)];

  // Camera initialized securely and efficiently within AITracker.jsx via react-webcam's optimized hooks

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        if (transcript.includes('pause')) {
          setIsActive(false);
          setFeedback('Voice Command Received: Session Paused.');
          speakInstruction(['Session paused.', 'Take a deep breath before resuming.']);
        } else if (transcript.includes('start')) {
          setIsActive(true);
          setFeedback('Voice Command Received: Starting tracking.');
          speakInstruction(['Starting tracking.', 'Keep your back straight as you settle in.']);
        }
      };
      try { recognition.start(); } catch (e) {}
      return () => recognition.stop();
    }
  }, []);

  const speakInstruction = (steps = []) => {
    if (!steps.length || typeof window === 'undefined' || !window.speechSynthesis) return;
    const message = steps.map((step, index) => `Step ${index + 1}: ${step}`).join(' ');
    if (lastInstructionRef.current === message) return;
    lastInstructionRef.current = message;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const speakCurrentExerciseInstructions = (exercise = currentExercise) => {
    const steps = exercise.symInstructions?.length ? exercise.symInstructions : exercise.instructions;
    if (!steps?.length) return;
    speakInstruction(steps);
  };

  const issueNextStepMap = {
    'Left knee is drifting outward': [
      'Bring your left knee in line with your hip and ankle.',
      'Engage the glutes and lower with a controlled tempo.'
    ],
    'Right knee is drifting outward': [
      'Keep your right knee tracking over the toes.',
      'Press through both heels as you rise.'
    ],
    'Torso leaning right': [
      'Shift your center of gravity back to middle.',
      'Pull the right shoulder down and lengthen the spine.'
    ],
    'Torso leaning left': [
      'Center your torso by drawing both shoulders back.',
      'Maintain a braced core while continuing the rep.'
    ],
    'Left hip is dropping': [
      'Lift your left hip so both sides sit level.',
      'Drive the left glute upward before the next rep.'
    ],
    'Right hip is dropping': [
      'Raise your right hip until the pelvis is square.',
      'Balance weight evenly on both feet.'
    ]
  };

  const handleIssueUpdate = (issue) => {
    const label = issue?.label || '';
    const hasIssue = Boolean(label);
    if (!hasIssue && issueLabelRef.current === '') return;
    issueLabelRef.current = label;

    if (!hasIssue) {
      setIsGoodForm(true);
      setFeedback('Form looks good. Keep breathing steadily.');
      return;
    }

    setIsGoodForm(false);
    setFeedback(`Warning: ${label}`);
    const steps = issueNextStepMap[label] ?? ['Return to the neutral position before continuing.'];
    speakInstruction(steps);
  };

  const advanceToNextExercise = () => {
    const nextIndex = currentExerciseIndex + 1;
    setExerciseComplete(false);
    if (nextIndex >= exercisePlan.length) {
      setFeedback('All exercises completed! Great focus today.');
      setIsActive(false);
      speakInstruction(['Session complete. Take a breath, stretch lightly, and hydrate.']);
      return;
    }

    const upcomingExercise = exercisePlan[nextIndex];
    setCurrentExerciseIndex(nextIndex);
    setReps(0);
    setFeedback(`Next: ${upcomingExercise.name}. ${upcomingExercise.focus}.`);
    speakInstruction([
      `Now perform ${upcomingExercise.name}.`,
      `Focus: ${upcomingExercise.focus}.`,
      ...(upcomingExercise.symInstructions?.length ? upcomingExercise.symInstructions : upcomingExercise.instructions ?? [])
    ]);
  };

  const toggleSession = () => {
    setIsActive(!isActive);
    if (!isActive) {
      setExerciseComplete(false);
      setFeedback('Keep your back straight and bend your knee slowly.');
      speakInstruction(['Starting session. Keep your back straight.', 'Breathe steadily on each rep.']);
      speakCurrentExerciseInstructions();
    } else {
      setFeedback('Session Paused.');
    }
  };

  const simulateRep = () => {
    const nextCount = reps + 1;
    setReps(nextCount);
    setIsGoodForm(true);
    if (nextCount >= currentExercise.reps) {
      setFeedback('Exercise complete! Tap Next to continue.');
      setExerciseComplete(true);
      speakInstruction([
        'Nice work, you completed the set.',
        'Press Next Exercise to move on to the following exercise.'
      ]);
      return;
    }

    setFeedback('Perfect form! Keep it up.');
    speakInstruction([
      'Good job. One rep completed.',
      'Focus on a slow descent before the next repetition.'
    ]);
  };

  const simulateBadForm = () => {
    setIsGoodForm(false);
    setFeedback('Warning: Align your knee with your toes.');
    speakInstruction([
      'Align your knee with your toes.',
      'Pause briefly, reset your posture, then continue.'
    ]);
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      
      {/* Sidebar Analytics */}
      <aside className="w-80 bg-slate-900/50 border-r border-slate-800/50 backdrop-blur-xl flex flex-col p-6 z-10">
        <button onClick={() => navigate('/patient-dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 w-fit">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>

        <div className="mb-6">
          <div className="inline-block px-3 py-1 bg-blue-500/20 text-blue-300 font-medium text-xs rounded-full mb-3 border border-blue-500/20">
            Exercise {Math.min(currentExerciseIndex, exercisePlan.length - 1) + 1} of {exercisePlan.length}
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">{currentExercise.name}</h2>
          <p className="text-slate-400 text-sm">
            {currentExercise.sets} Sets of {currentExercise.reps} Reps • {currentExercise.tempo}
          </p>
          <p className="text-slate-500 text-xs uppercase tracking-widest mt-1">{currentExercise.focus}</p>
        </div>

        {/* Rep Counter */}
        <div className="bg-slate-950/50 border border-slate-800 rounded-3xl p-8 mb-6 flex flex-col items-center justify-center relative shadow-inner">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent rounded-3xl"></div>
          <p className="text-slate-400 font-medium tracking-widest uppercase text-xs mb-2 relative z-10">Valid Reps</p>
          <div className="text-7xl font-bold bg-gradient-to-b from-white to-slate-400 bg-clip-text text-transparent relative z-10 tracking-tighter">
            {reps}<span className="text-3xl text-slate-600">/{currentExercise.reps}</span>
          </div>
        </div>

        {/* Real-time AI Feedback */}
        <div className={`mt-auto p-5 rounded-2xl border transition-all duration-300 shadow-lg ${isGoodForm ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}>
          <div className="flex items-center gap-3 mb-2">
            {isGoodForm ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Activity className="w-5 h-5 text-amber-400 animate-pulse" />}
            <h3 className={`font-semibold ${isGoodForm ? 'text-emerald-400' : 'text-amber-400'}`}>AI Coach Feedback</h3>
          </div>
          <p className="text-slate-300 text-sm leading-relaxed">{feedback}</p>
        </div>

        <button onClick={toggleSession} className={`mt-4 w-full py-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all shadow-lg ${isActive ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/25'}`}>
          {isActive ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
          {isActive ? 'Pause Session' : 'Start Tracking'}
        </button>
        {exerciseComplete && (
          <button
            onClick={advanceToNextExercise}
            className="mt-3 w-full py-3 rounded-xl border border-blue-500/40 text-blue-300 hover:bg-blue-500/10 transition-colors font-semibold"
          >
            {currentExerciseIndex < exercisePlan.length - 1 ? 'Next Exercise' : 'Finish Session'}
          </button>
        )}
        {currentExercise.demoImage && (
          <div className="mt-6 rounded-2xl border border-slate-800/70 bg-gradient-to-b from-slate-900/70 to-slate-950/80 p-4 shadow-2xl relative">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Example Pose</p>
            <div className="relative mt-3 rounded-2xl overflow-hidden bg-slate-800">
              <img
                src={currentExercise.demoImage}
                alt={`${currentExercise.name} demo pose`}
                className="w-full h-44 object-cover"
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = 'https://via.placeholder.com/320x180.png?text=Preview+Unavailable';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
            </div>
            <p className="text-xs text-slate-400 mt-3 leading-relaxed">{currentExercise.demoTip}</p>
          </div>
        )}
      </aside>

      {/* Main Camera View */}
      <main className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-blue-500/10 rounded-full blur-[150px] pointer-events-none"></div>

        {/* Camera Feed */}
        <div className="relative w-full h-full max-w-6xl max-h-[90vh] p-8 aspect-video">
          <div className="w-full h-full bg-slate-900 rounded-[2rem] overflow-hidden relative border border-slate-800 shadow-2xl flex items-center justify-center">
            
            {isActive ? (
              <div className="w-full relative h-[110%] flex items-center justify-center scale-110">
                <AITracker onIssueUpdate={handleIssueUpdate} />
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-md z-20">
                <div className="text-center p-8 bg-slate-900/60 rounded-3xl border border-white/5 shadow-2xl">
                  <div className="w-24 h-24 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/30 transition-transform hover:scale-105 duration-300">
                    <Camera className="w-12 h-12 text-emerald-400 animate-pulse" />
                  </div>
                  <h3 className="text-3xl font-bold tracking-tight text-white mb-3">AI Vision Ready</h3>
                  <p className="text-slate-400 text-lg max-w-sm mx-auto">Click "Start Tracking" to initialize the neural network and begin pose estimation.</p>
                </div>
              </div>
            )}
            
            {/* Top Bar inside Video */}
            <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-30 pointer-events-none">
               <div className="bg-slate-950/60 backdrop-blur-md px-4 py-2 rounded-full border border-slate-700/50 flex items-center gap-3">
                 <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                 <span className="text-sm font-medium text-white tracking-widest">RECORDING</span>
               </div>
               <div className="bg-slate-950/60 backdrop-blur-md px-4 py-2 rounded-full border border-slate-700/50 flex items-center gap-2 pointer-events-auto cursor-pointer hover:bg-slate-900/80 transition-colors">
                 <Mic className="w-4 h-4 text-blue-400" />
                 <span className="text-sm font-medium text-white">Voice Command: "Pause"</span>
               </div>
            </div>

            {/* Exercise preview overlay */}
            {currentExercise.demoImage && (
              <div className="absolute top-24 right-6 z-30 w-64 pointer-events-none">
                <div className="rounded-3xl overflow-hidden border border-slate-800/70 bg-slate-950/90 shadow-2xl backdrop-blur-xl">
                  <div className="bg-slate-900/80 px-4 py-3">
                    <p className="text-[0.65rem] uppercase tracking-[0.3em] text-slate-500">Exercise Preview</p>
                  </div>
                  <div className="h-40 overflow-hidden bg-slate-800">
                    <img
                      src={currentExercise.demoImage}
                      alt={`${currentExercise.name} preview`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = 'https://via.placeholder.com/320x180.png?text=Preview+Unavailable';
                      }}
                    />
                  </div>
                  <div className="p-4 bg-slate-950/95">
                    <h4 className="text-white font-semibold text-sm leading-tight">{currentExercise.name}</h4>
                    <p className="text-slate-400 text-xs leading-relaxed mt-2">{currentExercise.focus}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Mock Dev Controls for prototype */}
            <div className="absolute bottom-6 left-6 flex gap-2 z-30">
              <button onClick={simulateRep} className="px-3 py-1 bg-emerald-500/80 text-white text-xs rounded-lg font-bold hover:bg-emerald-500 transition-colors">+</button>
              <button onClick={simulateBadForm} className="px-3 py-1 bg-amber-500/80 text-white text-xs rounded-lg font-bold hover:bg-amber-500 transition-colors">!</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}



