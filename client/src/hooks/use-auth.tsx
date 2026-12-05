import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { clearAuthSession, getAuthToken, getStoredUser, saveAuthSession } from "@/lib/queryClient";

interface User {
  id: string;
  username: string;
  name: string;
  partnerName?: string;
  theme?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (authResult: { user: User; token: string; refreshToken: string }, remember?: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verificar se há sessão salva (localStorage ou sessionStorage)
    const savedToken = getAuthToken();
    const savedUser = getStoredUser();

    if (savedToken && savedUser) {
      setUser(savedUser as User);
      setToken(savedToken);
    }
    
    setIsLoading(false);
  }, []);

  const login = (authResult: { user: User; token: string; refreshToken: string }, remember = true) => {
    setUser(authResult.user);
    setToken(authResult.token);
    saveAuthSession(authResult, remember);
  };

  const logout = async () => {
    const token = getAuthToken();
    
    // Tentar fazer logout no servidor (invalidar sessão)
    if (token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      } catch (error) {
        console.error("Erro no logout do servidor:", error);
        // Continuar com logout local mesmo se houver erro no servidor
      }
    }
    
    // Limpar estado local (dos dois lugares: local e session)
    setUser(null);
    setToken(null);
    
    clearAuthSession();
    
    // Redirecionar para auth
    window.location.href = "/auth";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return context;
}