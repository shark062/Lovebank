import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BACKGROUNDS,
  COUPLE_UPDATED_EVENT,
  DEFAULT_APPEARANCE,
  DEVICE_APPEARANCE_KEY,
  DEVICE_BG_PHOTO_KEY,
  FONTS,
  FONT_SIZES,
  THEMES,
  appearanceKey,
  backgroundPhotoKey,
  getBackground,
  getCoupleDisplayName,
  getCoupleNames,
  getFont,
  getFontSize,
  getTheme,
  isDefaultAppearance,
  loadAppearance,
  notifyCoupleUpdated,
  parseServerAppearance,
  type AppearancePrefs,
  type BackgroundId,
  type FontId,
  type FontSizeId,
  type ModeId,
  type ThemeId,
} from "@/lib/appearance";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

export type { AppearancePrefs, BackgroundId, FontId, FontSizeId, ModeId, ThemeId };
export { BACKGROUNDS, FONTS, FONT_SIZES, THEMES };

interface AppearanceContextValue extends AppearancePrefs {
  setTheme: (theme: ThemeId) => void;
  setMode: (mode: ModeId) => void;
  toggleMode: () => void;
  setFont: (font: FontId) => void;
  setFontSize: (size: FontSizeId) => void;
  setBackground: (background: BackgroundId) => void;
  /** Foto de fundo (data URL) ou null quando não há foto. */
  customPhoto: string | null;
  setCustomPhoto: (dataUrl: string) => void;
  clearCustomPhoto: () => void;
  setCoupleName: (name: string) => void;
  coupleDisplayName: string;
  coupleNames: { partner1: string; partner2: string };
  /** Relê nomes do casal do localStorage (após salvar perfil em outra tela). */
  refreshCouple: () => void;
  resetAppearance: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | undefined>(undefined);

function applyToRoot(prefs: AppearancePrefs, customPhoto: string | null): void {
  const root = window.document.documentElement;
  const theme = getTheme(prefs.theme);
  const font = getFont(prefs.font);
  const size = getFontSize(prefs.fontSize);
  const background = getBackground(prefs.background);

  root.classList.toggle("dark", prefs.mode === "dark");
  root.classList.toggle("light", prefs.mode === "light");
  root.dataset.theme = theme.id;
  root.dataset.font = font.id;
  root.dataset.background = background.id;
  root.dataset.fontSize = size.id;

  // Cores do tema (trios HSL — o Tailwind consome como hsl(var(--primary))).
  root.style.setProperty("--primary", theme.primary);
  root.style.setProperty("--secondary", theme.secondary);
  root.style.setProperty("--ring", theme.primary);
  root.style.setProperty("--chart-1", theme.primary);
  root.style.setProperty("--chart-2", theme.secondary);
  root.style.setProperty("--gradient-primary", theme.gradientPrimary);
  root.style.setProperty("--gradient-secondary", theme.gradientSecondary);
  root.style.setProperty("--font-sans", font.body);
  root.style.setProperty("--font-display", font.display);

  // Tamanho de fonte: font-size na raiz escala os rem do Tailwind no app todo.
  root.style.fontSize = `${size.px}px`;

  // Plano de fundo: "Padrão" usa o gradiente do tema; os demais usam o
  // gradiente próprio (versão escura ou clara conforme o modo).
  const gradientBackground =
    background.id === "default"
      ? theme.gradientBackground
      : prefs.mode === "dark"
        ? background.dark
        : background.light;
  root.style.setProperty("--gradient-background", gradientBackground);

  // Foto de fundo enviada pelo usuário.
  if (background.id === "photo" && customPhoto) {
    root.classList.add("has-custom-bg");
    root.style.setProperty("--app-bg-image", `url("${customPhoto}")`);
  } else {
    root.classList.remove("has-custom-bg");
    root.style.removeProperty("--app-bg-image");
  }
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  // O usuário vem do AuthProvider (reativo): quando ele loga/desloga, o
  // userId muda e a aparência daquele usuário é carregada + buscada do
  // servidor. Antes o usuário era lido uma vez na montagem (o provedor
  // ficava acima do AuthProvider), então um login sem recarregar a página
  // não buscava a aparência do servidor e cada navegador ficava com as
  // cores do seu próprio localStorage.
  const { user } = useAuth();
  const userId = user?.id;
  const [prefs, setPrefs] = useState<AppearancePrefs>(() =>
    loadAppearance(userId, user?.theme),
  );
  const [customPhoto, setCustomPhotoState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(backgroundPhotoKey(userId));
    } catch {
      return null;
    }
  });
  const [coupleNames, setCoupleNames] = useState(() => getCoupleNames());
  // Sincronização com o servidor (GET/PUT /api/appearance): a troca
  // local aplica na hora e o servidor recebe a mudança sem bloquear.
  // O servidor é a fonte da verdade entre aparelhos/casal — por isso o
  // app busca a aparência do servidor ao logar e a cada 30 s (para o
  // parceiro ver fundo/nome do casal mudados), sem apagar uma troca
  // local feita há menos de 5 s.
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const lastLocalChangeRef = useRef(0);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const queueServerSync = useCallback((patch: Partial<AppearancePrefs>) => {
    lastLocalChangeRef.current = Date.now();
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      api.updateAppearance(patch).catch(() => {});
    }, 400);
  }, []);

  const applyServerAppearance = useCallback((server: AppearancePrefs): boolean => {
    const current = prefsRef.current;
    if (
      current.theme === server.theme &&
      current.mode === server.mode &&
      current.font === server.font &&
      current.fontSize === server.fontSize &&
      current.background === server.background &&
      current.coupleName === server.coupleName
    ) {
      return false;
    }
    setPrefs(server);
    return true;
  }, []);

  const fetchServerAppearance = useCallback(async () => {
    try {
      const parsed = parseServerAppearance(await api.getAppearance());
      if (!parsed) return;
      // Migração: servidor ainda no padrão, mas este aparelho já tem
      // escolhas — manda as do aparelho para o servidor, não apaga.
      if (isDefaultAppearance(parsed) && !isDefaultAppearance(prefsRef.current)) {
        api.updateAppearance(prefsRef.current).catch(() => {});
        return;
      }
      if (Date.now() - lastLocalChangeRef.current < 5000) return;
      applyServerAppearance(parsed);
    } catch {
      // Sem rede/servidor: fica só o localStorage, como antes.
    }
  }, [applyServerAppearance]);

  // Quando o usuário logado muda (login/logout/troca de conta): carrega
  // a aparência salva daquele usuário — ou a do aparelho, ao deslogar
  // (a tela de login mostra o último tema usado neste aparelho).
  // A busca no servidor (efeito abaixo) aplica a versão do servidor
  // por cima, sem piscar o padrão.
  const prevUserIdRef = useRef<string | undefined>(userId);
  const refreshCouple = useCallback(() => {
    setCoupleNames(getCoupleNames());
  }, []);
  useEffect(() => {
    if (prevUserIdRef.current === userId) return;
    prevUserIdRef.current = userId;
    setPrefs(loadAppearance(userId, user?.theme));
    try {
      setCustomPhotoState(localStorage.getItem(backgroundPhotoKey(userId)));
    } catch {
      setCustomPhotoState(null);
    }
    refreshCouple();
  }, [userId, user?.theme, refreshCouple]);

  // Ao logar: carrega a aparência do servidor (por cima do localStorage,
  // que entra primeiro para não piscar a tela com o padrão).
  useEffect(() => {
    if (!userId) return;
    fetchServerAppearance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // O parceiro mudou o fundo/nome do casal? Busca a cada 30 s e ao
  // voltar o foco para a janela — a mudança aparece sem recarregar.
  useEffect(() => {
    if (!userId) return;
    const interval = setInterval(fetchServerAppearance, 30000);
    const onFocus = () => fetchServerAppearance();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [userId, fetchServerAppearance]);

  // Quando o perfil/nome do casal muda em outra tela, atualiza a exibição.
  useEffect(() => {
    window.addEventListener(COUPLE_UPDATED_EVENT, refreshCouple);
    return () => window.removeEventListener(COUPLE_UPDATED_EVENT, refreshCouple);
  }, [refreshCouple]);

  // Aplica no <html> sempre que qualquer preferência muda, e persiste
  // por usuário no localStorage (sem voltar ao padrão no refresh).
  useEffect(() => {
    applyToRoot(prefs, customPhoto);
    try {
      localStorage.setItem(appearanceKey(userId), JSON.stringify(prefs));
      // Espelho no aparelho: a tela de login (sem usuário logado) mostra
      // o último tema usado neste aparelho, em vez de voltar ao padrão.
      localStorage.setItem(DEVICE_APPEARANCE_KEY, JSON.stringify(prefs));
    } catch {
      // localStorage cheio/indisponível: a aparência continua valendo na sessão
    }
  }, [prefs, customPhoto, userId]);

  // Cada troca aplica na hora, salva no localStorage (efeito abaixo)
  // e sincroniza com o servidor — sem bloquear a troca.
  const setTheme = useCallback(
    (theme: ThemeId) => {
      setPrefs((prev) => ({ ...prev, theme }));
      queueServerSync({ theme });
    },
    [queueServerSync],
  );

  const setMode = useCallback(
    (mode: ModeId) => {
      setPrefs((prev) => ({ ...prev, mode }));
      queueServerSync({ mode });
    },
    [queueServerSync],
  );

  const toggleMode = useCallback(() => {
    const next = prefsRef.current.mode === "dark" ? "light" : "dark";
    setPrefs((prev) => ({ ...prev, mode: next }));
    queueServerSync({ mode: next });
  }, [queueServerSync]);

  const setFont = useCallback(
    (font: FontId) => {
      setPrefs((prev) => ({ ...prev, font }));
      queueServerSync({ font });
    },
    [queueServerSync],
  );

  const setFontSize = useCallback(
    (fontSize: FontSizeId) => {
      setPrefs((prev) => ({ ...prev, fontSize }));
      queueServerSync({ fontSize });
    },
    [queueServerSync],
  );

  const setBackground = useCallback(
    (background: BackgroundId) => {
      setPrefs((prev) => ({ ...prev, background }));
      // Com casal, o servidor grava o fundo no casal (compartilhado);
      // sem casal, grava no usuário. O front não precisa distinguir.
      queueServerSync({ background });
    },
    [queueServerSync],
  );

  const setCustomPhoto = useCallback(
    (dataUrl: string) => {
      try {
        localStorage.setItem(backgroundPhotoKey(userId), dataUrl);
        // Espelho no aparelho: a tela de login mostra a mesma foto.
        localStorage.setItem(DEVICE_BG_PHOTO_KEY, dataUrl);
      } catch {
        // Foto grande demais para o localStorage: aplica só na sessão.
      }
      setCustomPhotoState(dataUrl);
      setPrefs((prev) => ({ ...prev, background: "photo" }));
    },
    [userId],
  );

  const clearCustomPhoto = useCallback(() => {
    try {
      localStorage.removeItem(backgroundPhotoKey(userId));
      localStorage.removeItem(DEVICE_BG_PHOTO_KEY);
    } catch {
      // ignora
    }
    setCustomPhotoState(null);
    setPrefs((prev) => ({ ...prev, background: prev.background === "photo" ? "default" : prev.background }));
  }, [userId]);

  const setCoupleName = useCallback(
    (name: string) => {
      const coupleName = name.trim().slice(0, 60);
      setPrefs((prev) => ({ ...prev, coupleName }));
      queueServerSync({ coupleName });
      notifyCoupleUpdated();
    },
    [queueServerSync],
  );

  const resetAppearance = useCallback(() => {
    setPrefs(DEFAULT_APPEARANCE);
    setCustomPhotoState(null);
    // Restaura também no servidor — com casal, fundo e nome voltam ao
    // padrão para os dois membros (são compartilhados).
    api.updateAppearance({ ...DEFAULT_APPEARANCE }).catch(() => {});
    try {
      localStorage.removeItem(backgroundPhotoKey(userId));
    } catch {
      // ignora
    }
  }, [userId]);

  const coupleDisplayName = useMemo(() => {
    if (prefs.coupleName.trim()) return prefs.coupleName.trim();
    return `${coupleNames.partner1} & ${coupleNames.partner2}`;
  }, [prefs.coupleName, coupleNames]);

  const value: AppearanceContextValue = {
    ...prefs,
    setTheme,
    setMode,
    toggleMode,
    setFont,
    setFontSize,
    setBackground,
    customPhoto,
    setCustomPhoto,
    clearCustomPhoto,
    setCoupleName,
    coupleDisplayName,
    coupleNames,
    refreshCouple,
    resetAppearance,
  };

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  const context = useContext(AppearanceContext);
  if (context === undefined) {
    throw new Error("useAppearance deve ser usado dentro de um AppearanceProvider");
  }
  return context;
}

/** Compatibilidade com o hook antigo: só tema. */
export function useTheme(): { theme: ThemeId; setTheme: (theme: ThemeId) => void } {
  const { theme, setTheme } = useAppearance();
  return { theme, setTheme };
}

/** Nome de exibição do casal, reativo a mudanças feitas em outras telas. */
export function useCoupleDisplayName(): string {
  const { coupleDisplayName } = useAppearance();
  return coupleDisplayName;
}

export { getCoupleDisplayName };
