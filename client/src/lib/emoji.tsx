import { useMemo, useState } from "react";
import twemoji from "twemoji";

// Renderização moderna e igual em todos os aparelhos: em vez do emoji
// nativo do sistema (que muda de cara por aparelho/Android/iOS e em
// aparelhos antigos fica "cru"), cada emoji vira o SVG colorido do
// Twemoji (estilo Twitter/X), servido de /twemoji/*.svg — arquivos
// baixados para dentro do app (scripts/download-twemoji.mjs), então
// funcionam até offline. Os emojis continuam salvos no banco como
// texto/unicode; só a exibição muda.
//
// Limite honesto: o Twemoji 14 cobre até o Unicode 14. Emoji de
// Unicode 15/16 (ex.: rosto tremendo 🫨) não tem SVG no pack — nesse
// caso o componente tenta o CDN e, por último, mostra o emoji nativo.

const CDN_BASE = "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg";

/** Nome do arquivo SVG do Twemoji para um emoji.
 *  Usa a lógica do próprio Twemoji (via parse): o "fe0f" é descartado
 *  na maioria dos casos (❤️ → 2764), mas mantido dentro de sequências
 *  ZWJ com coração (👩‍❤️‍👨 → 1f469-200d-2764-fe0f-200d-1f468). */
export function emojiCodepoint(emoji: string): string | null {
  try {
    const html = twemoji.parse(emoji);
    const match = html.match(/\/([0-9a-f-]+)\.(?:png|svg)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function emojiImageUrl(emoji: string): string | null {
  const cp = emojiCodepoint(emoji);
  return cp ? `/twemoji/${cp}.svg` : null;
}

type EmojiProps = {
  emoji: string;
  /** Tamanho em px ou em (ex.: "1em" para acompanhar o texto). */
  size?: number | string;
  className?: string;
  label?: string;
};

/** Um único emoji renderizado como SVG Twemoji moderno. */
export function Emoji({ emoji, size = 20, className, label }: EmojiProps) {
  const cp = emojiCodepoint(emoji);
  // 0 = SVG local do app, 1 = CDN do Twemoji, 2 = emoji nativo (último recurso).
  const [stage, setStage] = useState(0);
  if (!cp || stage === 2) {
    return (
      <span className={className} role="img" aria-label={label ?? emoji}>
        {emoji}
      </span>
    );
  }
  const src = stage === 0 ? `/twemoji/${cp}.svg` : `${CDN_BASE}/${cp}.svg`;
  return (
    <img
      src={src}
      alt={label ?? emoji}
      draggable={false}
      className={`twemoji-img ${className ?? ""}`}
      style={{ width: size, height: size }}
      onError={() => setStage((s) => s + 1)}
    />
  );
}

type Segment = { type: "text" | "emoji"; value: string };

// Divide o texto em pedaços de texto e emojis (por grafema, então
// sequências com ZWJ, como 👩‍❤️‍👨, e com seletor de variação, como ❤️,
// viram um único emoji). Fallback sem Intl.Segmenter: por code point.
// (O regex é montado via construtor e o Segmenter é consumido com
// Array.from + índice, porque o tsconfig do projeto não define target
// e o tsc reclama de flag `u` literal e de for..of sobre iteráveis.)
const EMOJI_RE = new RegExp("\\p{Extended_Pictographic}", "u");
function segmentText(text: string): Segment[] {
  const isEmoji = (grapheme: string) => EMOJI_RE.test(grapheme);
  const segments: Segment[] = [];
  const push = (type: Segment["type"], value: string) => {
    // Só mescla texto: cada emoji é um segmento próprio, senão uma
    // sequência como "❤️🥰😍" vira um único <Emoji> e só o primeiro
    // aparece (o Twemoji resolve só o primeiro codepoint do valor).
    const last = segments[segments.length - 1];
    if (type === "text" && last && last.type === "text") last.value += value;
    else segments.push({ type, value });
  };
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("pt-BR", { granularity: "grapheme" });
    const parts = Array.from(segmenter.segment(text));
    for (let i = 0; i < parts.length; i++) {
      const segment = parts[i].segment;
      push(isEmoji(segment) ? "emoji" : "text", segment);
    }
  } else {
    for (const ch of Array.from(text)) {
      push(isEmoji(ch) ? "emoji" : "text", ch);
    }
  }
  return segments;
}

type EmojiTextProps = {
  text: string;
  /** Tamanho dos emojis dentro do texto (padrão: 1em, acompanha a fonte). */
  size?: number | string;
  className?: string;
};

/** Texto com todos os emojis trocados pelos SVGs modernos do Twemoji. */
export function EmojiText({ text, size = "1em", className }: EmojiTextProps) {
  const segments = useMemo(() => segmentText(text), [text]);
  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.type === "emoji" ? (
          <Emoji key={i} emoji={seg.value} size={size} />
        ) : (
          <span key={i}>{seg.value}</span>
        ),
      )}
    </span>
  );
}
