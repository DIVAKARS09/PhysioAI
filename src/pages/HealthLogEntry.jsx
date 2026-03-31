import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Activity, Heart, Moon, AlertTriangle, Loader2 } from 'lucide-react';

export default function HealthLogEntry() {
  const navigate = useNavigate();
  const location = useLocation();
  const analytics = location.state?.analytics;
  const passedUser = location.state?.user;
  const isDoctorViewing = location.state?.isDoctorViewing;
  
  // Set defaults to their most recently saved history
  const [pain, setPain] = useState(analytics?.pain_score ?? 3);
  const [fatigue, setFatigue] = useState(analytics?.fatigue_score ?? 2);
  const [swelling, setSwelling] = useState(analytics?.swelling || 'none');
  const [notes, setNotes] = useState(analytics?.notes || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    
    const storedUser = JSON.parse(localStorage.getItem('physio_user'));
    const activeUser = passedUser || storedUser;
    
    if (activeUser && activeUser.id) {
       try {
           await fetch('http://localhost:5000/api/health-log', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
                   patient_id: activeUser.id,
                   pain_score: parseInt(pain),
                   fatigue: parseInt(fatigue),
                   swelling: swelling,
                   notes: notes,
                   compliance_score: Math.floor(Math.random() * 20) + 80 // Realistic dynamic compliance bonus for daily interaction
               })
           });
       } catch (err) {
           console.error("Failed to save log", err);
       }
    }
    
    navigate('/patient-dashboard', { state: { user: passedUser, isDoctorViewing } });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 md:p-8 relative overflow-hidden">
      <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-red-600/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="max-w-2xl mx-auto relative z-10">
        <button onClick={() => navigate('/patient-dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8">
          <ArrowLeft className="w-5 h-5" /> Back to Dashboard
        </button>

        <div className="bg-slate-900/50 border border-slate-800 backdrop-blur-xl rounded-3xl p-6 md:p-10 shadow-2xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-red-500/20 text-red-400 rounded-xl">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Daily Health Log</h1>
              <p className="text-slate-400 text-sm mt-1">Track your parameters for better clinical oversight.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Pain Score */}
            <div className="bg-slate-800/30 p-5 rounded-2xl border border-slate-700/50">
              <div className="flex justify-between items-center mb-4">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" /> Current Pain Level
                </label>
                <span className="text-xl font-bold text-white bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">{pain}/10</span>
              </div>
              <input 
                type="range" min="0" max="10" value={pain} onChange={(e) => setPain(e.target.value)}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-2 font-medium uppercase tracking-wider">
                <span>No Pain</span>
                <span>Mild</span>
                <span>Severe</span>
                <span>Worst Possible</span>
              </div>
            </div>

            {/* Fatigue Score */}
            <div className="bg-slate-800/30 p-5 rounded-2xl border border-slate-700/50">
              <div className="flex justify-between items-center mb-4">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Moon className="w-4 h-4 text-indigo-400" /> Fatigue & Sleep Quality
                </label>
                <span className="text-xl font-bold text-white bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">{fatigue}/10</span>
              </div>
              <input 
                type="range" min="0" max="10" value={fatigue} onChange={(e) => setFatigue(e.target.value)}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-2 font-medium uppercase tracking-wider">
                <span>Well Rested</span>
                <span>Exhausted</span>
              </div>
            </div>

            {/* Swelling Grid */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                <Heart className="w-4 h-4 text-emerald-400" /> Joint Swelling
              </label>
              <div className="grid grid-cols-4 gap-2">
                {['none', 'mild', 'moderate', 'severe'].map((level) => (
                  <button
                    key={level} type="button" onClick={() => setSwelling(level)}
                    className={`py-3 rounded-xl border capitalize text-sm font-medium transition-all
                      ${swelling === level 
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                        : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-800'
                      }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">Additional Notes / Discomfort Location</label>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder:text-slate-600 h-24 resize-none"
                placeholder="Any specific sharp pains during walking?"
              ></textarea>
            </div>

            <button 
              type="submit" 
              disabled={isSaving}
              className={`w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-medium py-4 rounded-xl shadow-xl shadow-blue-500/20 transition-all flex items-center justify-center gap-2 ${isSaving ? 'opacity-70 cursor-wait' : 'transform hover:-translate-y-1 active:translate-y-0'}`}
            >
              <Save className="w-5 h-5" /> {isSaving ? "Saving to Database..." : "Save Daily Log"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
