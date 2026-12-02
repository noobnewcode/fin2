import React, { createContext, useContext, useEffect, useState } from 'react';
import { OtpSendResult, RegisterPayload, User } from '../types/auth.types';
import {
  changePassword as changePasswordSvc,
  completeRegistrationWithOtp,
  getAllUsers,
  getCurrentUser,
  loginUser,
  logoutUser,
  requestPasswordResetOtp,
  requestRegisterOtp,
  resetPasswordWithOtp,
  updateProfile as updateProfileSvc,
} from '../services/auth.service';
import { STORAGE_KEYS, writeTable } from '../lib/storage';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  sendRegisterOtp: (payload: RegisterPayload) => Promise<OtpSendResult>;
  verifyRegister: (payload: RegisterPayload, otpCode: string) => Promise<void>;
  sendResetOtp: (email: string) => Promise<OtpSendResult>;
  verifyResetPassword: (email: string, otpCode: string, newPassword: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: { displayName?: string; avatarUrl?: string | null }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Clean up legacy demo account if it existed in localStorage from an older build
    const allUsers = getAllUsers();
    const legacyDemo = allUsers.find((u) => u.email === 'demo@fintrack.vn');
    if (legacyDemo) {
      writeTable(
        STORAGE_KEYS.USERS,
        allUsers.filter((u) => u.email !== 'demo@fintrack.vn')
      );
      const cur = getCurrentUser();
      if (cur && cur.email === 'demo@fintrack.vn') {
        logoutUser();
      }
    }
    setUser(getCurrentUser());
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const loggedIn = await loginUser(email, password);
    setUser(loggedIn);
  };

  const sendRegisterOtp = async (payload: RegisterPayload) => {
    return await requestRegisterOtp(payload);
  };

  const verifyRegister = async (payload: RegisterPayload, otpCode: string) => {
    const created = await completeRegistrationWithOtp(payload, otpCode);
    setUser(created);
  };

  const sendResetOtp = async (email: string) => {
    return await requestPasswordResetOtp(email);
  };

  const verifyResetPassword = async (email: string, otpCode: string, newPassword: string) => {
    await resetPasswordWithOtp(email, otpCode, newPassword);
  };

  const logout = () => {
    logoutUser();
    setUser(null);
  };

  const updateProfile = async (updates: { displayName?: string; avatarUrl?: string | null }) => {
    if (!user) return;
    const updated = await updateProfileSvc(user.id, updates);
    setUser(updated);
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) return;
    await changePasswordSvc(user.id, currentPassword, newPassword);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        sendRegisterOtp,
        verifyRegister,
        sendResetOtp,
        verifyResetPassword,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
