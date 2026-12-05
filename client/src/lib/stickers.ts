// Pack de stickers do chat do casal — embutido no app, sem URLs externas.
// Cada sticker é um emoji (sempre atual, funciona em qualquer aparelho) com
// uma animação CSS. O que é enviado é só o código (o emoji); os dois lados
// renderizam o mesmo sticker a partir deste pack.
export type Sticker = {
  code: string;
  label: string;
  // animação CSS aplicada ao emoji grande
  animation: "pulse" | "bounce" | "wiggle" | "spin" | "none";
};

export const STICKERS: Sticker[] = [
  { code: "❤️", label: "Coração", animation: "pulse" },
  { code: "😘", label: "Beijo", animation: "bounce" },
  { code: "🥰", label: "Apaixonado", animation: "pulse" },
  { code: "😍", label: "Olhos de coração", animation: "bounce" },
  { code: "💋", label: "Beijo", animation: "wiggle" },
  { code: "🌹", label: "Rosa", animation: "wiggle" },
  { code: "🧸", label: "Ursinho", animation: "bounce" },
  { code: "🎉", label: "Festa", animation: "spin" },
  { code: "😂", label: "Rindo muito", animation: "wiggle" },
  { code: "🔥", label: "Fogo", animation: "pulse" },
  { code: "👍", label: "Aprovado", animation: "bounce" },
  { code: "✨", label: "Brilho", animation: "spin" },
];

export const STICKER_CODES = STICKERS.map((s) => s.code);

export function getSticker(code: string): Sticker | undefined {
  return STICKERS.find((s) => s.code === code);
}

// Emojis atuais comuns para o teclado de emoji do chat (inseridos no texto)
export const QUICK_EMOJIS = ["❤️", "😘", "🥰", "😍", "😂", "🔥", "🎉", "🌹", "👍", "✨", "💋", "🧸"];

// Figurinha importada pelo casal (arquivo trazido pelo usuário, salvo no banco)
export type CustomSticker = {
  id: string;
  coupleId: string;
  createdBy: string;
  name: string | null;
  imageData: string;
  mime: string;
  createdAt: string | null;
};
