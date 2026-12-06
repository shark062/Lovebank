// Definições centrais de aparência do Lovebank.
// Tudo aqui é dado real, aplicado de verdade via variáveis CSS no <html>.
// Persistência: localStorage por usuário (instantâneo, offline) + servidor
// (GET/PUT /api/appearance — tema/modo/fonte/tamanho no users; fundo e
// nome do casal no couples, quando há casal vinculado, e valem para os
// dois membros). A foto de fundo personalizada NÃO vai para o servidor:
// ela continua só neste aparelho (imagem grande em base64).

export type ThemeId =
  | "default"
  | "purple"
  | "green"
  | "blue"
  | "orange"
  | "teal"
  | "red"
  | "gold"
  | "black"
  | "lilac"
  | "coral"
  | "midnight";

export type ModeId = "dark" | "light";

export type FontId = "inter" | "poppins" | "montserrat" | "playfair" | "caveat";

export type FontSizeId = "small" | "medium" | "large";

export type BackgroundId =
  | "default"
  | "romantic"
  | "night"
  | "sunset"
  | "sea"
  | "forest"
  | "soft"
  | "photo";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  /** Trios HSL ("H S% L%") — o Tailwind consome como hsl(var(--primary)). */
  primary: string;
  secondary: string;
  gradientPrimary: string;
  gradientSecondary: string;
  gradientBackground: string;
  /** Classes Tailwind literais para a prévia na grade de temas. */
  preview: string;
}

export const THEMES: ThemeDef[] = [
  {
    id: "default",
    name: "Rosa Amor",
    primary: "330 81% 60%",
    secondary: "333 71% 70%",
    gradientPrimary: "linear-gradient(135deg, #ff4d6d 0%, #9d4edd 100%)",
    gradientSecondary: "linear-gradient(135deg, #ff6b6b 0%, #a855f7 50%, #6366f1 100%)",
    gradientBackground: "linear-gradient(135deg, #ff4d6d 0%, #9d4edd 100%)",
    preview: "from-pink-500 to-purple-500",
  },
  {
    id: "purple",
    name: "Roxo Noite",
    primary: "258 90% 66%",
    secondary: "258 90% 76%",
    gradientPrimary: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
    gradientSecondary: "linear-gradient(135deg, #a78bfa 0%, #7c3aed 50%, #4f46e5 100%)",
    gradientBackground: "linear-gradient(135deg, #7c3aed 0%, #4c1d95 100%)",
    preview: "from-purple-500 to-purple-700",
  },
  {
    id: "green",
    name: "Verde Esperança",
    primary: "160 84% 39%",
    secondary: "152 76% 60%",
    gradientPrimary: "linear-gradient(135deg, #10b981 0%, #047857 100%)",
    gradientSecondary: "linear-gradient(135deg, #34d399 0%, #059669 50%, #065f46 100%)",
    gradientBackground: "linear-gradient(135deg, #059669 0%, #064e3b 100%)",
    preview: "from-green-500 to-green-700",
  },
  {
    id: "blue",
    name: "Azul Céu",
    primary: "217 91% 60%",
    secondary: "212 96% 70%",
    gradientPrimary: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
    gradientSecondary: "linear-gradient(135deg, #60a5fa 0%, #2563eb 50%, #1e40af 100%)",
    gradientBackground: "linear-gradient(135deg, #2563eb 0%, #1e3a8a 100%)",
    preview: "from-blue-500 to-blue-700",
  },
  {
    id: "orange",
    name: "Laranja Pôr-do-Sol",
    primary: "25 95% 53%",
    secondary: "21 94% 66%",
    gradientPrimary: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
    gradientSecondary: "linear-gradient(135deg, #fb923c 0%, #f97316 50%, #c2410c 100%)",
    gradientBackground: "linear-gradient(135deg, #ea580c 0%, #9a3412 100%)",
    preview: "from-orange-500 to-orange-700",
  },
  {
    id: "teal",
    name: "Verde-azulado",
    primary: "172 66% 40%",
    secondary: "166 76% 64%",
    gradientPrimary: "linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)",
    gradientSecondary: "linear-gradient(135deg, #5eead4 0%, #14b8a6 50%, #115e59 100%)",
    gradientBackground: "linear-gradient(135deg, #0d9488 0%, #134e4a 100%)",
    preview: "from-teal-500 to-teal-700",
  },
  {
    id: "red",
    name: "Vermelho Paixão",
    primary: "0 84% 60%",
    secondary: "0 91% 71%",
    gradientPrimary: "linear-gradient(135deg, #ef4444 0%, #be123c 100%)",
    gradientSecondary: "linear-gradient(135deg, #f87171 0%, #dc2626 50%, #881337 100%)",
    gradientBackground: "linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)",
    preview: "from-red-500 to-rose-700",
  },
  {
    id: "gold",
    name: "Dourado",
    primary: "32 95% 44%",
    secondary: "43 96% 56%",
    gradientPrimary: "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
    gradientSecondary: "linear-gradient(135deg, #fbbf24 0%, #d97706 50%, #92400e 100%)",
    gradientBackground: "linear-gradient(135deg, #b45309 0%, #78350f 100%)",
    preview: "from-amber-500 to-yellow-700",
  },
  {
    id: "black",
    name: "Preto Elegante",
    primary: "221 39% 11%",
    secondary: "215 14% 34%",
    gradientPrimary: "linear-gradient(135deg, #374151 0%, #111827 100%)",
    gradientSecondary: "linear-gradient(135deg, #4b5563 0%, #1f2937 50%, #030712 100%)",
    gradientBackground: "linear-gradient(135deg, #1f2937 0%, #030712 100%)",
    preview: "from-gray-700 to-gray-900",
  },
  {
    id: "lilac",
    name: "Lilás Sonho",
    primary: "271 91% 65%",
    secondary: "270 95% 75%",
    gradientPrimary: "linear-gradient(135deg, #c084fc 0%, #9333ea 100%)",
    gradientSecondary: "linear-gradient(135deg, #d8b4fe 0%, #a855f7 50%, #6b21a8 100%)",
    gradientBackground: "linear-gradient(135deg, #9333ea 0%, #581c87 100%)",
    preview: "from-purple-400 to-fuchsia-600",
  },
  {
    id: "coral",
    name: "Coral Romance",
    primary: "350 89% 72%",
    secondary: "354 92% 80%",
    gradientPrimary: "linear-gradient(135deg, #fb7185 0%, #e11d48 100%)",
    gradientSecondary: "linear-gradient(135deg, #fda4af 0%, #fb7185 50%, #9f1239 100%)",
    gradientBackground: "linear-gradient(135deg, #e11d48 0%, #881337 100%)",
    preview: "from-rose-400 to-rose-600",
  },
  {
    id: "midnight",
    name: "Azul Meia-Noite",
    primary: "221 83% 53%",
    secondary: "234 89% 74%",
    gradientPrimary: "linear-gradient(135deg, #1e3a8a 0%, #7c3aed 100%)",
    gradientSecondary: "linear-gradient(135deg, #818cf8 0%, #4338ca 50%, #1e1b4b 100%)",
    gradientBackground: "linear-gradient(135deg, #1e1b4b 0%, #020617 100%)",
    preview: "from-indigo-800 to-indigo-950",
  },
];

