import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginRequest, verifyMfa } from '@/lib/admin-api';

const TOKEN_KEY = 'tgb_admin_token';
const MFA_TEMP_KEY = 'tgb_admin_mfa_temp';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaTempToken, setMfaTempToken] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      try {
        const { exp } = JSON.parse(atob(token.split('.')[1]));
        if (exp && Date.now() < exp * 1000) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (password) => {
    try {
      const result = await loginRequest(password);
      if (result.mfaRequired) {
        setMfaRequired(true);
        setMfaTempToken(result.tempToken);
        localStorage.setItem(MFA_TEMP_KEY, result.tempToken);
        return 'mfa_required';
      }
      localStorage.setItem(TOKEN_KEY, result.token);
      setIsAuthenticated(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  const completeMfa = useCallback(async (code) => {
    try {
      const tempToken = mfaTempToken || localStorage.getItem(MFA_TEMP_KEY);
      const result = await verifyMfa(code, tempToken);
      localStorage.setItem(TOKEN_KEY, result.token);
      localStorage.removeItem(MFA_TEMP_KEY);
      setMfaRequired(false);
      setMfaTempToken(null);
      setIsAuthenticated(true);
      return true;
    } catch {
      return false;
    }
  }, [mfaTempToken]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(MFA_TEMP_KEY);
    setIsAuthenticated(false);
    setMfaRequired(false);
    setMfaTempToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, loading, login, logout, mfaRequired, completeMfa }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
