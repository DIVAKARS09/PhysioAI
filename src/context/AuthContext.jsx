import { createContext, useContext, useState } from 'react';
import { dataService, getSavedSession, saveSession } from '../services/dataService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getSavedSession());

  const login = async (credentials) => {
    const result = await dataService.login(credentials);
    saveSession(result);
    setSession(result);
    return result.user;
  };

  const register = async (payload) => {
    const result = await dataService.register(payload);
    saveSession(result);
    setSession(result);
    return result.user;
  };

  const logout = () => {
    saveSession(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ user: session?.user || null, token: session?.token || null, login, register, logout, isDemo: dataService.isDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