export function getTheme(id: string | undefined | null): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export interface FontDef {
  id: FontId;
  name: string;
  /** Fonte do corpo do app. */
  body: string;
  /** Fonte de títulos. Na manuscrita, o corpo continua legível. */
  display: string;
  /** Família usada na prévia do seletor. */
  preview: string;
  note?: string;
}

export const FONTS: FontDef[] = [
  {
    id: "inter",
    name: "Inter (moderna)",
    body: '"Inter", system-ui, sans-serif',
    display: '"Inter", system-ui, sans-serif',
    preview: '"Inter", system-ui, sans-serif',
  },
  {
    id: "poppins",
    name: "Poppins (padrão)",
    body: '"Poppins", system-ui, sans-serif',
    display: '"Poppins", system-ui, sans-serif',
    preview: '"Poppins", system-ui, sans-serif',
  },
  {
    id: "montserrat",
    name: "Montserrat (elegante)",
    body: '"Montserrat", system-ui, sans-serif',
    display: '"Montserrat", system-ui, sans-serif',
    preview: '"Montserrat", system-ui, sans-serif',
  },
  {
    id: "playfair",
    name: "Playfair (romântica)",
    body: '"Playfair Display", Georgia, serif',
    display: '"Playfair Display", Georgia, serif',
    preview: '"Playfair Display", Georgia, serif',
  },
  {
    id: "caveat",
    name: "Manuscrita (títulos)",
    body: '"Poppins", system-ui, sans-serif',
    display: '"Caveat", cursive',
    preview: '"Caveat", cursive',
    note: "Aplica a letra manuscrita aos títulos; o texto continua legível.",
  },
];

export function getFont(id: string | undefined | null): FontDef {
  return FONTS.find((f) => f.id === id) ?? FONTS[1];
}

