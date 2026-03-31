import { useEffect, useState, useRef } from 'react';
import { Camera, Mic, Activity, ArrowLeft, Pause, Play, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AITracker from '../components/AITracker';

export default function ExerciseSession() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [reps, setReps] = useState(0);
  const [feedback, setFeedback] = useState('Position yourself in frame to start.');
  const [isGoodForm, setIsGoodForm] = useState(true);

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
          window.speechSynthesis.speak(new SpeechSynthesisUtterance("Session paused."));
        } else if (transcript.includes('start')) {
          setIsActive(true);
          setFeedback('Voice Command Received: Starting tracking.');
        }
      };
      try { recognition.start(); } catch (e) {}
      return () => recognition.stop();
    }
  }, []);

  const toggleSession = () => {
    setIsActive(!isActive);
    if (!isActive) {
      setFeedback('Keep your back straight and bend your knee slowly.');
      // Mock Text-to-Speech
      const utterance = new SpeechSynthesisUtterance("Starting session. Keep your back straight.");
      window.speechSynthesis.speak(utterance);
    } else {
      setFeedback('Session Paused.');
    }
  };

  const simulateRep = () => {
    setReps(prev => prev + 1);
    setIsGoodForm(true);
    setFeedback('Perfect form! Keep it up.');
    const utterance = new SpeechSynthesisUtterance("Good job. One rep completed.");
    window.speechSynthesis.speak(utterance);
  };

  const simulateBadForm = () => {
    setIsGoodForm(false);
    setFeedback('Warning: Align your knee with your toes.');
    const utterance = new SpeechSynthesisUtterance("Align your knee with your toes.");
    window.speechSynthesis.speak(utterance);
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
            Exercise 1 of 4
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Squats</h2>
          <p className="text-slate-400 text-sm">3 Sets of 10 Reps • Medium Tempo</p>
        </div>

        {/* Rep Counter */}
        <div className="bg-slate-950/50 border border-slate-800 rounded-3xl p-8 mb-6 flex flex-col items-center justify-center relative shadow-inner">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent rounded-3xl"></div>
          <p className="text-slate-400 font-medium tracking-widest uppercase text-xs mb-2 relative z-10">Valid Reps</p>
          <div className="text-7xl font-bold bg-gradient-to-b from-white to-slate-400 bg-clip-text text-transparent relative z-10 tracking-tighter">
            {reps}<span className="text-3xl text-slate-600">/10</span>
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
                <AITracker />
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
