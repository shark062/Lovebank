import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Sessão de login — "Lembrar de mim" real:
// marcado = localStorage (continua logado ao fechar o navegador);
// desmarcado = sessionStorage (a sessão some ao fechar o navegador).
export interface AuthSession {
  user: { id: string; name: string; partnerName?: string | null; username?: string; theme?: string | null };
  token: string;
  refreshToken: string;
}

// O armazenamento que guarda a sessão atual (onde está o refresh token).
function sessionStore(): Storage {
  try {
    return localStorage.getItem("refreshToken") ? localStorage : sessionStorage;
  } catch {
    return localStorage;
  }
}

// Função para obter o token de autenticação (de qualquer dos dois lugares)
export function getAuthToken(): string | null {
  try {
    return localStorage.getItem("authToken") ?? sessionStorage.getItem("authToken");
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthSession["user"] | null {
  try {
    const raw = localStorage.getItem("user") ?? sessionStorage.getItem("user");
    if (!raw) return null;
    const user = JSON.parse(raw);
    return user?.id ? user : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession, remember: boolean): void {
  const store = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  try {
    other.removeItem("authToken");
    other.removeItem("refreshToken");
    other.removeItem("user");
    store.setItem("authToken", session.token);
    store.setItem("refreshToken", session.refreshToken);
    store.setItem("user", JSON.stringify(session.user));
  } catch {
    // armazenamento indisponível: a sessão continua só em memória
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("refreshToken");
    sessionStorage.removeItem("user");
  } catch {
    // ignora
  }
}

function clearAuthAndRedirect() {
  clearAuthSession();
  if (window.location.pathname !== "/auth") {
    window.location.href = "/auth";
  }
}

// Tenta renovar o token de acesso (1x). Retorna true se conseguiu.
let refreshing: Promise<boolean> | null = null;
async function tryRefreshToken(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const store = sessionStore();
      const refreshToken = store.getItem("refreshToken");
      if (!refreshToken) return false;
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (!data?.accessToken) return false;
      // Renova no mesmo lugar onde a sessão vive (local ou session).
      store.setItem("authToken", data.accessToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

async function doFetch(
  method: string,
  url: string,
  data?: unknown,
  retried = false,
): Promise<Response> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (data) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  // Token expirado (15 min): tenta renovar 1x e repete a requisição original.
  if ((res.status === 401 || res.status === 403) && !retried && (localStorage.getItem("refreshToken") || sessionStorage.getItem("refreshToken"))) {
    const ok = await tryRefreshToken();
    if (ok) return doFetch(method, url, data, true);
    clearAuthAndRedirect();
  }
  return res;
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await doFetch(method, url, data);
  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await doFetch("GET", queryKey.join("/") as string);

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
