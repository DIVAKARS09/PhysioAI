import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, User, Stethoscope, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function LoginPage() {
  const [role, setRole] = useState('patient');
  const [isLoginView, setIsLoginView] = useState(true);
  
  // Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Validate confirm password for registration
      if (!isLoginView && password !== confirmPassword) {
        throw new Error("Passwords do not match!");
      }

      // Connecting to the newly constructed local Node/Express + XAMPP backend API!
      const endpoint = isLoginView ? 'http://localhost:5000/api/auth/login' : 'http://localhost:5000/api/auth/register';
      const payload = isLoginView 
        ? { email, password }
        : { name, email, phone, password, role };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Server responded with an error.");
      }

      // Save to local storage for persistence across reloads
      const userData = data.user || { name, email, role };
      localStorage.setItem('physio_user', JSON.stringify(userData));

      // Once successfully logged against XAMPP database, navigate properly!
      const assignedRole = userData.role || role;
      navigate(assignedRole === 'doctor' ? '/doctor-dashboard' : '/patient-dashboard', { state: { user: userData } });

    } catch (err) {
      if (err.message === 'Failed to fetch') {
         setError("Cannot hit the Database Server. Is your Node Backend running on port 5000?");
      } else {
         setError(err.message || "Authentication failed");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Switch between Login and Register views
  const toggleView = () => {
    setIsLoginView(!isLoginView);
    setError('');
    // Clear inputs when toggling
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background radial gradients for glassmorphism effect */}
      <motion.div 
        animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none"
      ></motion.div>
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"
      ></motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="z-10 w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 rounded-3xl p-8 shadow-2xl relative"
      >
        <div className="flex flex-col items-center mb-6">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
            className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-4 border border-blue-500/30 shadow-[0_0_30px_rgba(59,130,246,0.2)]"
          >
            <Activity className="w-8 h-8 text-blue-400" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent"
          >
            Physio.AI
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-slate-400 mt-2 text-center text-sm"
          >
            {isLoginView ? 'Sign in to access your portal' : 'Create an account to begin'}
          </motion.p>
        </div>

        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="flex gap-2 p-1 bg-slate-800/50 rounded-xl mb-6 relative z-20"
        >
          <button 
            type="button"
            onClick={() => setRole('patient')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${role === 'patient' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
          >
            <User className="w-4 h-4" /> Patient
          </button>
          <button 
            type="button"
            onClick={() => setRole('doctor')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${role === 'doctor' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
          >
            <Stethoscope className="w-4 h-4" /> Doctor
          </button>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="p-3 bg-amber-500/10 border border-amber-500/50 rounded-xl flex items-start gap-2 overflow-hidden"
            >
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-amber-400 text-sm font-medium">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.form 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          onSubmit={handleAuth} 
          className="space-y-4 relative z-20"
        >
          {/* Conditional Registration Fields */}
          <AnimatePresence>
            {!isLoginView && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 overflow-hidden"
              >
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 py-3 flex items-center text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
                    placeholder="John Doe"
                    required={!isLoginView}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Phone Number</label>
                  <input 
                    type="tel" 
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 py-3 flex items-center text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
                    placeholder="+1 (555) 000-0000"
                    required={!isLoginView}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Standard Fields */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 py-3 flex items-center text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder:text-slate-600"
              placeholder="Enter your email"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 py-3 flex items-center text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder:text-slate-600"
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>

          <AnimatePresence>
            {!isLoginView && (
               <motion.div
                 initial={{ opacity: 0, height: 0 }}
                 animate={{ opacity: 1, height: 'auto' }}
                 exit={{ opacity: 0, height: 0 }}
               >
                 <label className="block text-sm font-medium text-slate-300 mb-1 mt-4">Confirm Password</label>
                 <input 
                   type="password" 
                   value={confirmPassword}
                   onChange={e => setConfirmPassword(e.target.value)}
                   className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 py-3 flex items-center text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
                   placeholder="••••••••"
                   required={!isLoginView}
                   minLength={6}
                 />
               </motion.div>
            )}
          </AnimatePresence>
          
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit" 
            disabled={isLoading}
            className={`w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-medium py-3 rounded-xl shadow-lg shadow-blue-500/25 mt-6 flex items-center justify-center transition-all ${isLoading ? 'opacity-80 cursor-not-allowed' : ''}`}
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLoginView ? `Sign In as ${role === 'patient' ? 'Patient' : 'Doctor'}` : `Register as ${role === 'patient' ? 'Patient' : 'Doctor'}`)}
          </motion.button>
        </motion.form>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-6 text-center"
        >
          <button 
            type="button" 
            onClick={toggleView}
            className="text-slate-400 hover:text-slate-200 text-sm font-medium transition-colors"
          >
            {isLoginView ? "Don't have an account? Register" : "Already have an account? Sign In"}
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
