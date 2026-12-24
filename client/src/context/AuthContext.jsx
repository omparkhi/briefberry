import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [activeOrgId, setActiveOrgId] = useState(null);
  const [loading, setLoading] = useState(true);

  const syncSession = useCallback(async () => {
    try {
      const data = await apiRequest("/auth/me");
      setUser(data.user);
      const orgs = data.organizations || [];
      setOrganizations(orgs);
      setActiveOrgId((prev) => {
        if (prev && orgs.some((o) => o.id === prev)) return prev;
        return orgs[0]?.id ?? null;
      });
    } catch {
      setUser(null);
      setOrganizations([]);
      setActiveOrgId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/auth/me")
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        const orgs = data.organizations || [];
        setOrganizations(orgs);
        setActiveOrgId((prev) => {
          if (prev && orgs.some((o) => o.id === prev)) return prev;
          return orgs[0]?.id ?? null;
        });
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setOrganizations([]);
        setActiveOrgId(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
      skipAuthRefresh: true,
    });
    setUser(data.user);
    const orgs = data.organizations || [];
    setOrganizations(orgs);
    setActiveOrgId(orgs[0]?.id ?? null);
    return data;
  }, []);

  const register = useCallback(async ({ name, email, password, organizationName }) => {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: {
        email,
        password,
        ...(name ? { name } : {}),
        ...(organizationName ? { organizationName } : {}),
      },
      skipAuthRefresh: true,
    });
    setUser(data.user);
    const orgs = data.organization
      ? [{ ...data.organization, role: "OWNER" }]
      : [];
    setOrganizations(orgs);
    setActiveOrgId(orgs[0]?.id ?? null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST", skipAuthRefresh: true });
    } finally {
      setUser(null);
      setOrganizations([]);
      setActiveOrgId(null);
    }
  }, []);

  const refreshOrganizations = useCallback(async (selectOrgId = null) => {
    const data = await apiRequest("/organizations");
    const orgs = data.organizations || [];
    setOrganizations(orgs);
    setActiveOrgId((prev) => {
      if (selectOrgId && orgs.some((o) => o.id === selectOrgId)) return selectOrgId;
      if (prev && orgs.some((o) => o.id === prev)) return prev;
      return orgs[0]?.id ?? null;
    });
    return orgs;
  }, []);

  const activeOrganization = organizations.find((o) => o.id === activeOrgId) || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        organizations,
        activeOrganization,
        activeOrgId,
        setActiveOrgId,
        loading,
        login,
        register,
        logout,
        syncSession,
        refreshOrganizations,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
