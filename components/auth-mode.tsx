'use client';
import { createContext, useContext } from 'react';

interface AuthMode {
  isGuest: boolean;
  requestSignIn: () => void;
}
const AuthModeContext = createContext<AuthMode>({ isGuest: false, requestSignIn: () => {} });
export function AuthModeProvider({ value, children }: { value: AuthMode; children: React.ReactNode }) {
  return <AuthModeContext.Provider value={value}>{children}</AuthModeContext.Provider>;
}
export function useAuthMode() { return useContext(AuthModeContext); }
