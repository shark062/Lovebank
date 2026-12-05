// Compatibilidade: o tema agora vive no AppearanceProvider
// (client/src/hooks/use-appearance.tsx), que também cuida de modo
// dark/light, fonte, tamanho, fundo e nome do casal.
// Este arquivo só reexporta, para não quebrar os imports existentes.
export {
  AppearanceProvider,
  AppearanceProvider as ThemeProvider,
  useAppearance,
  useCoupleDisplayName,
  useTheme,
  getCoupleDisplayName,
} from "./use-appearance";
export type { AppearancePrefs, BackgroundId, FontId, FontSizeId, ModeId, ThemeId } from "./use-appearance";
export { BACKGROUNDS, FONTS, FONT_SIZES, THEMES } from "./use-appearance";
