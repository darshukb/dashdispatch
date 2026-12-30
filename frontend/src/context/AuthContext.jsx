import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem('dd_admin');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('dd_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((profile) => {
        setAdmin(profile);
        localStorage.setItem('dd_admin', JSON.stringify(profile));
      })
      .catch(() => {
        localStorage.removeItem('dd_token');
        localStorage.removeItem('dd_admin');
        setAdmin(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    localStorage.setItem('dd_token', res.access_token);
    localStorage.setItem('dd_admin', JSON.stringify(res.admin));
    setAdmin(res.admin);
    return res.admin;
  };

  const logout = () => {
    localStorage.removeItem('dd_token');
    localStorage.removeItem('dd_admin');
    setAdmin(null);
  };

  const refreshProfile = (updated) => {
    setAdmin(updated);
    localStorage.setItem('dd_admin', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
