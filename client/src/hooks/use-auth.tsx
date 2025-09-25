import { createContext, useContext, useState, useEffect, ReactNode } from "react";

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
  login: (authResult: { user: User; token: string; refreshToken: string }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verificar se há token salvo no localStorage
    const savedToken = localStorage.getItem("authToken");
    const savedUser = localStorage.getItem("user");

    if (savedToken && savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        setToken(savedToken);
      } catch (error) {
        console.error("Erro ao recuperar dados do usuário:", error);
        logout();
      }
    }
    
    setIsLoading(false);
  }, []);

  const login = (authResult: { user: User; token: string; refreshToken: string }) => {
    setUser(authResult.user);
    setToken(authResult.token);
    
    localStorage.setItem("authToken", authResult.token);
    localStorage.setItem("refreshToken", authResult.refreshToken);
    localStorage.setItem("user", JSON.stringify(authResult.user));
  };

  const logout = async () => {
    const token = localStorage.getItem("authToken");
    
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
    
    // Limpar estado local
    setUser(null);
    setToken(null);
    
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    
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