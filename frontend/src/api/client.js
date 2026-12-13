const VERCEL_RENDER_FALLBACK = "https://event-ticket-booking-f9t6.onrender.com";

export function getDefaultApiBaseUrl(env = import.meta.env) {
  if (env?.VITE_API_BASE_URL !== undefined) {
    return env.VITE_API_BASE_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname.endsWith("vercel.app")
  ) {
    return VERCEL_RENDER_FALLBACK;
  }
  return "";
}

export function buildApiUrl(path, baseUrl = getDefaultApiBaseUrl()) {
  const normalizedBase = (baseUrl || "").replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(buildApiUrl(path), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}
