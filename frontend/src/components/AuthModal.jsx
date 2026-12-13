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
        <h2 className="text-xl font-bold text-[#1E1E1E]">
          {mode === "login" ? "Sign In" : "Create Account"}
        </h2>
        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[#5C5B57] hover:text-[#1E1E1E] text-sm cursor-pointer"
          >
            Close
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8F7F2] p-1 border border-[#1E1E1E]/10">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`rounded-lg py-1.5 text-sm font-semibold transition cursor-pointer ${
            mode === "login"
              ? "bg-[#C82323] text-[#F8F7F2] shadow-xs"
              : "text-[#5C5B57] hover:text-[#1E1E1E]"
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
              ? "bg-[#C82323] text-[#F8F7F2] shadow-xs"
              : "text-[#5C5B57] hover:text-[#1E1E1E]"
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
              className="block text-xs font-semibold text-[#5C5B57] mb-1"
            >
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
              placeholder="Jane Doe"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-semibold text-[#5C5B57] mb-1"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-semibold text-[#5C5B57] mb-1"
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
            className="w-full rounded-xl border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p className="rounded-xl border border-[#C82323]/30 bg-[#C82323]/10 px-3 py-2 text-xs text-[#a91c1c]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#C82323] px-4 py-2.5 text-sm font-semibold text-[#F8F7F2] hover:bg-[#a91c1c] disabled:opacity-50 transition cursor-pointer"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E1E]/40 backdrop-blur-sm p-4">
      {card}
    </div>
  );
}
