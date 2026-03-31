import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DoctorDashboard from './pages/DoctorDashboard';
import PatientDashboard from './pages/PatientDashboard';
import ExerciseSession from './pages/ExerciseSession';
import HealthLogEntry from './pages/HealthLogEntry';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
        <Route path="/patient-dashboard" element={<PatientDashboard />} />
        <Route path="/exercise" element={<ExerciseSession />} />
        <Route path="/health-log" element={<HealthLogEntry />} />
      </Routes>
    </Router>
  );
}

export default App;
