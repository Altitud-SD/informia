"use client";

import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authService } from "@/services/authService";
import { clearInformiaBrowserCache } from "@/utils/browserCleanup";
import type { AuthSessionUser } from "@/types";

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
const ACTIVITY_THROTTLE_MS = 10 * 1000;

interface AuthContextValue {
  user: AuthSessionUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const lastActivityAtRef = useRef<number>(Date.now());

  const signOut = useCallback(async () => {
    clearInformiaBrowserCache();
    try {
      await authService.signOut();
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email ?? "" });
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? "" });
      } else {
        if (event === "SIGNED_OUT") {
          clearInformiaBrowserCache();
        }
        setUser(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    let timerId: number | undefined;

    const scheduleLogout = () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        void signOut().then(() => {
          router.replace("/login?reason=timeout");
          router.refresh();
        });
      }, INACTIVITY_TIMEOUT_MS);
    };

    const handleActivity = () => {
      const now = Date.now();
      if (now - lastActivityAtRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }
      lastActivityAtRef.current = now;
      scheduleLogout();
    };

    lastActivityAtRef.current = Date.now();
    scheduleLogout();

    const events: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    events.forEach((eventName) => window.addEventListener(eventName, handleActivity, { passive: true }));

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      events.forEach((eventName) => window.removeEventListener(eventName, handleActivity));
    };
  }, [user, signOut, router]);

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
