// Catálogo de emojis do picker do chat, com nomes e palavras-chave em pt-BR
// para a busca. Os emojis continuam salvos no banco como texto/unicode —
// aqui só está a lista que o picker mostra (renderizada com Twemoji).
export type EmojiEntry = {
  char: string;
  name: string;
  keywords: string;
};

export type EmojiCategory = {
  id: string;
  label: string;
  icon: string;
  emojis: EmojiEntry[];
};

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "amor",
    label: "Amor",
    icon: "❤️",
    emojis: [
      { char: "❤️", name: "coração vermelho", keywords: "coração amor paixão romântico namoro" },
      { char: "🧡", name: "coração laranja", keywords: "coração amor" },
      { char: "💛", name: "coração amarelo", keywords: "coração amor amizade" },
      { char: "💚", name: "coração verde", keywords: "coração amor" },
      { char: "💙", name: "coração azul", keywords: "coração amor" },
      { char: "💜", name: "coração roxo", keywords: "coração amor" },
      { char: "🖤", name: "coração preto", keywords: "coração amor" },
      { char: "🤍", name: "coração branco", keywords: "coração amor puro" },
      { char: "💔", name: "coração partido", keywords: "coração triste fim decepção" },
      { char: "💕", name: "dois corações", keywords: "coração amor casal romântico" },
      { char: "💞", name: "corações girando", keywords: "coração amor casal" },
      { char: "💓", name: "coração batendo", keywords: "coração amor apaixonado" },
      { char: "💗", name: "coração crescendo", keywords: "coração amor" },
      { char: "💖", name: "coração brilhante", keywords: "coração amor brilho" },
      { char: "💘", name: "coração com flecha", keywords: "coração amor cupido paixão" },
      { char: "💝", name: "coração com laço", keywords: "coração amor presente" },
      { char: "😘", name: "rosto com beijo", keywords: "beijo amor carinho" },
      { char: "😍", name: "olhos de coração", keywords: "apaixonado amor lindo" },
      { char: "🥰", name: "rosto apaixonado", keywords: "apaixonado amor carinho" },
      { char: "😻", name: "gato apaixonado", keywords: "gato amor fofo" },
      { char: "💋", name: "marca de beijo", keywords: "beijo batom amor" },
      { char: "🌹", name: "rosa", keywords: "flor amor romântico rosa" },
      { char: "💐", name: "buquê", keywords: "flor presente romântico" },
      { char: "🌷", name: "tulipa", keywords: "flor primavera" },
      { char: "💍", name: "anel", keywords: "aliança noivado casamento amor" },
      { char: "👩‍❤️‍👨", name: "casal com coração", keywords: "casal amor namoro" },
      { char: "💑", name: "casal com coração", keywords: "casal amor namoro" },
      { char: "👩‍❤️‍💋‍👨", name: "casal se beijando", keywords: "casal beijo amor" },
    ],
  },
  {
    id: "sorrisos",
    label: "Sorrisos",
    icon: "😂",
    emojis: [
      { char: "😂", name: "rindo com lágrimas", keywords: "riso engraçado gargalhada" },
      { char: "🤣", name: "rolando de rir", keywords: "riso engraçado gargalhada" },
      { char: "😊", name: "sorriso tímido", keywords: "sorriso feliz contente" },
      { char: "😄", name: "sorriso com olhos", keywords: "sorriso feliz alegria" },
      { char: "😁", name: "sorriso com dentes", keywords: "sorriso feliz" },
      { char: "😆", name: "rindo de olhos fechados", keywords: "riso feliz" },
      { char: "😉", name: "piscando", keywords: "piscadinha flerte" },
      { char: "😅", name: "sorriso com suor", keywords: "alívio nervoso ufa" },
      { char: "😜", name: "língua para fora", keywords: "brincadeira zoeira" },
      { char: "🤪", name: "rosto maluco", keywords: "louco zoeira brincadeira" },
      { char: "😎", name: "óculos de sol", keywords: "legal descolado" },
      { char: "🥳", name: "festejando", keywords: "festa comemoração parabéns" },
      { char: "😴", name: "dormindo", keywords: "sono cansado zzz" },
      { char: "🤗", name: "abraço", keywords: "abraço carinho aconchego" },
      { char: "🤭", name: "mão na boca", keywords: "vergonha segredo riso" },
      { char: "😋", name: "língua com gostinho", keywords: "delícia gostoso fome" },
      { char: "😇", name: "anjo", keywords: "inocente anjo bom" },
      { char: "😌", name: "aliviado", keywords: "calma paz relaxado" },
      { char: "🥲", name: "sorriso com lágrima", keywords: "emocionado grato triste feliz" },
      { char: "😢", name: "chorando", keywords: "triste lágrima choro" },
      { char: "😭", name: "chorando muito", keywords: "triste choro desespero" },
      { char: "😮", name: "surpreso boca aberta", keywords: "surpresa espanto uau" },
      { char: "😲", name: "espantado", keywords: "surpresa choque uau" },
      { char: "🤯", name: "cabeça explodindo", keywords: "surpresa choque incrível" },
      { char: "🥺", name: "suplicante", keywords: "por favor fofo implorando" },
      { char: "😳", name: "corado", keywords: "vergonha tímido" },
      { char: "😤", name: "bufando", keywords: "bravo irritado orgulho" },
      { char: "😡", name: "bravo", keywords: "raiva irritado" },
      { char: "🤔", name: "pensando", keywords: "pensativo dúvida hmm" },
      { char: "🙃", name: "de cabeça para baixo", keywords: "ironia sarcasmo" },
      { char: "😬", name: "careta", keywords: "sem graça nervoso" },
    ],
  },
  {
    id: "gestos",
    label: "Gestos",
    icon: "👍",
    emojis: [
      { char: "👍", name: "joinha", keywords: "ok aprovado legal sim" },
      { char: "👎", name: "polegar para baixo", keywords: "não reprovado ruim" },
      { char: "👏", name: "palmas", keywords: "aplauso parabéns bravo" },
      { char: "🙏", name: "mãos juntas", keywords: "por favor obrigado oração" },
      { char: "🙌", name: "mãos para cima", keywords: "alegria comemoração" },
      { char: "✌️", name: "sinal de paz", keywords: "paz vitória" },
      { char: "🤞", name: "dedos cruzados", keywords: "sorte torcendo" },
      { char: "🤝", name: "aperto de mãos", keywords: "acordo combinado fechado" },
      { char: "👌", name: "sinal de ok", keywords: "ok perfeito" },
      { char: "👋", name: "aceno", keywords: "oi tchau olá" },
      { char: "💪", name: "músculo", keywords: "força treino forte" },
      { char: "🫶", name: "mãos de coração", keywords: "coração amor carinho" },
      { char: "🤟", name: "eu te amo em libras", keywords: "amor rock" },
      { char: "👊", name: "punho", keywords: "força soco" },
      { char: "✊", name: "punho fechado", keywords: "força luta" },
      { char: "👐", name: "mãos abertas", keywords: "abraço aberto" },
      { char: "🙋", name: "levantando a mão", keywords: "eu aqui pergunta" },
    ],
  },
  {
    id: "festa",
    label: "Festa",
    icon: "🎉",
    emojis: [
      { char: "🎉", name: "confete", keywords: "festa comemoração parabéns" },
      { char: "🎊", name: "confete", keywords: "festa comemoração" },
      { char: "🎁", name: "presente", keywords: "presente surpresa aniversário" },
      { char: "🎈", name: "balão", keywords: "festa aniversário" },
      { char: "🥂", name: "brinde", keywords: "brinde champanhe comemoração" },
      { char: "🍾", name: "champanhe", keywords: "brinde festa comemoração" },
      { char: "🎂", name: "bolo de aniversário", keywords: "aniversário bolo festa" },
      { char: "🎶", name: "notas musicais", keywords: "música som" },
      { char: "🎵", name: "nota musical", keywords: "música som" },
      { char: "🎤", name: "microfone", keywords: "karaokê canto voz" },
      { char: "🎧", name: "fone de ouvido", keywords: "música fone" },
      { char: "💃", name: "dançando", keywords: "dança festa" },
      { char: "🕺", name: "dançando", keywords: "dança festa" },
      { char: "✨", name: "brilhos", keywords: "brilho mágico especial" },
      { char: "🎇", name: "fogos", keywords: "festa fogos" },
      { char: "🎆", name: "fogos de artifício", keywords: "festa fogos ano novo" },
    ],
  },
  {
    id: "comida",
    label: "Comida",
    icon: "🍕",
    emojis: [
      { char: "🍕", name: "pizza", keywords: "pizza comida" },
      { char: "🍔", name: "hambúrguer", keywords: "lanche comida" },
      { char: "🍟", name: "batata frita", keywords: "lanche comida" },
      { char: "🍿", name: "pipoca", keywords: "filme pipoca" },
      { char: "🍩", name: "donut", keywords: "doce rosquinha" },
      { char: "🍰", name: "bolo", keywords: "doce bolo sobremesa" },
      { char: "🍫", name: "chocolate", keywords: "doce chocolate" },
      { char: "🍓", name: "morango", keywords: "fruta morango" },
      { char: "🍇", name: "uva", keywords: "fruta uva" },
      { char: "🍉", name: "melancia", keywords: "fruta melancia" },
      { char: "🍎", name: "maçã", keywords: "fruta maçã" },
      { char: "🥑", name: "abacate", keywords: "fruta abacate" },
      { char: "🍳", name: "ovo frito", keywords: "café da manhã ovo" },
      { char: "☕", name: "café", keywords: "café bebida quente" },
      { char: "🍷", name: "vinho", keywords: "bebida vinho jantar" },
      { char: "🍺", name: "cerveja", keywords: "bebida cerveja bar" },
    ],
  },
  {
    id: "natureza",
    label: "Natureza",
    icon: "🌻",
    emojis: [
      { char: "🌻", name: "girassol", keywords: "flor sol" },
      { char: "🌸", name: "flor de cerejeira", keywords: "flor primavera" },
      { char: "🌺", name: "hibisco", keywords: "flor" },
      { char: "🐶", name: "cachorro", keywords: "animal pet cachorro" },
      { char: "🐱", name: "gato", keywords: "animal pet gato" },
      { char: "🐻", name: "urso", keywords: "animal urso" },
      { char: "🦁", name: "leão", keywords: "animal leão" },
      { char: "🐼", name: "panda", keywords: "animal panda fofo" },
      { char: "🦄", name: "unicórnio", keywords: "mágico unicórnio" },
      { char: "🐝", name: "abelha", keywords: "animal abelha" },
      { char: "🦋", name: "borboleta", keywords: "animal borboleta" },
      { char: "🌈", name: "arco-íris", keywords: "arco-íris cores" },
      { char: "☀️", name: "sol", keywords: "sol dia calor" },
      { char: "🌙", name: "lua", keywords: "lua noite" },
      { char: "⭐", name: "estrela", keywords: "estrela brilho" },
      { char: "🌊", name: "onda", keywords: "mar praia água" },
      { char: "🔥", name: "fogo", keywords: "fogo quente incrível" },
      { char: "🌴", name: "palmeira", keywords: "praia viagem tropical" },
    ],
  },
  {
    id: "atividades",
    label: "Atividades",
    icon: "⚽",
    emojis: [
      { char: "⚽", name: "bola de futebol", keywords: "futebol esporte jogo" },
      { char: "🏀", name: "basquete", keywords: "esporte basquete jogo" },
      { char: "🎮", name: "videogame", keywords: "jogo game" },
      { char: "🏖️", name: "praia", keywords: "praia viagem férias" },
      { char: "✈️", name: "avião", keywords: "viagem avião férias" },
      { char: "🚗", name: "carro", keywords: "carro viagem" },
      { char: "🏠", name: "casa", keywords: "casa lar" },
      { char: "📚", name: "livros", keywords: "livro estudo leitura" },
      { char: "💰", name: "dinheiro", keywords: "dinheiro economia" },
      { char: "💸", name: "dinheiro voando", keywords: "dinheiro gasto" },
      { char: "🏆", name: "troféu", keywords: "vitória conquista prêmio" },
      { char: "🥇", name: "medalha de ouro", keywords: "vitória primeiro lugar" },
      { char: "🎯", name: "alvo", keywords: "meta objetivo foco" },
      { char: "🎲", name: "dado", keywords: "jogo sorte" },
      { char: "🧸", name: "ursinho de pelúcia", keywords: "fofo pelúcia presente" },
      { char: "🎸", name: "guitarra", keywords: "música rock" },
      { char: "🏊", name: "nadando", keywords: "natação esporte piscina" },
      { char: "🚴", name: "ciclista", keywords: "bicicleta esporte" },
    ],
  },
  {
    id: "simbolos",
    label: "Símbolos",
    icon: "💯",
    emojis: [
      { char: "✅", name: "certo", keywords: "ok certo confirmado sim" },
      { char: "❌", name: "errado", keywords: "não errado x" },
      { char: "💯", name: "cem pontos", keywords: "perfeito nota dez" },
      { char: "🔔", name: "sino", keywords: "notificação alerta" },
      { char: "📣", name: "megafone", keywords: "aviso anúncio" },
      { char: "💡", name: "lâmpada", keywords: "ideia dica" },
      { char: "🌟", name: "estrela brilhante", keywords: "estrela brilho especial" },
      { char: "💤", name: "dormindo", keywords: "sono zzz" },
      { char: "💥", name: "explosão", keywords: "impacto uau" },
      { char: "❗", name: "exclamação", keywords: "atenção importante" },
      { char: "❓", name: "interrogação", keywords: "dúvida pergunta" },
      { char: "💎", name: "diamante", keywords: "luxo precioso" },
      { char: "👑", name: "coroa", keywords: "rei rainha" },
    ],
  },
];

// Todos os emojis do picker (sem duplicar os repetidos entre categorias).
export const ALL_PICKER_EMOJIS: EmojiEntry[] = Array.from(
  new Map(EMOJI_CATEGORIES.flatMap((c) => c.emojis).map((e) => [e.char, e])).values(),
);

export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

export function searchEmojis(query: string): EmojiEntry[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return ALL_PICKER_EMOJIS.filter((e) => {
    const haystack = normalizeSearch(`${e.name} ${e.keywords}`);
    return words.every((w) => haystack.includes(w));
  });
}
