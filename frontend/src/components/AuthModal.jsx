import { useState } from "react";
import { apiRequest } from "../api/client.js";

export default function AuthModal({ onClose, onAuthenticated, inline = false }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (mode === "register") {
        await apiRequest("/api/auth/register", {
          method: "POST",
          body: { name, email, password },
        });
      }

      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });

      onAuthenticated(data.token, data.user);
      if (onClose) {
        onClose();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const card = (
    <div className="surface-card w-full max-w-md p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          {mode === "login" ? "Sign In" : "Create Account"}
        </h2>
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

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`rounded-lg py-1.5 text-sm font-semibold transition cursor-pointer ${
            mode === "login"
              ? "bg-[var(--accent)] text-[var(--accent-text)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          Login Tab
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError("");
          }}
          className={`rounded-lg py-1.5 text-sm font-semibold transition cursor-pointer ${
            mode === "register"
              ? "bg-[var(--accent)] text-[var(--accent-text)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          Register Tab
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <div>
            <label
              htmlFor="auth-name"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
            >
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              placeholder="Jane Doe"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="theme-input w-full rounded-xl px-3 py-2 text-sm"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="theme-input w-full rounded-xl px-3 py-2 text-sm"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p className="rounded-xl border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-3 py-2 text-xs text-[var(--text-danger)]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition cursor-pointer"
        >
          {submitting
            ? "Please wait..."
            : mode === "login"
              ? "Login"
              : "Register"}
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
