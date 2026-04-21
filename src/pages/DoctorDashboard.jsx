import { useState, useEffect } from 'react';
import jsPDF from 'jspdf/dist/jspdf.es.min.js';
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
  const [analyticsSearch, setAnalyticsSearch] = useState('');
  const [analyticsFilter, setAnalyticsFilter] = useState('all');

  const patients = (dbData?.recent_patients || []).map((p) => {
    const complianceValue = Number(String(p.compliance || '').replace('%', '')) || 0;
    const totalExercises = p.total_exercises ?? 8;
    const completedExercises = p.completed_exercises ?? Math.round((complianceValue / 100) * totalExercises);
    const pendingExercises = p.pending_exercises ?? Math.max(0, totalExercises - completedExercises);
    const progressValue = p.progress ?? complianceValue;
    const isInactive = p.last === 'Never';
    const highPending = pendingExercises >= 3 || p.status === 'Attention';

    return {
      ...p,
      complianceValue,
      totalExercises,
      completedExercises,
      pendingExercises,
      progressValue,
      isInactive,
      highPending,
    };
  });

  const filteredPatients = patients.filter((patient) => {
    const searchMatch = patient.name.toLowerCase().includes(analyticsSearch.toLowerCase());
    const filterMatch =
      analyticsFilter === 'all'
        ? true
        : analyticsFilter === 'active'
        ? !patient.isInactive
        : analyticsFilter === 'inactive'
        ? patient.isInactive
        : analyticsFilter === 'attention'
        ? patient.highPending
        : true;
    return searchMatch && filterMatch;
  });

  const overviewMetrics = {
    totalPatients: dbData?.stats?.total_patients ?? patients.length,
    activePatients: dbData?.stats?.active_sessions ?? patients.filter((p) => !p.isInactive).length,
    completedExercises: patients.reduce((sum, patient) => sum + patient.completedExercises, 0),
    pendingExercises: patients.reduce((sum, patient) => sum + patient.pendingExercises, 0),
  };

  const inactivePatients = patients.filter((p) => p.isInactive);
  const highPendingPatients = patients.filter((p) => p.highPending);
  const exerciseAnalytics = dbData?.stats?.top_exercises?.map((exercise) => ({
    name: exercise.name,
    assigned: exercise.assigned ?? 0,
    completedRate: exercise.completed_rate ?? exercise.completedRate ?? 0,
  })) || [
    { name: 'Bridge', assigned: 32, completedRate: 88 },
    { name: 'Lunge', assigned: 27, completedRate: 76 },
    { name: 'Heel Slide', assigned: 24, completedRate: 82 },
  ];
  const activityTrend = dbData?.stats?.activity_trend || [
    { label: 'Mon', value: 18 },
    { label: 'Tue', value: 24 },
    { label: 'Wed', value: 20 },
    { label: 'Thu', value: 28 },
    { label: 'Fri', value: 22 },
    { label: 'Sat', value: 14 },
    { label: 'Sun', value: 16 },
  ];
  const averageDuration = dbData?.stats?.average_duration || 18;
  const totalExerciseMinutes = dbData?.stats?.total_exercise_minutes || patients.reduce((sum) => sum + averageDuration * 8, 0);

  const progressPatients = patients.slice(0, 6);

  const chartMax = Math.max(...activityTrend.map((item) => item.value), 1);

  const formatDuration = (minutes) => `${minutes} min`;

  const formatPercent = (value) => `${Math.round(value)}%`;

  const overallCompletionRate = overviewMetrics.totalPatients > 0 ? Math.round((overviewMetrics.completedExercises / (overviewMetrics.completedExercises + overviewMetrics.pendingExercises || 1)) * 100) : 0;

  const downloadPatientPdf = (patient) => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = 595.28;
    const leftMargin = 40;
    let top = 60;

    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Patient Summary', pageWidth / 2, top, { align: 'center' });
    top += 40;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Name: ${patient.name || 'N/A'}`, leftMargin, top);
    top += 20;
    doc.text(`Condition: ${patient.condition || 'N/A'}`, leftMargin, top);
    top += 20;
    doc.text(`Compliance: ${patient.compliance || 'N/A'}`, leftMargin, top);
    top += 20;
    doc.text(`Status: ${patient.status || 'N/A'}`, leftMargin, top);
    top += 20;
    doc.text(`Last Session: ${patient.last || 'N/A'}`, leftMargin, top);
    top += 40;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Notes', leftMargin, top);
    top += 20;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Generated from the Physio.AI Doctor Dashboard for patient monitoring and clinic reporting.', leftMargin, top, { maxWidth: pageWidth - leftMargin * 2 });
    top += 40;

    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, leftMargin, top);

    doc.save(`${(patient.name || 'patient').replace(/\s+/g, '_')}_summary.pdf`);
  };

  const downloadReportPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = 595.28;
    const leftMargin = 40;
    let top = 60;

    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Clinic Patient Report', pageWidth / 2, top, { align: 'center' });
    top += 40;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Doctor: ${user.name}`, leftMargin, top);
    top += 20;
    doc.text(`Generated: ${new Date().toLocaleString()}`, leftMargin, top);
    top += 30;

    doc.setFont('helvetica', 'bold');
    doc.text('Summary Metrics', leftMargin, top);
    top += 20;
    doc.setFont('helvetica', 'normal');
    doc.text(`Total Patients: ${dbData?.stats?.total_patients || 0}`, leftMargin, top);
    top += 18;
    doc.text(`Active Sessions: ${dbData?.stats?.active_sessions || 0}`, leftMargin, top);
    top += 18;
    doc.text(`Urgent Attention: ${dbData?.stats?.attention_needed || 0}`, leftMargin, top);
    top += 30;

    doc.setFont('helvetica', 'bold');
    doc.text('Patients', leftMargin, top);
    top += 20;
    doc.setFont('helvetica', 'normal');

    (dbData?.recent_patients || []).forEach((patient, index) => {
      const line = `${index + 1}. ${patient.name} — ${patient.condition} — ${patient.compliance} — ${patient.last}`;
      if (top > 740) {
        doc.addPage();
        top = 60;
      }
      doc.text(line, leftMargin, top, { maxWidth: pageWidth - leftMargin * 2 });
      top += 18;
    });

    doc.save(`PhysioAI_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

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
                          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                          <button 
                            onClick={() => navigate('/patient-dashboard', { state: { user: { id: patient.id, name: patient.name, role: 'patient' }, isDoctorViewing: true } })}
                            className="text-sm border border-slate-700 hover:border-blue-500 hover:bg-blue-500/10 text-slate-300 hover:text-blue-400 px-3 py-1.5 rounded-lg font-medium transition-all"
                          >
                            View Profile
                          </button>
                          <button
                            onClick={() => downloadPatientPdf(patient)}
                            className="text-sm border border-slate-700 hover:border-emerald-500 hover:bg-emerald-500/10 text-slate-300 hover:text-emerald-400 px-3 py-1.5 rounded-lg font-medium transition-all"
                          >
                            Download PDF
                          </button>
                        </div>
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
          <div className="relative z-10 space-y-8">
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-xl font-semibold text-white mb-4">Overview Summary</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/60 p-4 rounded-3xl border border-slate-800/70">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">Total Patients</p>
                    <p className="text-3xl font-bold text-white mt-2">{overviewMetrics.totalPatients}</p>
                  </div>
                  <div className="bg-slate-950/60 p-4 rounded-3xl border border-slate-800/70">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">Active Patients</p>
                    <p className="text-3xl font-bold text-white mt-2">{overviewMetrics.activePatients}</p>
                  </div>
                  <div className="bg-slate-950/60 p-4 rounded-3xl border border-slate-800/70">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">Completed Exercises</p>
                    <p className="text-3xl font-bold text-emerald-400 mt-2">{overviewMetrics.completedExercises}</p>
                  </div>
                  <div className="bg-slate-950/60 p-4 rounded-3xl border border-slate-800/70">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">Pending Exercises</p>
                    <p className="text-3xl font-bold text-amber-400 mt-2">{overviewMetrics.pendingExercises}</p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-xl font-semibold text-white mb-4">Activity Analytics</h3>
                <div className="space-y-4">
                  {activityTrend.map((item) => (
                    <div key={item.label} className="flex items-center gap-3 text-sm text-slate-300">
                      <span className="w-10 text-slate-400">{item.label}</span>
                      <div className="h-3 flex-1 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-blue-500" style={{ width: `${(item.value / chartMax) * 100}%` }}></div>
                      </div>
                      <span className="w-10 text-right text-slate-300">{item.value}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 border-t border-slate-800 pt-4 text-slate-400 text-sm">
                  <p>Daily + weekly exercise activity shown as a trend across the clinic.</p>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-xl font-semibold text-white mb-4">Alerts</h3>
                <div className="space-y-3">
                  <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 p-4">
                    <p className="text-sm font-semibold text-amber-300 mb-1">Inactive Patients</p>
                    <p className="text-white text-2xl font-bold">{inactivePatients.length}</p>
                    <p className="text-slate-400 text-sm">Patients with no recent session recorded.</p>
                  </div>
                  <div className="rounded-3xl border border-red-500/20 bg-red-500/5 p-4">
                    <p className="text-sm font-semibold text-red-300 mb-1">High Pending Exercises</p>
                    <p className="text-white text-2xl font-bold">{highPendingPatients.length}</p>
                    <p className="text-slate-400 text-sm">Patients requiring follow-up and care review.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-xl font-semibold text-white mb-4">Patient Progress Tracking</h3>
                <div className="space-y-4">
                  {progressPatients.length === 0 ? (
                    <p className="text-slate-400">No patient progress data available.</p>
                  ) : (
                    progressPatients.map((patient) => (
                      <div key={patient.id} className="space-y-2">
                        <div className="flex items-center justify-between text-sm text-slate-300">
                          <span>{patient.name}</span>
                          <span>{formatPercent(patient.progressValue)}</span>
                        </div>
                        <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(patient.progressValue, 100)}%` }}></div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-xl font-semibold text-white mb-4">Exercise Analytics</h3>
                <div className="space-y-4">
                  {exerciseAnalytics.map((exercise) => (
                    <div key={exercise.name} className="rounded-3xl bg-slate-950/60 border border-slate-800/70 p-4">
                      <div className="flex justify-between items-center text-sm text-slate-300 mb-3">
                        <span>{exercise.name}</span>
                        <span>{exercise.assigned} assigned</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${exercise.completedRate}%` }}></div>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Completion rate</span>
                        <span>{exercise.completedRate}%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 border-t border-slate-800 pt-4 text-slate-400 text-sm">
                  <p>Compare completed versus pending exercise compliance for common assignments.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-lg font-semibold text-white mb-3">Session Duration</h3>
                <p className="text-slate-400 text-sm mb-6">Average duration per patient</p>
                <p className="text-3xl font-bold text-white">{formatDuration(averageDuration)}</p>
              </div>
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-lg font-semibold text-white mb-3">Total Time Spent</h3>
                <p className="text-slate-400 text-sm mb-6">This week across patient programs</p>
                <p className="text-3xl font-bold text-white">{formatDuration(totalExerciseMinutes)}</p>
              </div>
              <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
                <h3 className="text-lg font-semibold text-white mb-3">Completion Summary</h3>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden mb-3">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(overallCompletionRate, 100)}%` }}></div>
                </div>
                <p className="text-slate-300 text-xl font-semibold">{formatPercent(overallCompletionRate)}</p>
                <p className="text-slate-400 text-sm mt-1">Overall exercise completion rate</p>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">Patient Analytics Table</h3>
                  <p className="text-slate-400 text-sm">Search and filter patients by status and progress.</p>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="text"
                    value={analyticsSearch}
                    onChange={(e) => setAnalyticsSearch(e.target.value)}
                    placeholder="Search patients..."
                    className="bg-slate-950/80 border border-slate-800/70 rounded-full px-4 py-2 text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                  <div className="flex flex-wrap gap-2">
                    {['all', 'active', 'inactive', 'attention'].map((value) => (
                      <button
                        key={value}
                        onClick={() => setAnalyticsFilter(value)}
                        className={`text-xs px-3 py-2 rounded-full border ${analyticsFilter === value ? 'bg-blue-500 text-white border-blue-500' : 'bg-slate-950/70 text-slate-300 border-slate-800/70'}`}
                      >
                        {value === 'all' ? 'All' : value === 'active' ? 'Active' : value === 'inactive' ? 'Inactive' : 'High Pending'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[900px]">
                  <thead className="bg-slate-950/90 text-slate-400 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Patient Name</th>
                      <th className="px-4 py-3">Total Exercises</th>
                      <th className="px-4 py-3">Completed</th>
                      <th className="px-4 py-3">Pending</th>
                      <th className="px-4 py-3">Progress %</th>
                    </tr>
                  </thead>
                  <tbody className="bg-slate-950/30 divide-y divide-slate-800/60">
                    {filteredPatients.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-8 text-center text-slate-500">No matching patients found.</td>
                      </tr>
                    ) : (
                      filteredPatients.map((patient) => (
                        <tr key={patient.id} className="hover:bg-slate-900/70 transition-colors">
                          <td className="px-4 py-4 text-slate-200 font-medium">{patient.name}</td>
                          <td className="px-4 py-4 text-slate-400">{patient.totalExercises}</td>
                          <td className="px-4 py-4 text-emerald-300">{patient.completedExercises}</td>
                          <td className="px-4 py-4 text-amber-300">{patient.pendingExercises}</td>
                          <td className="px-4 py-4 text-slate-200">{formatPercent(patient.progressValue)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="relative z-10 bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-10 text-slate-200 min-h-[400px]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full mb-6">
              <div className="flex items-center gap-4">
                <FileText className="w-16 h-16 text-blue-500/50" />
                <div>
                  <h3 className="text-2xl font-bold text-white">Patient Reports (PDF)</h3>
                  <p className="text-slate-400 mt-2 max-w-xl">View patient details and download individual patient summary PDFs directly from the Reports tab.</p>
                </div>
              </div>
              <button
                onClick={downloadReportPdf}
                className="text-sm border border-slate-700 hover:border-emerald-500 hover:bg-emerald-500/10 text-slate-300 hover:text-emerald-400 px-4 py-2 rounded-lg font-medium transition-all"
              >
                Download Clinic Report
              </button>
            </div>

            <div className="overflow-x-auto mt-6">
              <table className="w-full text-left min-w-[800px] border-separate border-spacing-y-3">
                <thead>
                  <tr className="text-slate-400 text-xs uppercase tracking-wider">
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Condition</th>
                    <th className="px-4 py-3">Compliance</th>
                    <th className="px-4 py-3">Last Session</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(dbData?.recent_patients || []).length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-4 py-8 text-center text-slate-500">No patient details available to generate reports.</td>
                    </tr>
                  ) : (
                    dbData.recent_patients.map((patient, index) => (
                      <tr key={patient.id || index} className="bg-slate-950/50 rounded-3xl border border-slate-800/50 hover:bg-slate-900/80 transition-colors">
                        <td className="px-4 py-4 text-slate-200 font-medium">{patient.name}</td>
                        <td className="px-4 py-4 text-slate-400">{patient.condition}</td>
                        <td className="px-4 py-4 text-slate-400">{patient.compliance}</td>
                        <td className="px-4 py-4 text-slate-400 whitespace-nowrap">{patient.last}</td>
                        <td className="px-4 py-4">
                          <button
                            onClick={() => downloadPatientPdf(patient)}
                            className="text-sm border border-slate-700 hover:border-emerald-500 hover:bg-emerald-500/10 text-slate-300 hover:text-emerald-400 px-3 py-2 rounded-lg font-medium transition-all"
                          >
                            Download PDF
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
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
