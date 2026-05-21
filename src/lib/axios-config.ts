import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";

export const TOKEN_STORAGE_KEY = "token";
export const REFRESH_TOKEN_STORAGE_KEY = "refreshToken";
export const USER_STORAGE_KEY = "user";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!BASE_URL && typeof window !== "undefined") {
  // eslint-disable-next-line no-console
  console.warn(
    "[secure-store] NEXT_PUBLIC_API_BASE_URL is not set. API requests will fail.",
  );
}

const normalizedBase = (BASE_URL ?? "").replace(/\/+$/, "");

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
};

/**
 * Resolve the `X-Active-Role` header value for the current request.
 *
 * The backend honors `X-Active-Role` as a *down-scope* hint: a privileged
 * user (admin/manager) can explicitly act as a lower-privilege persona for
 * a single request, and the backend's `forClientScope` / `RolesGuard` /
 * warehouse-scoping all read from this header instead of the raw JWT roles.
 *
 * We only send it when the user actually has more than one role — single-
 * role users have nothing to down-scope to, and the header would just be
 * noise on the wire (the backend would ignore it for unknown roles anyway).
 *
 * Header value matches the backend role enum: UPPER_SNAKE_CASE.
 */
const getActiveRoleHeader = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      role?: string;
      roles?: string[];
    };
    const roles = Array.isArray(parsed.roles) ? parsed.roles : [];
    if (roles.length <= 1) return null;
    if (!parsed.role) return null;
    return parsed.role.toUpperCase();
  } catch {
    return null;
  }
};

const clearSession = () => {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
};

const createApiInstance = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: `${normalizedBase}/store/v1`,
    timeout: 30_000,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });

  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.set("Authorization", `Bearer ${token}`);
    }
    const activeRole = getActiveRoleHeader();
    if (activeRole && config.headers) {
      config.headers.set("X-Active-Role", activeRole);
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const status = error.response?.status;
      const url = error.config?.url ?? "";

      // Auto-clear session on 401 — except on the login call itself, where
      // we want the UI to surface "invalid credentials" without also wiping
      // any in-progress state.
      const isAuthCall =
        url.includes("/auth/login") || url.includes("/auth/refresh");
      if (status === 401 && !isAuthCall && typeof window !== "undefined") {
        clearSession();
        if (!window.location.pathname.startsWith("/sign-in")) {
          window.location.assign("/sign-in");
        }
      }

      return Promise.reject(error);
    },
  );

  return instance;
};

export const api = createApiInstance();

export const setAuthSession = (args: {
  token: string;
  refreshToken?: string;
  user?: unknown;
}) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, args.token);
  if (args.refreshToken) {
    window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, args.refreshToken);
  }
  if (args.user !== undefined) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(args.user));
  }
};

export const clearAuthSession = clearSession;
