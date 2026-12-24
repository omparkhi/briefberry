import { useState } from "react";
import customerAvatar from "../assets/customer-avatar.jpg";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AuthLayout } from "./auth/AuthLayout.jsx";

function EyeIcon({ visible }) {
  return visible ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="m1 1 22 22" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function CheckIcon({ className = "text-brand" }) {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M4 10.5l4 4 8-8.5" />
    </svg>
  );
}

const INPUT_CLASS =
  "w-full border border-default bg-surface px-4 py-3 text-[14.5px] text-primary placeholder:text-muted/60 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const SUBMIT_CLASS =
  "w-full cursor-pointer bg-surface-dark px-5 py-3.5 text-ui font-medium text-on-dark transition-colors hover:bg-ink-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-65";

function SignupSideCard() {
  return (
    <div>
      <svg width="26" height="20" viewBox="0 0 26 20" fill="currentColor" aria-hidden="true" className="mb-4 text-brand">
        <path d="M0 20V11.2C0 4.6 3.5 0.9 9.5 0l1.1 2.7C7.3 3.6 5.6 5.6 5.3 8.8H10V20H0Zm15.4 0V11.2C15.4 4.6 18.9 0.9 24.9 0L26 2.7c-3.3.9-5 2.9-5.3 6.1h4.7V20H15.4Z" />
      </svg>
      <p className="font-heading text-[21px] font-semibold leading-[1.35] tracking-[-0.015em] text-heading">
        Booked 3x more qualified demos in our very first week using Briefberry&apos;s AI agent.
      </p>
      <div className="mt-6 flex items-center gap-3.5">
        <img
          src={customerAvatar}
          alt="Founder avatar"
          className="h-10 w-10 shrink-0 rounded-full border border-strong object-cover object-top"
        />
        <div>
          <div className="text-[14px] font-semibold text-heading">Founder name</div>
          <div className="text-[13px] text-muted">Role @ Company</div>
        </div>
      </div>
    </div>
  );
}

function LoginSideCard() {
  return (
    <div>
      <div className="mb-5 inline-flex h-11 w-11 items-center justify-center bg-brand-soft text-brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
        </svg>
      </div>
      <h2 className="font-heading text-[21px] font-semibold leading-[1.3] tracking-[-0.015em] text-heading">
        Your AI agent works while you sell
      </h2>
      <ul className="mt-5 space-y-3 text-[14.5px] text-secondary">
        <li className="flex items-center gap-2.5">
          <CheckIcon />
          <span>Monitors real buyer intent signals</span>
        </li>
        <li className="flex items-center gap-2.5">
          <CheckIcon />
          <span>Personalizes outreach across email &amp; social</span>
        </li>
        <li className="flex items-center gap-2.5">
          <CheckIcon />
          <span>Keeps every workspace isolated &amp; secure</span>
        </li>
      </ul>
    </div>
  );
}

