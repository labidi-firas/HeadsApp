import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types';

// Backend User Type (from API)
interface BackendUser {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  role: 'LABORATOIRE' | 'PARTICIPANT' | 'ADMINISTRATEUR';
  isActive: boolean;
  nomLaboratoire?: string;
}

interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    user: BackendUser;
    token: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: RegisterData) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
}

interface RegisterData {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  role: 'LABORATOIRE' | 'PARTICIPANT' | 'ADMINISTRATEUR';
  cin?: string;
  nomLaboratoire?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// API Base URL
const API_URL = 'http://localhost:5001/api/auth';

// Map backend roles to frontend roles
const mapBackendRoleToFrontend = (backendRole: string): 'laboratory' | 'participant' | 'admin' => {
  const roleMap: Record<string, 'laboratory' | 'participant' | 'admin'> = {
    'LABORATOIRE': 'laboratory',
    'PARTICIPANT': 'participant',
    'ADMINISTRATEUR': 'admin'
  };
  return roleMap[backendRole] || 'participant';
};

// Map backend user to frontend user
const mapBackendUserToFrontend = (backendUser: BackendUser): User => {
  return {
    id: backendUser.id,
    email: backendUser.email,
    name: `${backendUser.prenom} ${backendUser.nom}`,
    role: mapBackendRoleToFrontend(backendUser.role),
    laboratoryName: backendUser.nomLaboratoire
  };
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from backend on mount (verify cookie)
  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const response = await fetch(`${API_URL}/me`, {
          method: 'GET',
          credentials: 'include', // Include cookies in request
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            const frontendUser = mapBackendUserToFrontend(data.data);
            setUserState(frontendUser);
            setToken('authenticated'); // Placeholder since token is in cookie
          }
        }
      } catch (error) {
        console.error('Auth verification error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    verifyAuth();
  }, []);

  const setUser = (newUser: User | null) => {
    setUserState(newUser);
  };

  const login = async (email: string, motDePasse: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies in request
        body: JSON.stringify({ email, motDePasse }),
      });

      const data: AuthResponse = await response.json();

      if (!response.ok) {
        // Throw error with response data so Login.tsx can access field and message
        const error: any = new Error(data.message || 'Login failed');
        error.response = {
          data: {
            message: data.message,
            field: (data as any).field
          }
        };
        throw error;
      }

      if (data.success && data.data) {
        const frontendUser = mapBackendUserToFrontend(data.data.user);
        setUserState(frontendUser);
        setToken('authenticated'); // Placeholder since token is in cookie
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Login error:', error);
      throw error; // Re-throw so Login.tsx can catch it
    }
  };

  const register = async (userData: RegisterData): Promise<boolean> => {
    try {
      console.log('📤 [AuthContext] Envoi à l\'API:', API_URL + '/register');
      console.log('📤 [AuthContext] Données:', JSON.stringify(userData, null, 2));
      
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies in request
        body: JSON.stringify(userData),
      });

      console.log('📥 [AuthContext] Status:', response.status, response.statusText);
      
      const data: AuthResponse = await response.json();
      
      console.log('📥 [AuthContext] Réponse:', data);

      if (!response.ok) {
        // Throw error with response data
        const error: any = new Error(data.message || 'Registration failed');
        error.response = {
          data: {
            message: data.message
          }
        };
        throw error;
      }

      if (data.success && data.data) {
        const frontendUser = mapBackendUserToFrontend(data.data.user);
        setUserState(frontendUser);
        setToken('authenticated'); // Placeholder since token is in cookie
        return true;
      }
      
      console.warn('⚠️ [AuthContext] Échec inscription:', data.message);
      return false;
    } catch (error) {
      console.error('❌ [AuthContext] Register error:', error);
      throw error; // Re-throw so Register.tsx can catch it
    }
  };

  const logout = async () => {
    try {
      // Call backend to clear cookie
      await fetch(`${API_URL}/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local state regardless of API call result
      setUserState(null);
      setToken(null);
    }
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        token,
        login, 
        register,
        logout, 
        isAuthenticated: !!user,
        isLoading,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
