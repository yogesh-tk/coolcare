import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cc_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [workerProfile, setWorkerProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSession = async () => {
    const token = localStorage.getItem('cc_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authService.getMe();
      setUser(res.data.user);
      setWorkerProfile(res.data.workerProfile || null);
      localStorage.setItem('cc_user', JSON.stringify(res.data.user));
    } catch {
      localStorage.removeItem('cc_token');
      localStorage.removeItem('cc_user');
      setUser(null);
      setWorkerProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  const loginSuccess = ({ token, user: loggedUser, workerProfile: wp }) => {
    localStorage.setItem('cc_token', token);
    localStorage.setItem('cc_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    setWorkerProfile(wp || null);
  };

  const logout = () => {
    localStorage.removeItem('cc_token');
    localStorage.removeItem('cc_user');
    setUser(null);
    setWorkerProfile(null);
  };

  const updateUserState = (updatedUser, updatedProfile) => {
    setUser(updatedUser);
    localStorage.setItem('cc_user', JSON.stringify(updatedUser));
    if (updatedProfile !== undefined) setWorkerProfile(updatedProfile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workerProfile,
        loading,
        isAuthenticated: Boolean(user),
        loginSuccess,
        logout,
        updateUserState,
        refreshSession: fetchSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
