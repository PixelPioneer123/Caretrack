import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); }
    catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  // Full patient profile (including health conditions) for the logged-in patient
  const [profile, setProfile] = useState(null);

  const refreshProfile = useCallback(async () => {
    try {
      const { data } = await api.get("/patients/me");
      setProfile(data.data);
      return data.data;
    } catch {
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (token && user?.role === "patient") refreshProfile();
  }, [token, user?.role, refreshProfile]);

  const login = async (email, password) => {
    const { data } = await api.post("/patients/login", { email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("caretrack_skip_profile");
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  const value = useMemo(() => ({
    user, token, profile, refreshProfile, isAuthenticated: Boolean(token && user), login, logout,
  }), [user, token, profile, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
