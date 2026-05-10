import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import type { User, UserRole, RegisterData, LoginData } from '@/types';

// ─── API base URL ─────────────────────────────────────────────────────────────

const API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/auth`
  : 'http://localhost:5001/api/auth';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  setToken: React.Dispatch<React.SetStateAction<string | null>>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Map backend user → frontend User ────────────────────────────────────────

function mapBackendUser(raw: Record<string, unknown>): User {
  return {
    id: raw.id as string,
    nom: raw.nom as string,
    prenom: raw.prenom as string,
    email: raw.email as string,
    phone: raw.phone as string | undefined,
    country: raw.country as string | undefined,
    address: raw.address as string | undefined,
    statut: (raw.statut as string) || 'ACTIVE',
    role: (raw.role as UserRole) || 'PARTICIPANT',
    labRole: raw.labRole as any,
    supervisedLabId: raw.supervisedLabId as string | undefined,
    dateInscription: raw.dateInscription as string | undefined,
    statutInscription: raw.statutInscription as string | undefined,
    biographie: raw.biographie as string | undefined,
    specialite: raw.specialite as string | undefined,
    fonction: raw.fonction as string | undefined,
    association: raw.association as string | undefined,
    isVerified: Boolean(raw.isVerified),
    lastLogin: raw.lastLogin as string | undefined,
    createdAt: raw.createdAt as string | undefined,
    updatedAt: raw.updatedAt as string | undefined,
    image: raw.image as string | undefined,
    laboratoireId: raw.laboratoireId as string | undefined,
    laboratoire: raw.laboratoire as any,
  } as User;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ── Restore session on mount ──────────────────────────────────────────────
  useEffect(() => {
    const restoreSession = async () => {
      const hasSession = localStorage.getItem('hasSession');
      console.log('🔐 [AuthContext] Checking session on mount:', {
        hasSession: !!hasSession,
        currentPath: window.location.pathname
      });
      
      if (!hasSession) {
        console.log('✅ [AuthContext] No session found - skipping restore');
        setIsLoading(false);
        return;
      }

      try {
        console.log('🔄 [AuthContext] Attempting to restore session...');
        // Add a custom config to prevent axios interceptor from redirecting on 401
        const response = await axios.get(`${API_URL}/me`, { 
          withCredentials: true,
          headers: { 'X-Skip-Interceptor': 'true' }
        });
        if (response.data.success && response.data.data?.user) {
          const mappedUser = mapBackendUser(response.data.data.user);
          setUser(mappedUser);
          setToken('authenticated');
          localStorage.setItem('user', JSON.stringify(mappedUser));
          console.log('✅ [AuthContext] Session restored successfully');
        } else {
          console.log('⚠️ [AuthContext] Invalid session response - clearing');
          clearSession();
        }
      } catch (err) {
        console.log('❌ [AuthContext] Session restore failed:', (err as Error).message);
        clearSession();
      } finally {
        setIsLoading(false);
        console.log('🏁 [AuthContext] Session check complete');
      }
    };

    restoreSession();
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const clearSession = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('hasSession');
    localStorage.removeItem('user');
  };

  // ── login ─────────────────────────────────────────────────────────────────

  const login = async (email: string, password: string): Promise<void> => {
    const response = await axios.post(
      `${API_URL}/login`,
      { email, password },
      { withCredentials: true }
    );

    if (response.data.success && response.data.data?.user) {
      const mappedUser = mapBackendUser(response.data.data.user);
      setUser(mappedUser);
      setToken(response.data.data.token || 'authenticated');
      localStorage.setItem('hasSession', 'true');
      localStorage.setItem('user', JSON.stringify(mappedUser));
    } else {
      throw new Error(response.data.message || 'Login failed');
    }
  };

  // ── register ──────────────────────────────────────────────────────────────
  // Returns true on success — does NOT set user state (email verification required)

  const register = async (data: RegisterData): Promise<boolean> => {
    const response = await axios.post(`${API_URL}/register`, data, { withCredentials: true });

    if (response.data.success) {
      return true;
    }

    throw new Error(response.data.message || 'Registration failed');
  };

  // ── logout ────────────────────────────────────────────────────────────────

  const logout = async (): Promise<void> => {
    try {
      await axios.post(`${API_URL}/logout`, {}, { withCredentials: true });
    } catch {
      // Ignore errors — clear session regardless
    } finally {
      clearSession();
    }
  };

  // ── refreshUser ───────────────────────────────────────────────────────────

  const refreshUser = useCallback(async (): Promise<void> => {
    try {
      const response = await axios.get(`${API_URL}/me`, { withCredentials: true });
      if (response.data.success && response.data.data?.user) {
        const mappedUser = mapBackendUser(response.data.data.user);
        setUser(mappedUser);
        localStorage.setItem('user', JSON.stringify(mappedUser));
      }
    } catch {
      clearSession();
    }
  }, []);

  // ── Context value ─────────────────────────────────────────────────────────

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user && !!token,
    login,
    register,
    logout,
    refreshUser,
    setUser,
    setToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