export interface FontSizeDef {
  id: FontSizeId;
  name: string;
  px: number;
}

export const FONT_SIZES: FontSizeDef[] = [
  { id: "small", name: "Pequeno", px: 14 },
  { id: "medium", name: "Médio", px: 16 },
  { id: "large", name: "Grande", px: 18 },
];

export function getFontSize(id: string | undefined | null): FontSizeDef {
  return FONT_SIZES.find((s) => s.id === id) ?? FONT_SIZES[1];
}

export interface BackgroundDef {
  id: BackgroundId;
  name: string;
  /** Gradiente usado no modo escuro. */
  dark: string;
  /** Gradiente usado no modo claro. */
  light: string;
  /** Prévia na grade (gradiente escuro). */
  preview: string;
}

export const BACKGROUNDS: BackgroundDef[] = [
  {
    id: "default",
    name: "Padrão do tema",
    dark: "",
    light: "",
    preview: "from-pink-500 to-purple-600",
  },
  {
    id: "romantic",
    name: "Romântico",
    dark: "linear-gradient(135deg, #9d174d 0%, #7c3aed 100%)",
    light: "linear-gradient(135deg, #fce7f3 0%, #ede9fe 100%)",
    preview: "from-pink-700 to-violet-700",
  },
  {
    id: "night",
    name: "Noite",
    dark: "linear-gradient(135deg, #0f172a 0%, #312e81 100%)",
    light: "linear-gradient(135deg, #e0e7ff 0%, #f5f3ff 100%)",
    preview: "from-slate-900 to-indigo-800",
  },
  {
    id: "sunset",
    name: "Pôr-do-Sol",
    dark: "linear-gradient(135deg, #7c2d12 0%, #be185d 100%)",
    light: "linear-gradient(135deg, #ffedd5 0%, #fce7f3 100%)",
    preview: "from-orange-800 to-pink-700",
  },
  {
    id: "sea",
    name: "Mar",
    dark: "linear-gradient(135deg, #134e4a 0%, #1d4ed8 100%)",
    light: "linear-gradient(135deg, #ccfbf1 0%, #dbeafe 100%)",
    preview: "from-teal-800 to-blue-700",
  },
  {
    id: "forest",
    name: "Floresta",
    dark: "linear-gradient(135deg, #14532d 0%, #166534 100%)",
    light: "linear-gradient(135deg, #dcfce7 0%, #ecfdf5 100%)",
    preview: "from-green-800 to-emerald-700",
  },
  {
    id: "soft",
    name: "Suave",
    dark: "linear-gradient(135deg, #334155 0%, #475569 100%)",
    light: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
    preview: "from-slate-500 to-slate-400",
  },
  {
    id: "photo",
    name: "Minha foto",
    dark: "",
    light: "",
    preview: "from-gray-400 to-gray-600",
  },
];

export function getBackground(id: string | undefined | null): BackgroundDef {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0];
}

export interface AppearancePrefs {
  theme: ThemeId;
  mode: ModeId;
  font: FontId;
  fontSize: FontSizeId;
  background: BackgroundId;
  /** Nome de exibição do casal, ex.: "Alex & Maria". Vazio = "Nome & Parceiro(a)". */
  coupleName: string;
}

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: "default",
  mode: "dark",
  font: "poppins",
  fontSize: "medium",
  background: "default",
  coupleName: "",
};

/** Chave do aparelho: o último tema usado neste aparelho/navegador.
 * Sem usuário logado (tela de login), a aparência vem daqui — assim o
 * login mostra o tema que o usuário já escolheu, em vez do padrão. */
export const DEVICE_APPEARANCE_KEY = "lovebank:appearance:device";
export const DEVICE_BG_PHOTO_KEY = "lovebank:appearance:device:bg-photo";

export function appearanceKey(userId: string | undefined | null): string {
  return userId ? `lovebank:appearance:${userId}` : DEVICE_APPEARANCE_KEY;
}

/** Valida e normaliza a aparência que veio do servidor. Null se inválida. */
export function parseServerAppearance(data: unknown): AppearancePrefs | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (
    typeof d.theme !== "string" ||
    typeof d.mode !== "string" ||
    typeof d.font !== "string" ||
    typeof d.fontSize !== "string" ||
    typeof d.background !== "string" ||
    typeof d.coupleName !== "string"
  ) {
    return null;
  }
  return {
    theme: getTheme(d.theme).id,
    mode: d.mode === "light" || d.mode === "dark" ? d.mode : DEFAULT_APPEARANCE.mode,
    font: getFont(d.font).id,
    fontSize: getFontSize(d.fontSize).id,
    background: getBackground(d.background).id,
    coupleName: d.coupleName.slice(0, 60),
  };
}