export function LoginView({ onNavigate, initialMessage = "" }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      onNavigate("/workspace");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      onNavigate={onNavigate}
      heading="Welcome back"
      subtitle="Sign in to your AI sales & marketing workspace"
      sideCard={<LoginSideCard />}
      topRight={
        <span>
          New to Briefberry?{" "}
          <button
            type="button"
            onClick={() => onNavigate("/signup")}
            className="font-semibold text-primary underline underline-offset-4 transition-colors hover:text-brand"
          >
            Create account
          </button>
        </span>
      }
    >
      {initialMessage && (
        <div role="status" className="mb-4 border border-[#bce5cf] bg-[#e8f8f0] px-4 py-3 text-caption text-[#12693e]">
          {initialMessage}
        </div>
      )}
      {error && (
        <div role="alert" className="mb-4 border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-[13.5px] font-medium text-primary">
            Work email
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            autoComplete="email"
            required
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13.5px] font-medium text-primary">
              Password
            </label>
            <button
              type="button"
              onClick={() => onNavigate("/forgot-password")}
              className="text-[13px] font-medium text-brand transition-colors hover:text-brand-hover"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className={`${INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-muted transition-colors hover:text-primary"
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className={`mt-2 ${SUBMIT_CLASS}`}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-[13px] text-muted">
        Protected by HTTP-only session security
      </p>
    </AuthLayout>
  );
}

export function RegisterView({ onNavigate }) {
  const { register } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    setLoading(true);
    try {
      await register({
        name: fullName,
        email: email.trim(),
        password,
        organizationName: organizationName.trim(),
      });
      onNavigate("/workspace");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      onNavigate={onNavigate}
      heading={
        <span className="sm:whitespace-nowrap">
          High-intent buyers{" "}
          <span aria-hidden="true" className="text-brand">→</span>{" "}
          Pipeline
        </span>
      }
      subtitle="Start reaching the right buyers in minutes"
      sideCard={<SignupSideCard />}
      topRight={
        <span>
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => onNavigate("/login")}
            className="font-semibold text-primary underline underline-offset-4 transition-colors hover:text-brand"
          >
            Sign in here
          </button>
        </span>
      }
    >
      {error && (
        <div role="alert" className="mb-4 border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-first-name" className="mb-1.5 block text-[13.5px] font-medium text-primary">
              First name
            </label>
            <input
              id="signup-first-name"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
              autoComplete="given-name"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="signup-last-name" className="mb-1.5 block text-[13.5px] font-medium text-primary">
              Last name
            </label>
            <input
              id="signup-last-name"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last name"
              autoComplete="family-name"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-1.5 block text-[13.5px] font-medium text-primary">
            Work email
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            autoComplete="email"
            required
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="signup-workspace" className="mb-1.5 block text-[13.5px] font-medium text-primary">
            Workspace name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="signup-workspace"
            type="text"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Acme Growth"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="signup-password" className="mb-1.5 block text-[13.5px] font-medium text-primary">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
              className={`${INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-muted transition-colors hover:text-primary"
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className={`mt-2 ${SUBMIT_CLASS}`}>
          {loading ? "Creating account..." : "Start free trial"}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-center gap-6 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CheckIcon className="text-muted" />
          Free to start
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CheckIcon className="text-muted" />
          Cancel anytime
        </span>
      </div>
    </AuthLayout>
  );
}

export function ForgotPasswordView({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [debugToken, setDebugToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setDebugToken("");
    setLoading(true);
    try {
      const data = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
        skipAuthRefresh: true,
      });
      setMessage(data.message);
      if (data.debugResetToken) {
        setDebugToken(data.debugResetToken);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      onNavigate={onNavigate}
      heading="Reset password"
      subtitle="Enter your email to receive a password reset link"
      sideCard={<LoginSideCard />}
      topRight={
        <button
          type="button"
          onClick={() => onNavigate("/login")}
          className="font-semibold text-primary underline underline-offset-4 transition-colors hover:text-brand"
        >
          Back to sign in
        </button>
      }
    >
      {message && (
        <div role="status" className="mb-4 border border-[#bce5cf] bg-[#e8f8f0] px-4 py-3 text-caption text-[#12693e]">
          {message}
        </div>
      )}
      {debugToken && (
        <div className="mb-4 border border-default bg-brand-soft px-4 py-3 text-caption text-brand-strong">
          <div>Dev mode reset link:</div>
          <button
            type="button"
            onClick={() => onNavigate(`/reset-password?token=${encodeURIComponent(debugToken)}`)}
            className="mt-1 font-semibold underline underline-offset-2"
          >
            Continue to reset password →
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-4 border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="mb-1.5 block text-[13.5px] font-medium text-primary">
            Work email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            required
            className={INPUT_CLASS}
          />
        </div>

        <button type="submit" disabled={loading} className={SUBMIT_CLASS}>
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>
    </AuthLayout>
  );
}

export function ResetPasswordView({ onNavigate, token }) {
  const [resetToken, setResetToken] = useState(token || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { token: resetToken.trim(), password },
        skipAuthRefresh: true,
      });
      onNavigate("/login", "Password updated. Please sign in.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      onNavigate={onNavigate}
      heading="Set new password"
      subtitle="Choose a strong password for your account"
      sideCard={<LoginSideCard />}
      topRight={
        <button
          type="button"
          onClick={() => onNavigate("/login")}
          className="font-semibold text-primary underline underline-offset-4 transition-colors hover:text-brand"
        >
          Back to sign in
        </button>
      }
    >
      {error && (
        <div role="alert" className="mb-4 border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {!token && (
          <div>
            <label htmlFor="reset-token" className="mb-1.5 block text-[13.5px] font-medium text-primary">
              Reset token
            </label>
            <input
              id="reset-token"
              type="text"
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              required
              className={INPUT_CLASS}
            />
          </div>
        )}

        <div>
          <label htmlFor="reset-password" className="mb-1.5 block text-[13.5px] font-medium text-primary">
            New password
          </label>
          <div className="relative">
            <input
              id="reset-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              className={`${INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-muted transition-colors hover:text-primary"
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className={SUBMIT_CLASS}>
          {loading ? "Updating..." : "Update password"}
        </button>
      </form>
    </AuthLayout>
  );
}
