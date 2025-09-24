
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/dashboard";
import NotFound from "./pages/not-found";
import ErrorBoundary from "./components/error-boundary";
import { useTheme } from "./hooks/use-theme";
import { queryClient } from "./lib/queryClient";
import "./index.css";

function App() {
  const { theme } = useTheme();

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <div className={`min-h-screen bg-white ${theme}`}>
          <Router>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Router>
        </div>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
