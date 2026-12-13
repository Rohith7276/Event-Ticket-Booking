import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client.js";
import { useAuthTabTransition } from "../hooks/useGsapAnimations.js";
import { validateAuthForm } from "../utils/validation.js";
import FormFieldError from "./FormFieldError.jsx";

function UserIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" x2="22" y1="2" y2="22" />
      </svg>
    );
  }
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function AuthModal({ onClose, onAuthenticated, inline = false }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const fieldsRef = useRef(null);

  useAuthTabTransition(fieldsRef, mode);

  const clearFieldError = (field) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateAuthForm({ mode, name, email, password });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const trimmedName = name.trim();
      const trimmedEmail = email.trim();

      if (mode === "register") {
        await apiRequest("/api/auth/register", {
          method: "POST",
          body: { name: trimmedName, email: trimmedEmail, password },
        });
      }

      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: trimmedEmail, password },
      });

      toast.success(
        mode === "register"
          ? "Account created! Welcome."
          : "Signed in successfully."
      );
      onAuthenticated(data.token, data.user);
      if (onClose) {
        onClose();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isLogin = mode === "login";

  const card = (
    <div className="auth-card-elevated w-full max-w-[440px] p-6 sm:p-7 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {isLogin ? "Welcome back" : "Create Account"}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {isLogin
              ? "Sign in to manage your bookings and reserve seats."
              : "Join in seconds to book live events in real time."}
          </p>
        </div>
        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm cursor-pointer"
          >
            Close
          </button>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-subtle)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={isLogin}
          onClick={() => handleModeChange("login")}
          className={`rounded-lg py-2 text-xs font-bold tracking-wide transition cursor-pointer ${
            isLogin
              ? "bg-[var(--brand-primary)] text-[var(--accent-text)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isLogin}
          onClick={() => handleModeChange("register")}
          className={`rounded-lg py-2 text-xs font-bold tracking-wide transition cursor-pointer ${
            !isLogin
              ? "bg-[var(--brand-primary)] text-[var(--accent-text)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div ref={fieldsRef} className="auth-form-fields space-y-4">
          {!isLogin && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  <UserIcon />
                </span>
                <input
                  id="auth-name"
                  type="text"
                  required
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "auth-name-error" : undefined}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError("name");
                  }}
                  className={`theme-input auth-input w-full rounded-xl pl-10 pr-3 py-2.5 text-sm transition ${
                    errors.name ? "!border-[#C82323] dark:!border-[#E03E3E]" : ""
                  }`}
                  placeholder="Jane Doe"
                />
              </div>
              <FormFieldError id="auth-name-error" message={errors.name} />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Email
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                <MailIcon />
              </span>
              <input
                id="auth-email"
                type="email"
                required
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "auth-email-error" : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                className={`theme-input auth-input w-full rounded-xl pl-10 pr-3 py-2.5 text-sm transition ${
                  errors.email ? "!border-[#C82323] dark:!border-[#E03E3E]" : ""
                }`}
                placeholder="you@example.com"
              />
            </div>
            <FormFieldError id="auth-email-error" message={errors.email} />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                <LockIcon />
              </span>
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={isLogin ? undefined : 6}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "auth-password-error" : undefined
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                className={`theme-input auth-input w-full rounded-xl pl-10 pr-10 py-2.5 text-sm transition ${
                  errors.password ? "!border-[#C82323] dark:!border-[#E03E3E]" : ""
                }`}
                placeholder={
                  isLogin ? "Enter your password" : "At least 6 characters"
                }
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>
            <FormFieldError
              id="auth-password-error"
              message={errors.password}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[var(--accent-text)] hover:bg-[var(--brand-hover)] hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 transition cursor-pointer"
        >
          {submitting && (
            <svg
              className="animate-spin h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
                className="opacity-25"
              />
              <path
                fill="currentColor"
                d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                className="opacity-85"
              />
            </svg>
          )}
          {submitting
            ? "Please wait..."
            : isLogin
              ? "Sign In \u2192"
              : "Create Account \u2192"}
        </button>
      </form>
    </div>
  );

  if (inline) {
    return card;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop)] backdrop-blur-sm p-4">
      {card}
    </div>
  );
}
