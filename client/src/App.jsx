import { useCallback, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import {
  LoginView,
  RegisterView,
  ForgotPasswordView,
  ResetPasswordView,
} from "./components/AuthViews.jsx";
import { AcceptInviteView, WorkspaceApp } from "./components/WorkspaceApp.jsx";

function Router() {
  const { user, loading } = useAuth();
  const [location, setLocation] = useState(() => ({
    pathname: window.location.pathname,
    search: window.location.search,
  }));
  const [flashMessage, setFlashMessage] = useState("");

  useEffect(() => {
    const onPop = () => {
      setLocation({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((to, message = "") => {
    window.history.pushState({}, "", to);
    const url = new URL(to, window.location.origin);
    setLocation({ pathname: url.pathname, search: url.search });
    setFlashMessage(message);
  }, []);

  // Public marketing homepage is always accessible at `/`
  if (location.pathname === "/") {
    return <HomePage onNavigate={navigate} />;
  }

  if (loading) {
    return (
      <div className="auth-shell">
        <div className="muted">Loading workspace...</div>
      </div>
    );
  }

  const params = new URLSearchParams(location.search);
  const token = params.get("token") || "";

  if (!user) {
    if (location.pathname === "/signup" || location.pathname === "/register") {
      return <RegisterView onNavigate={navigate} />;
    }
    if (location.pathname === "/forgot-password") {
      return <ForgotPasswordView onNavigate={navigate} />;
    }
    if (location.pathname === "/reset-password") {
      return <ResetPasswordView onNavigate={navigate} token={token} />;
    }
    return <LoginView onNavigate={navigate} initialMessage={flashMessage} />;
  }

  if (location.pathname === "/accept-invite") {
    return <AcceptInviteView token={token} onNavigate={navigate} />;
  }

  return <WorkspaceApp pathname={location.pathname} onNavigate={navigate} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
