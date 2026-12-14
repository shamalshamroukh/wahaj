import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase, type UserProfile } from "./supabase";

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  preferredLanguage: "ar" | "en";
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  isConfigured: boolean;
  isRecoverySession: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null; unconfirmed?: boolean }>;
  signUp: (params: SignUpParams) => Promise<{ error: string | null; needsEmailVerification: boolean }>;
  signOut: () => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<{ error: string | null }>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  updateProfile: (updates: { full_name: string; preferred_language: "ar" | "en" }) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getAppOrigin(): string {
  if (typeof window === "undefined") return "";
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  return `${window.location.origin}${base}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isRecoverySession, setIsRecoverySession] = useState(false);

  const loadOrCreateProfile = useCallback(async (authUser: User) => {
    if (!isSupabaseConfigured) return;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, preferred_language, created_at, updated_at")
        .eq("id", authUser.id)
        .maybeSingle();

      if (error) {
        setProfileError(error.message);
        setProfile(null);
        return;
      }

      if (data) {
        setProfile(data as UserProfile);
        return;
      }

      const metaLang = authUser.user_metadata?.preferred_language === "en" ? "en" : "ar";
      const metaName =
        typeof authUser.user_metadata?.full_name === "string" && authUser.user_metadata.full_name.trim()
          ? authUser.user_metadata.full_name.trim()
          : null;

      const { data: inserted, error: insertError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: authUser.id,
            email: authUser.email ?? "",
            full_name: metaName,
            preferred_language: metaLang,
          },
          { onConflict: "id" },
        )
        .select("id, email, full_name, preferred_language, created_at, updated_at")
        .single();

      if (insertError) {
        setProfileError(insertError.message);
        setProfile(null);
      } else {
        setProfile(inserted as UserProfile);
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const nextSession = data.session ?? null;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (nextSession?.user) {
        void loadOrCreateProfile(nextSession.user);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoverySession(true);
      } else if (event === "SIGNED_OUT") {
        setIsRecoverySession(false);
      }
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (nextSession?.user) {
        void loadOrCreateProfile(nextSession.user);
      } else {
        setProfile(null);
        setProfileError(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadOrCreateProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      const unconfirmed = error.message.toLowerCase().includes("email not confirmed");
      return { error: error.message, unconfirmed };
    }
    return { error: null };
  }, []);

  const signUp = useCallback(async ({ email, password, fullName, preferredLanguage }: SignUpParams) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured.", needsEmailVerification: false };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${getAppOrigin()}/verify-email`,
        data: {
          full_name: fullName.trim(),
          preferred_language: preferredLanguage,
        },
      },
    });
    if (error) {
      return { error: error.message, needsEmailVerification: false };
    }
    const needsEmailVerification = !data.session;
    return { error: null, needsEmailVerification };
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
    setProfile(null);
    setProfileError(null);
  }, []);

  const resendVerificationEmail = useCallback(async (email: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: `${getAppOrigin()}/verify-email`,
      },
    });
    return { error: error ? error.message : null };
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${getAppOrigin()}/reset-password`,
    });
    return { error: error ? error.message : null };
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (!error) {
      setIsRecoverySession(false);
    }
    return { error: error ? error.message : null };
  }, []);

  const updateProfile = useCallback(
    async (updates: { full_name: string; preferred_language: "ar" | "en" }) => {
      if (!isSupabaseConfigured || !user) {
        return { error: "Not authenticated." };
      }
      const { data, error } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            email: user.email ?? "",
            full_name: updates.full_name.trim() || null,
            preferred_language: updates.preferred_language,
          },
          { onConflict: "id" },
        )
        .select("id, email, full_name, preferred_language, created_at, updated_at")
        .single();

      if (error) {
        setProfileError(error.message);
        return { error: error.message };
      }
      setProfile(data as UserProfile);
      setProfileError(null);
      return { error: null };
    },
    [user],
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadOrCreateProfile(user);
    }
  }, [user, loadOrCreateProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        profileLoading,
        profileError,
        isConfigured: isSupabaseConfigured,
        isRecoverySession,
        signIn,
        signUp,
        signOut,
        resendVerificationEmail,
        requestPasswordReset,
        updatePassword,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
