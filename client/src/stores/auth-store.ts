import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiClient } from '../services/api-client';

interface User {
  id: string;
  email: string;
  role: 'medical_provider' | 'wellness_advisor' | 'patient';
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User, token: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: async (email: string, password: string) => {
        const response = await apiClient.post('/auth/login', { email, password });
        const { token, user } = response.data;
        set({ user, token, isAuthenticated: true });
        apiClient.setAuthToken(token);
      },
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
        apiClient.setAuthToken(null);
      },
      setUser: (user: User, token: string) => {
        set({ user, token, isAuthenticated: true });
        apiClient.setAuthToken(token);
      }
    }),
    {
      name: 'auth-storage'
    }
  )
);
