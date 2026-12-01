import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";
const TOKEN_KEY = "accessToken";
const REFRESH_EARLY_BY_MS = 60_000;

/** Authenticated API client. Access tokens are attached by the request interceptor. */
const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Keep refresh calls separate so an expired access token cannot interfere with
// the refresh request itself.
const refreshClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let refreshPromise = null;
let refreshTimer = null;

const AUTHENTICATION_FAILURES = new Set([
  "Authorization header missing",
  "Invalid authorization header",
  "Invalid or expired access token",
  "Invalid token payload",
  "Account is inactive or no longer available",
  "Authentication required",
]);

function getTokenExpiry(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64)).exp * 1000;
  } catch {
    return null;
  }
}

function clearRefreshTimer() {
  if (refreshTimer !== null) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
  clearRefreshTimer();
}

function scheduleAccessTokenRefresh(token) {
  clearRefreshTimer();
  const expiresAt = getTokenExpiry(token);
  if (!expiresAt) return;

  const delay = Math.max(expiresAt - Date.now() - REFRESH_EARLY_BY_MS, 0);
  refreshTimer = setTimeout(() => {
    // Another tab may already have refreshed this shared localStorage token.
    const currentToken = localStorage.getItem(TOKEN_KEY);
    if (currentToken !== token) {
      if (currentToken) scheduleAccessTokenRefresh(currentToken);
      return;
    }

    refreshAccessToken().catch(expireSession);
  }, delay);
}

function storeAccessToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
  scheduleAccessTokenRefresh(token);
}

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post("/auth/refresh")
      .then((response) => {
        const token = response?.data?.data?.accessToken;
        if (!token) throw new Error("Token refresh response was invalid");
        storeAccessToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function expireSession(error) {
  clearAccessToken();
  if (error) error.name = "SessionExpired";
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("stockwise:session-expired"));
  }
}

function isAuthEndpoint(url = "") {
  return ["/auth/login", "/auth/logout", "/auth/refresh"].some((path) =>
    url.includes(path),
  );
}

api.interceptors.request.use(async (config) => {
  let token = localStorage.getItem(TOKEN_KEY);
  if (token && !isAuthEndpoint(config.url)) {
    const expiresAt = getTokenExpiry(token);
    if (expiresAt && expiresAt - Date.now() <= REFRESH_EARLY_BY_MS) {
      try {
        token = await refreshAccessToken();
      } catch (error) {
        expireSession(error);
        return Promise.reject(error);
      }
    } else {
      scheduleAccessTokenRefresh(token);
    }
  }

  if (token) config.headers.Authorization = `Bearer ${token}`;
  const warehouseId = localStorage.getItem("activeWarehouseId");
  if (warehouseId) config.headers["X-Warehouse-Id"] = warehouseId;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error;
    if (
      !response ||
      response.status !== 401 ||
      !config ||
      isAuthEndpoint(config.url)
    ) {
      return Promise.reject(error);
    }

    if (config._retry) {
      if (AUTHENTICATION_FAILURES.has(response.data?.message)) {
        expireSession(error);
      }
      return Promise.reject(error);
    }

    config._retry = true;
    try {
      await refreshAccessToken();
      return api(config);
    } catch (refreshError) {
      expireSession(refreshError);
      return Promise.reject(refreshError);
    }
  },
);

export { storeAccessToken, clearAccessToken };
export default api;

/** Helper to extract a readable error message from any API error. */
export function getApiErrorMessage(error) {
  if (error?.name === "SessionExpired") {
    return "Your session has expired. Please log in again.";
  }
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}
