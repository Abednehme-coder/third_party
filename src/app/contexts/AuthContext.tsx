import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getToken, clearToken, setToken } from "@/app/lib/api/client";
import type { ThirdPartyTokenPayload } from "@/app/types";

interface AuthState {
  thirdPartyId: string;
  thirdPartyName: string;
}

interface AuthContextValue {
  auth: AuthState | null;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function decodePayload(token: string): ThirdPartyTokenPayload | null {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(json) as ThirdPartyTokenPayload;
    if (payload.token_type !== "third_party") return null;
    return payload;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(null);

  const initFromStorage = useCallback(() => {
    const token = getToken();
    if (!token) return;
    const payload = decodePayload(token);
    if (!payload) {
      clearToken();
      return;
    }
    setAuth({ thirdPartyId: payload.third_party_id, thirdPartyName: payload.third_party_name });
  }, []);

  useEffect(() => { initFromStorage(); }, [initFromStorage]);

  function login(token: string) {
    setToken(token);
    const payload = decodePayload(token);
    if (payload) {
      setAuth({ thirdPartyId: payload.third_party_id, thirdPartyName: payload.third_party_name });
    }
  }

  function logout() {
    clearToken();
    setAuth(null);
  }

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
