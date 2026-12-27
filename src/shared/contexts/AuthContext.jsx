import { createContext, useContext, useState, useEffect } from 'react';
import * as authService from '@/features/auth/services/authService';
import toast from 'react-hot-toast';
import { translateText } from '@/shared/contexts/LanguageContext';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const cachedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('kirana-cached-user') || 'null');
    } catch {
      return null;
    }
  })();
  const [user, setUser] = useState(cachedUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem('token');
    loadUser();
  }, []);

  const loadUser = async ({ throwOnError = false } = {}) => {
    try {
      const res = await authService.getCurrentUser();
      const currentUser = res.data.data;
      setUser(currentUser);
      localStorage.setItem('kirana-cached-user', JSON.stringify(currentUser));
      return currentUser;
    } catch (error) {
      if (throwOnError) throw error;
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const login = async (phone, password) => {
    try {
      const res = await authService.login({ phone, password });
      setUser(res.data.data.user);
      localStorage.setItem('kirana-cached-user', JSON.stringify(res.data.data.user));
      toast.success(translateText(res.data.message));
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Login failed"));
      return false;
    }
  };

  const register = async (data) => {
    try {
      const res = await authService.register(data);
      setUser(res.data.data.user);
      toast.success(translateText(res.data.message));
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Registration failed"));
      return false;
    }
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('kirana-cached-user');
    try {
      await authService.logout();
      toast.success(translateText("Logged out"));
    } catch {
      toast.error(translateText("Logged out on this device, but the server could not revoke the session."));
    }
  };

  const clearUser = () => setUser(null);

  // Auto logout after 30 min inactivity
  useEffect(() => {
    if (!user) return;
    let timeout;
    const resetTimer = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        logout();
        toast('Session expired due to inactivity', { icon: '⏰' });
      }, 30 * 60 * 1000);
    };
    
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keypress', resetTimer);
    window.addEventListener('touchstart', resetTimer);
    resetTimer();

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keypress', resetTimer);
      window.removeEventListener('touchstart', resetTimer);
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, loadUser, clearUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
