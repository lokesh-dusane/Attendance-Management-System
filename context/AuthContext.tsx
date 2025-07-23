import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { User, UserRole, AuthState } from '@/types';

interface AuthContextType extends AuthState {
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  register: (email: string, password: string, role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    role: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    // Check if user is logged in
    const checkLoginStatus = async () => {
      try {
        const userJson = await AsyncStorage.getItem('@user');
        if (userJson) {
          const user = JSON.parse(userJson);
          setState({
            isAuthenticated: true,
            user,
            role: user.role,
            loading: false,
            error: null,
          });
        } else {
          setState({
            isAuthenticated: false,
            user: null,
            role: null,
            loading: false,
            error: null,
          });
        }
      } catch (error) {
        setState({
          isAuthenticated: false,
          user: null,
          role: null,
          loading: false,
          error: 'Failed to retrieve authentication state',
        });
      }
    };

    checkLoginStatus();
  }, []);

  // Mock login function (replace with actual API call)
  const login = async (email: string, password: string, role: UserRole) => {
    try {
      setState({ ...state, loading: true, error: null });

      // Mock API call - replace with actual API call to backend
      // In a real app, this would validate credentials with your MongoDB backend
      if (email && password) {
        // Simulate successful login
        const user: User = {
          _id: `${Date.now()}`,
          email,
          password: '', // Don't store actual password
          role,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        // Save to AsyncStorage
        await AsyncStorage.setItem('@user', JSON.stringify(user));

        setState({
          isAuthenticated: true,
          user,
          role,
          loading: false,
          error: null,
        });

        // Redirect based on role
        if (role === 'teacher') {
          router.replace('/(teacher)');
        } else {
          router.replace('/(student)');
        }
      } else {
        setState({
          ...state,
          loading: false,
          error: 'Invalid email or password',
        });
      }
    } catch (error) {
      setState({
        ...state,
        loading: false,
        error: 'Authentication failed',
      });
    }
  };

  // Mock register function (replace with actual API call)
  const register = async (email: string, password: string, role: UserRole) => {
    try {
      setState({ ...state, loading: true, error: null });

      // Mock API call - replace with actual API call to backend
      if (email && password) {
        // Simulate successful registration
        const user: User = {
          _id: `${Date.now()}`,
          email,
          password: '', // Don't store actual password
          role,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        // Save to AsyncStorage
        await AsyncStorage.setItem('@user', JSON.stringify(user));

        setState({
          isAuthenticated: true,
          user,
          role,
          loading: false,
          error: null,
        });

        // Redirect based on role
        if (role === 'teacher') {
          router.replace('/(teacher)');
        } else {
          router.replace('/(student)');
        }
      } else {
        setState({
          ...state,
          loading: false,
          error: 'Invalid email or password',
        });
      }
    } catch (error) {
      setState({
        ...state,
        loading: false,
        error: 'Registration failed',
      });
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@user');
      setState({
        isAuthenticated: false,
        user: null,
        role: null,
        loading: false,
        error: null,
      });
      router.replace('/');
    } catch (error) {
      setState({
        ...state,
        error: 'Logout failed',
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};