import { createContext, useContext, useEffect, useState } from "react";

type Theme = "default" | "purple" | "green" | "blue" | "orange" | "teal";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const initialState: ThemeProviderState = {
  theme: "default",
  setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = "default",
  storageKey = "casal-finance-theme",
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(storageKey) as Theme) || defaultTheme
  );

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Remove all theme classes
    root.classList.remove("theme-purple", "theme-green", "theme-blue", "theme-orange", "theme-teal");
    
    if (theme !== "default") {
      root.classList.add(`theme-${theme}`);
    }
    
    // Apply CSS custom properties based on theme
    const themeColors = {
      default: { primary: '#ec4899', secondary: '#f472b6' },
      purple: { primary: '#8b5cf6', secondary: '#a78bfa' },
      green: { primary: '#10b981', secondary: '#34d399' },
      blue: { primary: '#3b82f6', secondary: '#60a5fa' },
      orange: { primary: '#f97316', secondary: '#fb923c' },
      teal: { primary: '#14b8a6', secondary: '#5eead4' }
    };
    
    const colors = themeColors[theme];
    root.style.setProperty('--primary', colors.primary);
    root.style.setProperty('--secondary', colors.secondary);
  }, [theme]);

  const value = {
    theme,
    setTheme: (theme: Theme) => {
      localStorage.setItem(storageKey, theme);
      setTheme(theme);
    },
  };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider");

  return context;
};
