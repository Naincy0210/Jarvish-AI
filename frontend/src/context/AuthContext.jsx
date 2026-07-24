import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  fetchProfile,
  getToken,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const loadProfile = useCallback(async () => {
    const current = getToken();
    if (!current) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const profile = await fetchProfile();
      setUser(profile);
      setToken(current);
    } catch {
      // Token invalid/expired — clear session
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const login = useCallback(async (email, password) => {
    const data = await loginUser(email, password);
    setToken(data.access_token);
    setLoading(true);
    try {
      const profile = await fetchProfile();
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
    return data;
  }, []);

  const register = useCallback(async ({ email, password, full_name }) => {
    await registerUser({ email, password, full_name });
    return login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    await logoutUser();
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token),
        refreshProfile: loadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
