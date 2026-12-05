// Assistente de IA do Lovebank — usa a PRÓPRIA chave do usuário.
// A chave fica SÓ no navegador (localStorage por usuário) e NUNCA é
// enviada ao servidor Lovebank: as chamadas vão direto do navegador
// para o provedor escolhido, com a chave no header da requisição.
//
// Provedores: OpenAI, Anthropic (Claude), Google Gemini, Groq e
// "Outro (OpenAI-compatível)" com URL base editável.

export type AiProviderId = "openai" | "anthropic" | "gemini" | "groq" | "custom";

export interface AiProviderDef {
  id: AiProviderId;
  name: string;
  /** URL base da API (editável no caso de "custom"). */
  baseUrl: string;
  defaultModel: string;
  /** Página oficial onde o usuário cria a chave. */
  keysUrl: string;
  keysLabel: string;
}

export const AI_PROVIDERS: AiProviderDef[] = [
  {
    id: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    keysUrl: "https://platform.openai.com/api-keys",
    keysLabel: "Criar chave na OpenAI",
  },
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-3-5-haiku-20241022",
    keysUrl: "https://console.anthropic.com/settings/keys",
    keysLabel: "Criar chave na Anthropic",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-1.5-flash",
    keysUrl: "https://aistudio.google.com/apikey",
    keysLabel: "Criar chave no Google AI Studio",
  },
  {
    id: "groq",
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.1-8b-instant",
    keysUrl: "https://console.groq.com/keys",
    keysLabel: "Criar chave na Groq",
  },
  {
    id: "custom",
    name: "Outro (OpenAI-compatível)",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    keysUrl: "",
    keysLabel: "",
  },
];

export function getProvider(id: string | undefined | null): AiProviderDef {
  return AI_PROVIDERS.find((p) => p.id === id) ?? AI_PROVIDERS[0];
}

export interface AiConfig {
  provider: AiProviderId;
  model: string;
  /** Só usado pelo provedor "custom" (e mostrado como referência nos demais). */
  baseUrl: string;
  apiKey: string;
}

export const DEFAULT_AI_CONFIG: AiConfig = {
  provider: "openai",
  model: "gpt-4o-mini",
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
};

export function aiConfigKey(userId: string | undefined | null): string {
  return userId ? `lovebank:ai-key:${userId}` : "lovebank:ai-key:anon";
}

export function aiChatHistoryKey(userId: string | undefined | null): string {
  return userId ? `lovebank:ai-chat:${userId}` : "lovebank:ai-chat:anon";
}

export function loadAiConfig(userId: string | undefined | null): AiConfig {
  try {
    const raw = localStorage.getItem(aiConfigKey(userId));
    if (!raw) return { ...DEFAULT_AI_CONFIG };
    const saved = JSON.parse(raw) as Partial<AiConfig>;
    const provider = getProvider(saved.provider);
    return {
      provider: provider.id,
      model: typeof saved.model === "string" && saved.model.trim() ? saved.model.trim() : provider.defaultModel,
      baseUrl: typeof saved.baseUrl === "string" && saved.baseUrl.trim() ? saved.baseUrl.trim() : provider.baseUrl,
      apiKey: typeof saved.apiKey === "string" ? saved.apiKey : "",
    };
  } catch {
    return { ...DEFAULT_AI_CONFIG };
  }
}

export function saveAiConfig(userId: string | undefined | null, config: AiConfig): void {
  // A chave é salva APENAS neste navegador. Nunca vai para o servidor.
  localStorage.setItem(aiConfigKey(userId), JSON.stringify(config));
}

export function clearAiConfig(userId: string | undefined | null): void {
  try {
    localStorage.removeItem(aiConfigKey(userId));
  } catch {
    // ignora
  }
}

export function hasAiKey(config: AiConfig | null | undefined): boolean {
  return Boolean(config?.apiKey && config.apiKey.trim().length > 0);
}

export interface AiMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

function providerErrorMessage(status: number, bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText) as {
      error?: { message?: string } | string;
      message?: string;
    };
    const msg =
      (typeof parsed.error === "string" ? parsed.error : parsed.error?.message) ??
      parsed.message;
    if (msg) return `Erro ${status}: ${msg}`;
  } catch {
    // corpo não é JSON: cai para o texto cru abaixo
  }
  return bodyText
    ? `Erro ${status}: ${bodyText.slice(0, 300)}`
    : `Erro ${status} do provedor. Verifique a chave e o modelo.`;
}

async function callOpenAiCompatible(config: AiConfig, messages: AiMessage[], maxTokens: number): Promise<string> {
  const baseUrl = (config.provider === "custom" ? config.baseUrl : getProvider(config.provider).baseUrl).replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: 0.7,
      max_tokens: maxTokens,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(providerErrorMessage(res.status, text));
  const data = JSON.parse(text) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("O provedor respondeu sem texto. Verifique o modelo configurado.");
  return content;
}

async function callAnthropic(config: AiConfig, messages: AiMessage[], maxTokens: number): Promise<string> {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const rest = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
      // Necessário para chamadas diretas do navegador à Anthropic.
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: maxTokens,
      ...(system ? { system } : {}),
      messages: rest,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(providerErrorMessage(res.status, text));
  const data = JSON.parse(text) as { content?: Array<{ type?: string; text?: string }> };
  const content = (data.content ?? [])
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
  if (!content) throw new Error("O provedor respondeu sem texto. Verifique o modelo configurado.");
  return content;
}

async function callGemini(config: AiConfig, messages: AiMessage[], maxTokens: number): Promise<string> {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens },
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(providerErrorMessage(res.status, text));
  const data = JSON.parse(text) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("");
  if (!content) throw new Error("O provedor respondeu sem texto. Verifique o modelo configurado.");
  return content;
}

/**
 * Chama o provedor DIRETAMENTE do navegador, com a chave do usuário.
 * Nunca passa pelo servidor Lovebank. Lança Error com a mensagem real
 * do provedor quando algo falha (chave inválida, modelo errado, sem
 * créditos, bloqueio de CORS, etc.).
 */
export async function callAi(
  config: AiConfig,
  messages: AiMessage[],
  maxTokens = 1024,
): Promise<string> {
  if (!hasAiKey(config)) {
    throw new Error("Nenhuma chave de API configurada. Vá em Configurações > Inteligência Artificial e cole a sua chave.");
  }
  if (!config.model.trim()) {
    throw new Error("Informe o modelo a usar (ex.: gpt-4o-mini).");
  }
  switch (config.provider) {
    case "anthropic":
      return callAnthropic(config, messages, maxTokens);
    case "gemini":
      return callGemini(config, messages, maxTokens);
    case "openai":
    case "groq":
    case "custom":
    default:
      return callOpenAiCompatible(config, messages, maxTokens);
  }
}

/** Uma chamada real mínima ao provedor ("Responda apenas: ok"). */
export async function testAiConnection(config: AiConfig): Promise<string> {
  const reply = await callAi(
    config,
    [{ role: "user", content: "Responda apenas com a palavra: ok" }],
    10,
  );
  return reply.trim();
}
