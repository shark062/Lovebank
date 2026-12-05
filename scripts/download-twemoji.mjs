// Baixa os SVGs do Twemoji usados pelo app para client/public/twemoji/,
// para os emojis funcionarem offline e iguais em qualquer aparelho.
// Uso: node scripts/download-twemoji.mjs
// Fonte: jsDelivr (espelho do repositório twitter/twemoji, tag 14.0.2).
import { createRequire } from "node:module";
import { mkdir, writeFile, access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const twemoji = require("twemoji");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "client", "public", "twemoji");
const CDN = "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg";

async function collectEmojis() {
  const found = new Set();
  const walk = async (dir) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = await readFile(full, "utf8");
        // Extrai grafemas que contêm emoji (agrupa ZWJ/variação).
        const segmenter = new Intl.Segmenter("pt-BR", { granularity: "grapheme" });
        for (const { segment } of segmenter.segment(text)) {
          if (/\p{Extended_Pictographic}/u.test(segment)) found.add(segment);
        }
      }
    }
  };
  await walk(path.join(ROOT, "client", "src"));
  return found;
}

// Nome do arquivo segundo o próprio Twemoji (o "fe0f" some na maioria
// dos casos, mas é mantido em sequências ZWJ com coração).
function codepoint(emoji) {
  const html = twemoji.parse(emoji);
  const match = html.match(/\/([0-9a-f-]+)\.(?:png|svg)/);
  return match ? match[1] : null;
}

const emojis = await collectEmojis();
await mkdir(OUT_DIR, { recursive: true });
console.log(`Emojis encontrados no código: ${emojis.size}`);

const missing = [];
let downloaded = 0;
let skipped = 0;
const queue = [...emojis];
async function worker() {
  while (queue.length > 0) {
    const emoji = queue.pop();
    const cp = codepoint(emoji);
    if (!cp) {
      missing.push(`${emoji} (sem arquivo no Twemoji)`);
      continue;
    }
    const dest = path.join(OUT_DIR, `${cp}.svg`);
    try {
      await access(dest);
      skipped++;
      continue;
    } catch {
      // ainda não baixado
    }
    const res = await fetch(`${CDN}/${cp}.svg`);
    if (!res.ok) {
      missing.push(`${emoji} (${cp})`);
      continue;
    }
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    downloaded++;
  }
}
await Promise.all(Array.from({ length: 8 }, () => worker()));
console.log(`Baixados: ${downloaded} · já existiam: ${skipped}`);
if (missing.length > 0) {
  console.log("Sem SVG no Twemoji 14 (caem para CDN e depois emoji nativo):");
  for (const m of missing) console.log("  -", m);
}
