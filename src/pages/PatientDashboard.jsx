import { useState, useEffect } from 'react';
import { Play, Calendar, TrendingUp, HeartPulse, LogOut, Info, Loader2, ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const storedUser = JSON.parse(localStorage.getItem('physio_user') || 'null');
  
  // High-priority override for Doctors impersonating a patient view
  const user = location.state?.user || storedUser || { name: 'Patient', id: null };
  const isDoctorViewing = location.state?.isDoctorViewing;
  
  const [activeTab, setActiveTab] = useState('home');

  const [dbData, setDbData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completingExerciseId, setCompletingExerciseId] = useState(null);

  useEffect(() => {
    if (user && user.id) {
       fetch(`http://localhost:5000/api/dashboard/patient/${user.id}`)
         .then(res => res.json())
         .then(data => { setDbData(data); setLoading(false); })
         .catch(err => { console.error(err); setLoading(false); });
    } else {
       setLoading(false); // No ID available, user likely didn't register through backend
    }
  }, [user?.id]);

  const handleExerciseComplete = async (exerciseId) => {
    setCompletingExerciseId(exerciseId);

    try {
      const response = await fetch(`http://localhost:5000/api/exercises/${exerciseId}/complete`, { method: 'PUT' });
      if (!response.ok) {
        throw new Error('Failed to mark exercise completed');
      }

      setDbData((prev) => ({
        ...prev,
        exercises: prev?.exercises?.map((e) =>
          e.id === exerciseId ? { ...e, status: 'completed' } : e
        ) || []
      }));
    } catch (error) {
      console.error(error);
    } finally {
      setCompletingExerciseId(null);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-24 lg:w-64 bg-slate-900/50 border-r border-slate-800/50 backdrop-blur-xl flex flex-col items-center lg:items-start transition-all">
        <div className="p-6 pb-2 w-full flex justify-center lg:justify-start">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent hidden lg:block">Physio.AI</h2>
          <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center lg:hidden border border-blue-500/30">
            <HeartPulse className="w-6 h-6 text-blue-400" />
          </div>
        </div>
        
        <nav className="flex-1 w-full px-4 space-y-3 mt-8">
          <button onClick={() => setActiveTab('home')} className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3 rounded-xl transition-all border group ${activeTab === 'home' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <Play className="w-5 h-5 group-hover:scale-110 transition-transform" /> 
            <span className="hidden lg:block font-medium">Home</span>
          </button>
          <button onClick={() => setActiveTab('progress')} className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3 rounded-xl transition-all border group ${activeTab === 'progress' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <TrendingUp className="w-5 h-5 group-hover:scale-110 transition-transform" /> 
            <span className="hidden lg:block font-medium">Progress</span>
          </button>
          <button onClick={() => setActiveTab('history')} className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3 rounded-xl transition-all border group ${activeTab === 'history' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <Calendar className="w-5 h-5 group-hover:scale-110 transition-transform" /> 
            <span className="hidden lg:block font-medium">History</span>
          </button>
        </nav>

        <div className="w-full p-4 border-t border-slate-800/50">
          {isDoctorViewing ? (
             <button onClick={() => navigate('/doctor-dashboard')} className="flex items-center justify-center lg:justify-start gap-4 px-4 py-3 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all w-full">
               <ArrowLeft className="w-5 h-5" /> 
               <span className="hidden lg:block font-medium">Back to Clinic</span>
             </button>
          ) : (
             <button onClick={() => { localStorage.removeItem('physio_user'); navigate('/login'); }} className="flex items-center justify-center lg:justify-start gap-4 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all w-full">
               <LogOut className="w-5 h-5" /> 
               <span className="hidden lg:block font-medium">Sign Out</span>
             </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
        <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none"></div>

        <header className="mb-10 relative z-10 flex justify-between items-end">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">Hello, {user.name}!</h1>
            <p className="text-slate-400 mt-2 text-lg">
              {activeTab === 'home' && "Ready for your daily rehabilitation session?"}
              {activeTab === 'progress' && "Here is your recovery journey so far."}
              {activeTab === 'history' && "Review your past session performance."}
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3 bg-slate-900/60 backdrop-blur-md px-4 py-2 border border-slate-800 rounded-full cursor-pointer hover:bg-slate-800 transition-colors" onClick={() => navigate('/health-log', { state: { analytics: dbData?.analytics, user: user, isDoctorViewing: isDoctorViewing } })}>
             <Info className="w-4 h-4 text-blue-400" />
             <span className="text-sm font-medium text-slate-300">Log Health Details</span>
          </div>
        </header>

        {activeTab === 'home' && loading ? (
          <div className="flex flex-col items-center justify-center h-96 text-blue-400">
             <Loader2 className="w-10 h-10 animate-spin mb-4" />
             <p>Syncing encrypted health datastream from server...</p>
          </div>
        ) : activeTab === 'home' && (!dbData || dbData.error) ? (
          <div className="flex flex-col items-center justify-center h-96 bg-red-500/10 text-red-400 rounded-3xl border border-red-500/30">
             <p className="font-bold">Database Check Failed</p>
             <p className="text-sm mt-2 opacity-80 max-w-sm text-center text-red-300 font-medium">{dbData?.error || "We could not pull dynamic data for this user ID. You probably need to Sign Out and Register a brand new testing account!"}</p>
          </div>
        ) : activeTab === 'home' && dbData && !dbData.error && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
            {/* Main Action Area */}
            <div className="lg:col-span-2 space-y-8">
              <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-8 shadow-2xl overflow-hidden group">
                <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors duration-500"></div>
                <div className="absolute right-0 top-0 w-64 h-64 bg-blue-500/10 rounded-bl-full blur-[40px] pointer-events-none"></div>
                
                <div className="relative z-10 flex flex-col items-start h-full justify-between">
                  <div>
                    <div className="inline-block px-3 py-1 bg-blue-500/20 text-blue-300 font-medium text-xs rounded-full mb-4 border border-blue-500/20">
                      Today's Plan
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">{dbData.plan?.title || "ACL Knee Rehabilitation"}</h3>
                    <p className="text-slate-400 mb-6 max-w-sm">{dbData.exercises?.length || 0} exercises • {dbData.plan?.total_duration || '15 min'} • Focus on {dbData.plan?.focus || 'Range of Motion'}</p>
                  </div>
                  
                  <button 
                    onClick={() => navigate('/exercise')}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 px-8 rounded-xl shadow-lg shadow-blue-500/25 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Play className="w-5 h-5 fill-current" /> Start AI Session
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-white px-2">Recent Analytics</h3>
              <div className="grid grid-cols-2 gap-4">
                 <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-6 hover:bg-slate-800/60 transition-colors">
                   <p className="text-slate-400 text-sm mb-1">Mathematical Compliance</p>
                   <div className="flex items-end gap-2">
                     <p className="text-3xl font-bold text-white">
                        {dbData.exercises && dbData.exercises.length > 0 
                          ? Math.round((dbData.exercises.filter(e => e.status === 'completed').length / dbData.exercises.length) * 100) 
                          : 0}%
                     </p>
                     <TrendingUp className="w-5 h-5 text-emerald-400 mb-1" />
                   </div>
                 </div>
                 <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-6">
                   <p className="text-slate-400 text-sm mb-1">Pain Score (Current)</p>
                   <div className="flex items-end gap-2">
                     <p className="text-3xl font-bold text-amber-400">{dbData.analytics?.pain_score || 0}/10</p>
                   </div>
                 </div>
              </div>
            </div>

            {/* Up Next List */}
            <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl h-fit">
              <h3 className="text-lg font-semibold text-white mb-6">Exercises ({dbData.exercises?.length || 0})</h3>
              <div className="space-y-4">
                {dbData.exercises?.map((ex, i) => (
                  <div key={ex.id || i} className={`flex items-center justify-between p-3 rounded-xl transition-colors group border ${ex.status === 'completed' ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-transparent hover:border-slate-700/50 hover:bg-slate-800/30'}`}>
                    <div className="flex items-center gap-4 cursor-pointer">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold transition-colors ${ex.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400 group-hover:text-blue-400 group-hover:bg-blue-500/10'}`}>
                        {i + 1}
                      </div>
                      <div>
                        <h4 className="text-slate-200 font-medium text-sm">{ex.name || ex.exercise_name || ex.title || `Exercise ${i + 1}`}</h4>
                        <p className="text-slate-500 text-xs mt-0.5">{ex.reps} • {ex.duration}</p>
                      </div>
                    </div>

                    {ex.status !== 'completed' && (
                      <button 
                         onClick={() => handleExerciseComplete(ex.id)}
                         disabled={completingExerciseId === ex.id}
                         className="px-3 py-1.5 bg-slate-800 hover:bg-emerald-600/20 text-slate-300 hover:text-emerald-400 text-xs font-semibold rounded-lg transition-colors border border-slate-700 hover:border-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {completingExerciseId === ex.id ? 'Completing...' : 'Mark Done'}
                      </button>
                    )}
                    {ex.status === 'completed' && (
                       <div className="px-3 py-1 text-emerald-400 text-xs font-bold uppercase tracking-wide flex items-center gap-1">
                          ✓ Done
                       </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="relative z-10 bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-8 min-h-[400px]">
            <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3"><TrendingUp className="w-6 h-6 text-emerald-400"/> Progress & Pain Trends</h3>
            {dbData?.history?.length > 1 ? (
               <div className="flex items-end justify-around h-64 border-b border-slate-800 pb-4 mt-8 px-4 relative">
                  {dbData.history.slice().reverse().map((log, i) => {
                     const heightPercentage = Math.max(10, log.pain_score * 10);
                     return (
                        <div key={i} className="flex flex-col items-center gap-3 w-1/4 group relative">
                           <div className="opacity-0 group-hover:opacity-100 absolute -top-10 bg-slate-800 px-3 py-1 rounded shadow-xl text-white text-xs font-bold transition-opacity whitespace-nowrap overflow-visible z-50">
                              Pain: {log.pain_score}/10
                           </div>
                           <div 
                              className={`w-12 rounded-t-xl transition-all duration-700 mx-auto ${log.pain_score >= 6 ? 'bg-gradient-to-t from-amber-600/30 to-amber-500' : 'bg-gradient-to-t from-emerald-600/30 to-emerald-400'}`}
                              style={{ height: `${heightPercentage}%` }}
                           ></div>
                           <span className="text-xs text-slate-400 font-medium whitespace-nowrap overflow-visible mt-2">{log.date}</span>
                        </div>
                     )
                  })}
               </div>
            ) : (
               <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                  <TrendingUp className="w-12 h-12 mb-4 opacity-50" />
                  <p>Requires at least 2 distinct days of logs to generate a visual trend analysis.</p>
               </div>
            )}
            <div className="mt-8 text-center">
               <p className="text-slate-400">The AI framework automatically plots your recorded Pain Scores over the last 7 days.</p>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="relative z-10 bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-8 min-h-[400px]">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3"><Calendar className="w-6 h-6 text-blue-400"/> Session History Archive</h3>
            {dbData?.history?.length > 0 ? (
               <div className="space-y-4">
                 {dbData.history.map((log, i) => (
                    <div key={i} className="flex flex-col md:flex-row md:items-center justify-between border border-slate-800/50 p-5 rounded-2xl hover:bg-slate-800/60 bg-slate-900/20 transition-colors">
                      <div className="mb-4 md:mb-0">
                         <p className="text-white font-bold text-lg">{log.date}</p>
                         <p className="text-slate-400 text-sm">Daily Health Log Check-in</p>
                      </div>
                      <div className="flex items-center gap-6 bg-slate-950/60 px-6 py-3 rounded-xl border border-slate-800/50 shadow-inner">
                         <div className="text-center">
                            <p className="text-slate-500 text-[10px] uppercase tracking-widest mb-1 font-bold">Pain</p>
                            <p className="text-amber-400 font-bold">{log.pain_score}/10</p>
                         </div>
                         <div className="w-px h-8 bg-slate-800"></div>
                         <div className="text-center">
                            <p className="text-slate-500 text-[10px] uppercase tracking-widest mb-1 font-bold">Fatigue</p>
                            <p className="text-indigo-400 font-bold">{log.fatigue_score}/10</p>
                         </div>
                         <div className="w-px h-8 bg-slate-800"></div>
                         <div className="text-center">
                            <p className="text-slate-500 text-[10px] uppercase tracking-widest mb-1 font-bold">Swelling</p>
                            <p className="text-emerald-400 font-bold capitalize">{log.swelling}</p>
                         </div>
                      </div>
                    </div>
                 ))}
               </div>
            ) : (
               <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                  <Calendar className="w-12 h-12 mb-4 opacity-50" />
                  <p>No history records found directly in the database.</p>
               </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
