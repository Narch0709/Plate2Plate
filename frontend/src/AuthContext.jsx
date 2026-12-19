import { useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";

import { AuthContext } from "./auth/session";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me")
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const end = () => setUser(null);
    window.addEventListener("session-ended", end);
    return () => window.removeEventListener("session-ended", end);
  }, []);

  async function login(email, password) {
    const data = await api("/auth/login", { method: "POST", form: { username: email, password } });
    setToken(data.access_token);
    const me = await api("/auth/me");
    setUser(me);
    return me;
  }

  async function register(payload) {
    await api("/auth/register", { method: "POST", body: payload });
    return login(payload.email, payload.password);
  }

  function logout() {
    api("/auth/logout",{method:"POST"}).catch(()=>{});
    clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
