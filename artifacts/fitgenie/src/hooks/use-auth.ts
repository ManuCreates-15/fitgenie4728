import { useCallback, useEffect, useState } from "react";
import { getCurrentUser, signIn, signOut, signUp, type FitGenieUser } from "@/lib/supabase-auth";

export function useAuth() {
  const [user, setUser] = useState<FitGenieUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const current = await getCurrentUser();
    setUser(current);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refreshUser();
    const handleChange = () => { void refreshUser(); };
    window.addEventListener("fitgenie-auth-change", handleChange);
    window.addEventListener("storage", handleChange);
    return () => {
      window.removeEventListener("fitgenie-auth-change", handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const nextUser = await signIn(email, password);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (email: string, password: string, fullName: string) => {
    const result = await signUp(email, password, fullName);
    if (!result.needsEmailConfirmation) setUser(result.user);
    return result;
  }, []);

  const logout = useCallback(async () => {
    await signOut();
    setUser(null);
  }, []);

  return { user, isLoading, isAuthenticated: !!user, login, register, logout, refreshUser };
}
