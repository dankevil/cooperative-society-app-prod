import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { apiService } from '@/api/service';

// Types
interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'manager' | 'member';
  isActive: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  login: (username: string, password: string, role?: string) => Promise<boolean>;
  logout: () => void;
  refreshAccessToken: () => Promise<boolean>;

  // Utility functions
  clearTokens: () => void;
}

interface AuthProviderProps {
  children: ReactNode;
}

// Create Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// API Base URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1';

// Auth Provider Component
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('accessToken');
      const storedRefreshToken = localStorage.getItem('refreshToken');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedRefreshToken && storedUser) {
        try {
          setToken(storedToken);
          setRefreshToken(storedRefreshToken);
          setUser(JSON.parse(storedUser));

          // Sync tokens with API service
          apiService.setAuthTokens(storedToken, storedRefreshToken);

          // Verify token is still valid by making a request
          const response = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
              'Authorization': `Bearer ${storedToken}`,
              'Content-Type': 'application/json',
            },
          });

          if (!response.ok) {
            // Token is invalid, try to refresh
            const refreshSuccess = await refreshAccessToken();
            if (!refreshSuccess) {
              clearTokens();
            }
          }
        } catch (error) {
          console.error('Error verifying token:', error);
          // Try to refresh token before clearing
          const refreshSuccess = await refreshAccessToken();
          if (!refreshSuccess) {
            clearTokens();
          }
        }
      }

      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  // Set up automatic token refresh
  useEffect(() => {
    if (!token || !refreshToken) return;

    const refreshInterval = setInterval(async () => {
      try {
        await refreshAccessToken();
      } catch (error) {
        console.error('Automatic token refresh failed:', error);
        clearTokens();
      }
    }, 12 * 60 * 60 * 1000); // Refresh every 12 hours

    return () => clearInterval(refreshInterval);
  }, [token, refreshToken]);

  // Clear all authentication data
  const clearTokens = () => {
    setUser(null);
    setToken(null);
    setRefreshToken(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    
    // Clear tokens from API service
    apiService.clearAuthTokens();
  };

  // Login function
  const login = async (username: string, password: string, role?: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password, role }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const { user: userData, token: accessToken, refreshToken: newRefreshToken } = data.data;

        setUser(userData);
        setToken(accessToken);
        setRefreshToken(newRefreshToken);

        // Store in localStorage
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);
        localStorage.setItem('user', JSON.stringify(userData));

        // Sync tokens with API service
        apiService.setAuthTokens(accessToken, newRefreshToken);

        toast({
          title: "Login Successful",
          description: `Welcome to the ${userData.role} portal!`,
        });

        return true;
      } else {
        toast({
          title: "Login Failed",
          description: data.error || "Invalid credentials",
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: "Login Failed",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };


  // Logout function
  const logout = async () => {
    if (token) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
    }

    clearTokens();
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
  };

  // Refresh access token
  const refreshAccessToken = async (): Promise<boolean> => {
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const { token: newAccessToken, refreshToken: newRefreshToken } = data.data;

        setToken(newAccessToken);
        setRefreshToken(newRefreshToken);

        localStorage.setItem('accessToken', newAccessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        // Sync tokens with API service
        apiService.setAuthTokens(newAccessToken, newRefreshToken);

        return true;
      } else {
        clearTokens();
        return false;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      clearTokens();
      return false;
    }
  };

  const contextValue: AuthContextType = {
    user,
    token,
    refreshToken,
    isLoading,
    isAuthenticated: !!user && !!token,

    login,
    logout,
    refreshAccessToken,
    clearTokens,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Export context for advanced use cases
export { AuthContext };
