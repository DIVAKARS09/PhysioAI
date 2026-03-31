import { useState, useEffect } from 'react';
import { Users, Activity, AlertCircle, FileText, Search, Settings, LogOut, Loader2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const storedUser = JSON.parse(localStorage.getItem('physio_user') || 'null');
  const user = storedUser || location.state?.user || { name: 'Doctor', id: null };
  const [activeTab, setActiveTab] = useState('patients');

  const [dbData, setDbData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.id) {
       fetch(`http://localhost:5000/api/dashboard/doctor/${user.id}`)
         .then(res => res.json())
         .then(data => { setDbData(data); setLoading(false); })
         .catch(err => { console.error(err); setLoading(false); });
    } else {
       setLoading(false);
    }
  }, [user?.id]);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900/50 border-r border-slate-800/50 backdrop-blur-xl flex flex-col z-20">
        <div className="p-6 pb-2">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Physio.AI</h2>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Doctor Portal</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 mt-4">
          <button onClick={() => setActiveTab('patients')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${activeTab === 'patients' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <Users className="w-5 h-5" /> Patients
          </button>
          <button onClick={() => setActiveTab('analytics')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${activeTab === 'analytics' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <Activity className="w-5 h-5" /> Analytics
          </button>
          <button onClick={() => setActiveTab('reports')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${activeTab === 'reports' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <FileText className="w-5 h-5" /> Reports
          </button>
          <button onClick={() => setActiveTab('settings')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${activeTab === 'settings' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent'}`}>
            <Settings className="w-5 h-5" /> Settings
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800/50">
          <button onClick={() => { localStorage.removeItem('physio_user'); navigate('/login'); }} className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all w-full text-left">
            <LogOut className="w-5 h-5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none"></div>

        <header className="flex justify-between items-center mb-8 relative z-10">
          <div>
            <h1 className="text-3xl font-bold text-white">Welcome, {user.name}</h1>
            <p className="text-slate-400 mt-1">Here is the overview of your clinic today.</p>
          </div>
          <div className="relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search patients..." 
              className="bg-slate-900/80 border border-slate-700/50 rounded-full pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500 w-64 text-slate-200 placeholder-slate-500"
            />
          </div>
        </header>

        {activeTab === 'patients' && loading ? (
          <div className="flex flex-col items-center justify-center h-96 text-blue-400 relative z-10">
             <Loader2 className="w-10 h-10 animate-spin mb-4" />
             <p>Syncing clinic database from XAMPP server...</p>
          </div>
        ) : activeTab === 'patients' && !dbData ? (
          <div className="flex flex-col items-center justify-center h-96 bg-red-500/10 text-red-400 rounded-3xl border border-red-500/30 relative z-10">
             <p className="font-bold">Missing Backend Connection</p>
             <p className="text-sm mt-2 opacity-80">Could not pull dynamic data. Ensure Doctor is registered properly and background server is running.</p>
          </div>
        ) : activeTab === 'patients' && dbData && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 relative z-10">
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-md rounded-2xl p-6 shadow-xl hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl"><Users className="w-6 h-6" /></div>
                  <div>
                    <p className="text-slate-400 text-sm font-medium">Total Registered Patients</p>
                    <p className="text-3xl font-bold text-white">{dbData.stats?.total_patients || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-md rounded-2xl p-6 shadow-xl hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl"><Activity className="w-6 h-6" /></div>
                  <div>
                    <p className="text-slate-400 text-sm font-medium">Active Sessions Recorded</p>
                    <p className="text-3xl font-bold text-white">{dbData.stats?.active_sessions || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-md rounded-2xl p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute right-0 top-0 w-32 h-32 bg-red-500/10 group-hover:bg-red-500/20 transition-colors rounded-bl-full blur-[30px]"></div>
                <div className="flex items-center gap-4 relative z-10">
                  <div className="p-3 bg-red-500/20 text-red-400 rounded-xl"><AlertCircle className="w-6 h-6" /></div>
                  <div>
                    <p className="text-slate-400 text-sm font-medium">Urgent Attention Needed</p>
                    <p className="text-3xl font-bold text-white">{dbData.stats?.attention_needed || 0}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-2xl shadow-2xl relative z-10 overflow-hidden">
              <div className="p-6 border-b border-slate-800/50 flex justify-between items-center bg-slate-900/80">
                <h3 className="text-lg font-semibold text-white">Secure Patient Overview</h3>
                <button className="text-sm text-blue-400 hover:text-blue-300 font-medium transition-colors">Export View</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[800px]">
                  <thead className="bg-slate-900/90 text-slate-400 text-sm">
                    <tr>
                      <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Patient Name</th>
                      <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Condition</th>
                      <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Compliance</th>
                      <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Last Session</th>
                      <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 bg-slate-950/20">
                    {dbData.recent_patients?.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                          <Users className="w-8 h-8 mx-auto mb-3 opacity-20" />
                          No patients are currently registered in the database.
                        </td>
                      </tr>
                    ) : dbData.recent_patients?.map((patient, i) => (
                      <tr key={i} className="hover:bg-slate-800/40 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-xs uppercase">{patient.name.charAt(0)}</div>
                            <span className="font-medium text-slate-200 group-hover:text-blue-400 transition-colors">{patient.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-400 text-sm">{patient.condition}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${patient.status === 'Good' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                            {patient.status === 'Attention' && <AlertCircle className="w-3 h-3 mr-1" />}
                            {patient.compliance}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-400 text-sm whitespace-nowrap">{patient.last}</td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => navigate('/patient-dashboard', { state: { user: { id: patient.id, name: patient.name, role: 'patient' }, isDoctorViewing: true } })}
                            className="text-sm border border-slate-700 hover:border-blue-500 hover:bg-blue-500/10 text-slate-300 hover:text-blue-400 px-3 py-1.5 rounded-lg font-medium transition-all"
                          >
                            View Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'analytics' && (
          <div className="relative z-10 bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-10 flex flex-col items-center justify-center min-h-[400px] text-center">
            <Activity className="w-16 h-16 text-blue-500/50 mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Clinic Analytics</h3>
            <p className="text-slate-400 max-w-md">Detailed population compliance and recovery metrics pulled from XAMPP will visualize in this view.</p>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="relative z-10 bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-10 flex flex-col items-center justify-center min-h-[400px] text-center">
            <FileText className="w-16 h-16 text-blue-500/50 mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Patient Reports (PDF)</h3>
            <p className="text-slate-400 max-w-md">Easily export and generate weekly algorithms for your clinic records or insurance providers here.</p>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="relative z-10 bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-10 flex flex-col items-center justify-center min-h-[400px] text-center">
            <Settings className="w-16 h-16 text-blue-500/50 mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Dashboard Settings</h3>
            <p className="text-slate-400 max-w-md">Manage XAMPP API synchronization, notification rules, and system constants for the Physiotherapy engine.</p>
          </div>
        )}

      </main>
    </div>
  );
}
