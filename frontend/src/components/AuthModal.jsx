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
    <div className="w-full max-w-md rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-lg shadow-[#1F1A17]/5 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#1F1A17]">
          {mode === "login" ? "Sign In" : "Create Account"}
        </h2>
        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E655E] hover:text-[#1F1A17] text-sm cursor-pointer"
          >
            Close
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F8F7F2] p-1 border border-[#E6E1D6]">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`rounded-md py-1.5 text-sm font-medium transition cursor-pointer ${
            mode === "login"
              ? "bg-[#BB3333] text-white shadow-sm"
              : "text-[#6E655E] hover:text-[#1F1A17]"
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
          className={`rounded-md py-1.5 text-sm font-medium transition cursor-pointer ${
            mode === "register"
              ? "bg-[#BB3333] text-white shadow-sm"
              : "text-[#6E655E] hover:text-[#1F1A17]"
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
              className="block text-xs font-medium text-[#524A44] mb-1"
            >
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              placeholder="Jane Doe"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-[#524A44] mb-1"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-[#524A44] mb-1"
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
            className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-[#BB3333]/30 bg-[#BB3333]/10 px-3 py-2 text-xs text-[#9E2828]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-[#BB3333] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E2828] disabled:opacity-50 transition cursor-pointer"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 backdrop-blur-sm p-4">
      {card}
    </div>
  );
}
