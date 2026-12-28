import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isLoggedIn: boolean;
  setUser: (user: User | null) => void;
  setSession: (session: Session | null) => void;
  setLoading: (isLoading: boolean) => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  session: null,
  isLoading: true,
  isLoggedIn: false,
  setUser: (user) => set({ user, isLoggedIn: !!user }),
  setSession: (session) => set({ session }),
  setLoading: (isLoading) => set({ isLoading }),
}));

// Initialize auth listener. An initial session lookup must not overwrite a
// newer sign-in/sign-out event, and delayed imports are scoped to the current user.
export const initAuthListener = () => {
  const { setUser, setSession, setLoading } = useAuth.getState();
  let active = true;
  let generation = 0;

  function applySession(session: Session | null) {
    setSession(session);
    setUser(session?.user ?? null);
    setLoading(false);
  }

  function initializeUser(session: Session) {
    const id = session.user.id;
    const isCurrent = () => active && useAuth.getState().user?.id === id;
    import("./useUserProfile").then(({ useUserProfile }) => {
      if (isCurrent()) useUserProfile.getState().loadFromCloud(id, session.user.user_metadata?.avatar_url);
    });
    import("@/functions/profile").then(({ loadProfileFn }) => {
      if (isCurrent()) loadProfileFn();
    });
    import("@/lib/supabase/playbackSync").then(({ initPlaybackSync }) => {
      if (isCurrent()) initPlaybackSync(id);
    });
    import("@/lib/supabase/realtimeSync").then(({ initRealtimeSync }) => {
      if (isCurrent()) initRealtimeSync(id);
    });
  }

  const initialGeneration = generation;
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (!active || generation !== initialGeneration) return;
    applySession(session);
    if (session?.user) initializeUser(session);
  }).catch(() => {
    if (active && generation === initialGeneration) applySession(null);
  });

  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    if (!active) return;
    generation++;
    const previousId = useAuth.getState().user?.id;
    applySession(session);
    if (session?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || previousId !== session.user.id)) {
      initializeUser(session);
    }
    if (event === "SIGNED_OUT") {
      const signedOut = () => active && !useAuth.getState().user;
      import("./useUserProfile").then(({ useUserProfile }) => {
        if (signedOut()) useUserProfile.getState().clearLocalData();
      });
      import("@/lib/supabase/playbackSync").then(({ stopPlaybackSync }) => {
        if (signedOut()) stopPlaybackSync();
      });
      import("@/lib/supabase/realtimeSync").then(({ stopRealtimeSync }) => {
        if (signedOut()) stopRealtimeSync();
      });
    }
  });

  return () => {
    active = false;
    subscription.unsubscribe();
  };
};
