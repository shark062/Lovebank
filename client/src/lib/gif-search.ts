// Busca opcional de GIFs/stickers via API pública (Tenor).
// PREPARADO, NÃO OBRIGATÓRIO: o app funciona 100% sem chave — o pack
// embutido (client/src/lib/stickers.ts) e a importação de figurinhas
// próprias já cobrem o uso. Nenhuma chamada é feita sem chave configurada.
//
// Para ativar, defina no build/deploy: VITE_TENOR_API_KEY=<sua chave do Tenor>
// (ou VITE_GIPHY_API_KEY, se preferir Giphy — o código abaixo usa Tenor).
// Sem a chave, searchGifs() retorna [] imediatamente.

export type GifResult = {
  id: string;
  title: string;
  // URL direta do GIF (só usada se vier da API pública com chave)
  url: string;
  previewUrl: string;
};

function getTenorKey(): string | null {
  try {
    const key = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_TENOR_API_KEY;
    return key && key.trim() ? key.trim() : null;
  } catch {
    return null;
  }
}

export function isGifSearchEnabled(): boolean {
  return getTenorKey() !== null;
}

export async function searchGifs(query: string, limit = 8): Promise<GifResult[]> {
  const key = getTenorKey();
  if (!key) return []; // Sem chave: sem chamada, sem erro.
  const q = query.trim();
  if (!q) return [];
  try {
    const url =
      `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(q)}` +
      `&key=${encodeURIComponent(key)}&limit=${limit}&media_filter=gif,tinygif`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    return results
      .map((r: any) => ({
        id: String(r?.id ?? ""),
        title: String(r?.content_description ?? r?.title ?? ""),
        url: String(r?.media_formats?.gif?.url ?? ""),
        previewUrl: String(r?.media_formats?.tinygif?.url ?? r?.media_formats?.gif?.url ?? ""),
      }))
      .filter((g: GifResult) => g.url);
  } catch {
    return [];
  }
}