/** True quando a aparência é exatamente o padrão (útil na migração: se o
 * servidor ainda está no padrão mas o aparelho já tem escolhas, o aparelho
 * manda as dele para o servidor em vez de apagá-las). */
export function isDefaultAppearance(prefs: AppearancePrefs): boolean {
  return (
    prefs.theme === DEFAULT_APPEARANCE.theme &&
    prefs.mode === DEFAULT_APPEARANCE.mode &&
    prefs.font === DEFAULT_APPEARANCE.font &&
    prefs.fontSize === DEFAULT_APPEARANCE.fontSize &&
    prefs.background === DEFAULT_APPEARANCE.background &&
    prefs.coupleName.trim() === ""
  );
}

export function backgroundPhotoKey(userId: string | undefined | null): string {
  return userId ? `lovebank:appearance:${userId}:bg-photo` : DEVICE_BG_PHOTO_KEY;
}

export function loadAppearance(userId: string | undefined | null, userTheme?: string | null): AppearancePrefs {
  const fallback: AppearancePrefs = {
    ...DEFAULT_APPEARANCE,
    theme: getTheme(userTheme).id,
  };
  try {
    const raw = localStorage.getItem(appearanceKey(userId));
    if (!raw) {
      // Migração: quem já tinha escolhido um tema no app antigo
      // (chave "casal-finance-theme") não perde a escolha.
      const legacyTheme = localStorage.getItem("casal-finance-theme");
      if (legacyTheme) return { ...fallback, theme: getTheme(legacyTheme).id };
      return fallback;
    }
    const saved = JSON.parse(raw) as Partial<AppearancePrefs>;
    return {
      theme: getTheme(saved.theme).id,
      mode: saved.mode === "light" || saved.mode === "dark" ? saved.mode : DEFAULT_APPEARANCE.mode,
      font: getFont(saved.font).id,
      fontSize: getFontSize(saved.fontSize).id,
      background: getBackground(saved.background).id,
      coupleName: typeof saved.coupleName === "string" ? saved.coupleName.slice(0, 60) : "",
    };
  } catch {
    return fallback;
  }
}

// --- Nome do casal -------------------------------------------------------

export const COUPLE_UPDATED_EVENT = "lovebank:couple-updated";

export function notifyCoupleUpdated(): void {
  try {
    window.dispatchEvent(new Event(COUPLE_UPDATED_EVENT));
  } catch {
    // ambiente sem window: ignora
  }
}

export function getCoupleNames(): { partner1: string; partner2: string } {
  let partner1 = "";
  let partner2 = "";
  try {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const user = JSON.parse(rawUser);
      partner1 = user?.name ?? "";
      partner2 = user?.partnerName ?? "";
    }
    const userId = rawUser ? (JSON.parse(rawUser)?.id as string | undefined) : undefined;
    if (userId) {
      const rawProfile = localStorage.getItem(`lovebank:couple-profile:${userId}`);
      if (rawProfile) {
        const saved = JSON.parse(rawProfile);
        partner1 = saved?.partner1 || partner1;
        partner2 = saved?.partner2 || partner2;
      }
    }
  } catch {
    // mantém os valores já lidos
  }
  return {
    partner1: partner1 || "Você",
    partner2: partner2 || "Parceiro(a)",
  };
}

export function getCoupleDisplayName(): string {
  try {
    const rawUser = localStorage.getItem("user");
    const userId = rawUser ? (JSON.parse(rawUser)?.id as string | undefined) : undefined;
    const raw = localStorage.getItem(appearanceKey(userId));
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AppearancePrefs>;
      if (typeof saved.coupleName === "string" && saved.coupleName.trim()) {
        return saved.coupleName.trim();
      }
    }
  } catch {
    // cai para o padrão abaixo
  }
  const { partner1, partner2 } = getCoupleNames();
  return `${partner1} & ${partner2}`;
}

// Comprime uma foto de fundo para no máximo 1200px, JPEG ~75%,
// e devolve como data URL pronta para usar como background-image.
export function compressBackgroundPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Não foi possível processar a foto."));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Não foi possível processar a foto."));
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ""));
          reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
          reader.readAsDataURL(blob);
        },
        "image/jpeg",
        0.75,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir essa foto. Tente outra imagem."));
    };
    img.src = url;
  });
}
