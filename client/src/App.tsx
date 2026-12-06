
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./pages/dashboard";
import AuthPage from "./pages/auth";
import ResetPasswordPage from "./pages/reset-password";
import NotFound from "./pages/not-found";
import ErrorBoundary from "./components/error-boundary";
import { AppearanceProvider } from "./hooks/use-appearance";
import { AuthProvider, useAuth } from "./hooks/use-auth";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import "./index.css";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--gradient-background)" }}
      >
        <div className="text-white text-xl">Carregando...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Router>
      <Routes>
        <Route 
          path="/auth" 
          element={
            isAuthenticated ? <Navigate to="/" replace /> : <AuthPage />
          } 
        />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

function App() {
  return (
    <ErrorBoundary>
      {/* AuthProvider por fora: o AppearanceProvider precisa do usuário
          logado (reativo) para carregar a aparência dele e buscar a do
          servidor ao logar — antes ele ficava por fora e só lia o usuário
          na montagem, então cada navegador ficava com as cores do seu
          próprio localStorage. */}
      <AuthProvider>
        <AppearanceProvider>
          <QueryClientProvider client={queryClient}>
            {/* Sem cor de fundo aqui: o fundo escolhido pelo usuário
                (tema/fundo, em body via --gradient-background) vale para
                todas as telas — antes o branco/cinza cobria o gradiente. */}
            <div className="min-h-screen">
              <AppRoutes />
              <Toaster />
            </div>
          </QueryClientProvider>
        </AppearanceProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
