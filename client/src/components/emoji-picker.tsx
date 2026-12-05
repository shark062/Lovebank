import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Emoji } from "@/lib/emoji";
import { EMOJI_CATEGORIES, searchEmojis } from "@/lib/emoji-data";

type EmojiPickerProps = {
  /** Chamado com o emoji escolhido (unicode, como antes). */
  onSelect: (emoji: string) => void;
};

/** Picker moderno de emojis do chat: busca em pt-BR + categorias,
 *  todos renderizados com o SVG Twemoji (iguais em qualquer aparelho).
 *  Leve: lista própria, sem baixar pacote de dados de emoji. */
export default function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState(EMOJI_CATEGORIES[0].id);

  const results = useMemo(() => searchEmojis(query), [query]);
  const searching = query.trim().length > 0;
  const activeEmojis =
    EMOJI_CATEGORIES.find((c) => c.id === activeCategory)?.emojis ?? [];

  return (
    <div>
      <div className="relative mb-2">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar emoji... ex.: amor, festa, riso"
          className="pl-9"
          data-testid="input-emoji-search"
        />
      </div>

      {searching ? (
        <div>
          <p className="text-xs font-medium mb-2">
            {results.length > 0
              ? `${results.length} resultado(s) para "${query.trim()}"`
              : `Nenhum emoji para "${query.trim()}"`}
          </p>
          <div className="flex flex-wrap gap-1 max-h-44 overflow-y-auto">
            {results.map((emoji) => (
              <button
                key={emoji.char}
                type="button"
                onClick={() => onSelect(emoji.char)}
                className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                title={emoji.name}
                aria-label={`Inserir emoji ${emoji.name}`}
              >
                <Emoji emoji={emoji.char} size={26} label={emoji.name} />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex gap-1 overflow-x-auto pb-2 mb-1">
            {EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  activeCategory === cat.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
                aria-label={`Categoria ${cat.label}`}
              >
                <Emoji emoji={cat.icon} size={14} label={cat.label} />
                {cat.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1 max-h-44 overflow-y-auto">
            {activeEmojis.map((emoji) => (
              <button
                key={emoji.char}
                type="button"
                onClick={() => onSelect(emoji.char)}
                className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                title={emoji.name}
                aria-label={`Inserir emoji ${emoji.name}`}
              >
                <Emoji emoji={emoji.char} size={26} label={emoji.name} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
