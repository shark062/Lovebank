import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { api, getCurrentUser, type LocalAiAction } from "@/lib/api";
import { Emoji, EmojiText } from "@/lib/emoji";
import type { AiInsight } from "@shared/schema";
import {
  aiChatHistoryKey,
  callAi,
  getProvider,
  hasAiKey,
  loadAiConfig,
  type AiMessage,
} from "@/lib/ai";

type ChatMsg = { role: "user" | "assistant"; content: string; actions?: LocalAiAction[] };
type AiMode = "local" | "external";

const EXTERNAL_SUGGESTIONS = [
  "Como está nossa saúde financeira?",
  "Onde estamos gastando mais?",
  "Quanto falta para nossa meta?",
  "Me dê uma dica para economizar este mês",
];

const LOCAL_SUGGESTIONS = [
  "Como está nossa saúde financeira?",
  "Onde estamos gastando mais?",
  "O que vence essa semana?",
  "Tem aprovação pendente?",
  "Como estão nossas metas?",
];

function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

async function buildFinancialContext(): Promise<string> {
  const [summaryRes, txRes, goalsRes] = await Promise.allSettled([
    api.getFinancialSummary(),
    api.getTransactions(),
    api.getGoals(),
  ]);

  const lines: string[] = [];
  if (summaryRes.status === "fulfilled") {
    const s = summaryRes.value;
    lines.push(
      `Resumo do casal (últimos 30 dias): saldo ${formatBRL(s.totalBalance)}, receitas ${formatBRL(s.monthlyIncome)}, despesas ${formatBRL(s.monthlyExpenses)}, saúde financeira ${s.healthScore}% (${s.healthStatus}).`,
    );
  } else {
    lines.push("Resumo financeiro: não foi possível carregar (usuário sem dados ou sem conexão com o servidor).");
  }

  if (txRes.status === "fulfilled") {
    const txs = txRes.value.slice(0, 10);
    if (txs.length === 0) {
      lines.push("Transações recentes: nenhuma registrada.");
    } else {
      lines.push(
        "Transações recentes:\n" +
          txs
            .map(
              (t) =>
                `- ${t.type === "expense" ? "Despesa" : t.type === "income" ? "Receita" : "Transferência"} de ${formatBRL(parseFloat(t.amount))} (${t.category}) — ${t.description}, por ${t.person}`,
            )
            .join("\n"),
      );
    }
  } else {
    lines.push("Transações recentes: não foi possível carregar.");
  }

  if (goalsRes.status === "fulfilled") {
    const goals = goalsRes.value;
    if (goals.length === 0) {
      lines.push("Metas: nenhuma meta criada.");
    } else {
      lines.push(
        "Metas:\n" +
          goals
            .map(
              (g) =>
                `- ${g.name}: ${formatBRL(parseFloat(g.currentAmount ?? "0"))} de ${formatBRL(parseFloat(g.targetAmount))}${g.deadline ? ` (prazo ${new Date(g.deadline).toLocaleDateString("pt-BR")})` : ""}`,
            )
            .join("\n"),
      );
    }
  } else {
    lines.push("Metas: não foi possível carregar.");
  }

  return lines.join("\n");
}

function loadChatHistory(key: string): ChatMsg[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMsg[];
    return Array.isArray(parsed)
      ? parsed.filter((m) => m.role === "user" || m.role === "assistant").map((m) => ({ ...m, actions: m.actions ?? undefined }))
      : [];
  } catch {
    return [];
  }
}

export default function AiAssistant() {
  const { toast } = useToast();
  const currentUser = getCurrentUser();
  const userId = currentUser?.id;

  // Modo do assistente: "local" (IA embutida, sem chave, sem enviar nada
  // para fora) ou "external" (com a sua própria chave de API). O local é
  // o padrão, porque funciona sem nenhuma configuração.
  const [mode, setMode] = useState<AiMode>(() => {
    try {
      const saved = localStorage.getItem(`lovebank:ai-mode:${userId ?? "anon"}`);
      return saved === "external" ? "external" : "local";
    } catch {
      return "local";
    }
  });
  const changeMode = (next: AiMode) => {
    setMode(next);
    try {
      localStorage.setItem(`lovebank:ai-mode:${userId ?? "anon"}`, next);
    } catch {
      // ignora
    }
  };

  // --- Modo externo (com chave) — comportamento anterior, intacto ---
  const [config, setConfig] = useState(() => loadAiConfig(userId));
  useEffect(() => {
    const refresh = () => setConfig(loadAiConfig(userId));
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [userId]);
  const provider = getProvider(config.provider);
  const configured = hasAiKey(config);

  // Históricos separados por modo (a conversa local não se mistura com a
  // conversa da IA externa).
  const externalHistoryKey = aiChatHistoryKey(userId);
  const localHistoryKey = `lovebank:ai-chat-local:${userId ?? "anon"}`;
  const [externalMessages, setExternalMessages] = useState<ChatMsg[]>(() => loadChatHistory(externalHistoryKey));
  const [localMessages, setLocalMessages] = useState<ChatMsg[]>(() => loadChatHistory(localHistoryKey));
  const messages = mode === "local" ? localMessages : externalMessages;
  const setMessages = (next: ChatMsg[]) => {
    if (mode === "local") setLocalMessages(next);
    else setExternalMessages(next);
  };

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [contextNote, setContextNote] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(externalHistoryKey, JSON.stringify(externalMessages.slice(-50)));
    } catch {
      // histórico grande demais: mantém só em memória
    }
  }, [externalMessages, externalHistoryKey]);
  useEffect(() => {
    try {
      localStorage.setItem(localHistoryKey, JSON.stringify(localMessages.slice(-50)));
    } catch {
      // ignora
    }
  }, [localMessages, localHistoryKey]);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, mode]);

  // --- Insights da IA local (guardados no banco) ---
  const [insights, setInsights] = useState<AiInsight[]>([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const loadInsights = async () => {
    try {
      setInsights(await api.getAiInsights());
    } catch {
      // sem conexão/servidor: a lista fica vazia, sem quebrar o chat
    }
  };
  useEffect(() => {
    if (mode === "local") void loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const generateInsights = async () => {
    setInsightsLoading(true);
    try {
      const generated = await api.generateAiInsights();
      setInsights(generated);
      toast({ title: "Insights gerados", description: `${generated.length} insight(s) a partir dos seus dados reais.` });
    } catch {
      toast({ title: "Erro", description: "Não foi possível gerar os insights agora.", variant: "destructive" });
    } finally {
      setInsightsLoading(false);
    }
  };

  const markInsightRead = async (id: string) => {
    try {
      await api.markAiInsightRead(id);
      setInsights((prev) => prev.map((i) => (i.id === id ? { ...i, isRead: true } : i)));
    } catch {
      // ignora
    }
  };

  // Executa uma ação sugerida pela IA local (botão na resposta). Depois
  // de executar, a ação some da mensagem para não executar duas vezes.
  const runLocalAction = async (action: LocalAiAction, msgIndex: number) => {
    setIsLoading(true);
    try {
      const result = (await api.actLocalAi(action.action, action.payload)) as Record<string, unknown>;
      let resultText: string;
      if (action.action === "create_goal") {
        const goal = result.goal as { name?: string; targetAmount?: string } | undefined;
        resultText = goal
          ? `✅ Meta criada: "${goal.name}" de ${formatBRL(parseFloat(goal.targetAmount ?? "0"))}. Você pode acompanhar o progresso em Metas.`
          : "✅ Meta criada com sucesso.";
      } else if (action.action === "generate_insights") {
        const count = typeof result.count === "number" ? result.count : 0;
        await loadInsights();
        resultText = `✅ Gerei ${count} insight(s) a partir dos seus dados. Veja a lista de insights abaixo.`;
      } else {
        const created = typeof result.created === "number" ? result.created : 0;
        resultText =
          created > 0
            ? `✅ Processei as contas vencidas: ${created} transação(ões) criada(s).`
            : "✅ Nenhuma conta vencida para processar no momento.";
      }
      setMessages(
        [...messages.map((m, i) => (i === msgIndex ? { ...m, actions: [] } : m)), { role: "assistant", content: resultText }],
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível executar a ação.";
      setMessages([...messages, { role: "assistant", content: `Não consegui executar essa ação. ${message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const send = async () => {
    const question = input.trim();
    if (!question || isLoading) return;

    // --- IA LOCAL: sem chave, responde com os dados reais do servidor ---
    if (mode === "local") {
      const userMsg: ChatMsg = { role: "user", content: question };
      const nextMessages = [...localMessages, userMsg];
      setLocalMessages(nextMessages);
      setInput("");
      setIsLoading(true);
      try {
        const answer = await api.askLocalAi(question);
        setLocalMessages([
          ...nextMessages,
          { role: "assistant", content: answer.reply, actions: answer.actions.length > 0 ? answer.actions : undefined },
        ]);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Não foi possível responder agora.";
        setLocalMessages([...nextMessages, { role: "assistant", content: `Não consegui responder agora. ${message}` }]);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // --- IA EXTERNA (com chave) — fluxo anterior ---
    if (!configured) {
      toast({
        title: "Configure sua chave de API",
        description: "Vá em Configurações > Inteligência Artificial e cole a sua chave.",
        variant: "destructive",
      });
      return;
    }

    const userMsg: ChatMsg = { role: "user", content: question };
    const nextMessages = [...externalMessages, userMsg];
    setExternalMessages(nextMessages);
    setInput("");
    setIsLoading(true);
    setContextNote(null);

    try {
      const freshConfig = loadAiConfig(userId);
      setConfig(freshConfig);
      if (!hasAiKey(freshConfig)) {
        throw new Error("Nenhuma chave de API configurada. Vá em Configurações > Inteligência Artificial e cole a sua chave.");
      }
      const context = await buildFinancialContext();
      setContextNote("Resposta com base nos seus dados reais do Lovebank.");
      const system: AiMessage = {
        role: "system",
        content:
          "Você é o assistente financeiro do casal no app Lovebank. Responda em português do Brasil, de forma clara e prática, com foco no casal. " +
          "Use APENAS os números do contexto abaixo — nunca invente valores, saldos ou transações. Se não houver dados, diga isso e sugira o primeiro passo. " +
          "Não dê recomendação de investimento específica nem promessa de ganho; prefira organização, metas e economia. Seja breve, com no máximo alguns parágrafos.\n\n" +
          `Dados reais do casal:\n${context}`,
      };
      const history: AiMessage[] = nextMessages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
      const reply = await callAi(freshConfig, [system, ...history], 1024);
      setExternalMessages([...nextMessages, { role: "assistant", content: reply }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível falar com o provedor de IA.";
      setExternalMessages([...nextMessages, { role: "assistant", content: `Não consegui responder agora. ${message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([]);
    try {
      localStorage.removeItem(mode === "local" ? localHistoryKey : externalHistoryKey);
    } catch {
      // ignora
    }
  };

  const suggestions = mode === "local" ? LOCAL_SUGGESTIONS : EXTERNAL_SUGGESTIONS;
  const inputEnabled = mode === "local" || configured;
  const unreadInsights = insights.filter((i) => !i.isRead).length;

  return (
    <Card className="mb-6 glass-card border-white/20 shadow-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center text-white">
          <i className="fas fa-robot text-pink-300 mr-2"></i>
          Assistente IA
        </CardTitle>
        <p className="text-xs text-white/70 mt-1">
          {mode === "local"
            ? "IA local: roda dentro do app, sem chave e sem enviar seus dados para fora. Responde com os seus números reais do Lovebank."
            : `Pergunte sobre as finanças do casal. A IA responde com a sua própria chave de API (${provider.name}${config.model ? ` · ${config.model}` : ""}) e usa os seus dados reais do Lovebank.`}
        </p>

        {/* Troca de modo: IA local (sem chave) ou com a sua chave */}
        <div className="flex gap-2 mt-3" data-testid="ai-mode-toggle">
          <button
            type="button"
            onClick={() => changeMode("local")}
            className={`flex-1 text-xs px-3 py-2 rounded-xl border transition-colors ${
              mode === "local" ? "text-white border-white/40" : "text-white/70 border-white/20 hover:bg-white/10"
            }`}
            style={mode === "local" ? { background: "var(--gradient-primary)" } : undefined}
            data-testid="button-ai-mode-local"
          >
            <EmojiText text="🏠 IA Local (sem chave)" size={12} />
          </button>
          <button
            type="button"
            onClick={() => changeMode("external")}
            className={`flex-1 text-xs px-3 py-2 rounded-xl border transition-colors ${
              mode === "external" ? "text-white border-white/40" : "text-white/70 border-white/20 hover:bg-white/10"
            }`}
            style={mode === "external" ? { background: "var(--gradient-primary)" } : undefined}
            data-testid="button-ai-mode-external"
          >
            <EmojiText text="🔑 Com minha chave" size={12} />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {mode === "external" && !configured ? (
          <div className="rounded-2xl border border-white/20 bg-white/10 p-4 mb-4 text-sm text-white">
            <p className="font-semibold mb-1">
              <EmojiText text="🤖 Assistente desativado — falta a chave de API" />
            </p>
            <p className="text-white/80">
              Para usar o assistente, configure a sua chave em <strong>Configurações &gt; Inteligência Artificial</strong>.
              Você cria a chave no provedor que preferir (OpenAI, Anthropic, Google Gemini ou Groq) e cola aqui.
              A chave fica só neste aparelho e nunca vai para o servidor do Lovebank.
            </p>
            {provider.keysUrl && (
              <a
                href={provider.keysUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block mt-3 text-sm font-medium underline text-white"
              >
                {provider.keysLabel} ↗
              </a>
            )}
          </div>
        ) : (
          contextNote && <p className="text-xs text-white/60 mb-3">{contextNote}</p>
        )}

        <div ref={listRef} className="space-y-3 max-h-96 overflow-y-auto mb-4 pr-1" data-testid="ai-chat-messages">
          {messages.length === 0 ? (
            <div className="text-center text-white/70 text-sm py-6">
              <p className="mb-2 flex justify-center">
                <Emoji emoji="💬" size={36} />
              </p>
              {mode === "local" ? (
                <p>
                  Olá! Sou a IA local do Lovebank. Pergunte sobre receitas, despesas, metas, contas a vencer ou aprovações — respondo com os seus dados reais, sem precisar de chave.
                </p>
              ) : (
                <p>Olá! Pergunte sobre receitas, despesas, metas ou peça uma dica de economia para o casal.</p>
              )}
            </div>
          ) : (
            messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                    m.role === "user" ? "text-white" : "bg-white/15 text-white"
                  }`}
                  style={m.role === "user" ? { background: "var(--gradient-primary)" } : undefined}
                >
                  <EmojiText text={m.content} />
                  {m.role === "assistant" && m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {m.actions.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => void runLocalAction(a, i)}
                          disabled={isLoading}
                          className="text-xs px-3 py-1.5 rounded-full bg-white text-gray-900 font-medium hover:bg-white/90 disabled:opacity-60"
                          data-testid={`button-ai-action-${a.id}`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white/15 text-white rounded-2xl px-3 py-2 text-sm">Digitando…</div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setInput(s)}
              className="text-xs px-3 py-1.5 rounded-full glass-card text-white hover:bg-white/10 border border-white/20"
              disabled={isLoading || !inputEnabled}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
            placeholder={
              mode === "local"
                ? "Pergunte à IA local…"
                : configured
                  ? "Pergunte sobre as finanças do casal…"
                  : "Configure a chave para perguntar…"
            }
            disabled={isLoading || !inputEnabled}
            maxLength={1000}
            data-testid="input-ai-question"
          />
          <Button onClick={send} disabled={isLoading || !inputEnabled || !input.trim()} data-testid="button-ai-send">
            {isLoading ? "…" : "Enviar"}
          </Button>
        </div>

        <div className="flex justify-between items-center mt-3">
          <p className="text-[11px] text-white/60">
            {mode === "local"
              ? "IA local: nada sai deste servidor e nenhuma chave é necessária."
              : "Conversa salva só neste aparelho. Cada provedor cobra conforme o uso da sua chave."}
          </p>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="text-xs text-white/70 hover:text-white underline"
              data-testid="button-ai-clear"
            >
              Limpar conversa
            </button>
          )}
        </div>

        {/* Insights da IA local — guardados no banco, só os seus */}
        {mode === "local" && (
          <div className="mt-5 pt-4 border-t border-white/20">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">
                <EmojiText text={`💡 Insights da IA local${unreadInsights > 0 ? ` (${unreadInsights} novo(s))` : ""}`} />
              </h3>
              <Button size="sm" onClick={generateInsights} disabled={insightsLoading} data-testid="button-ai-generate-insights">
                {insightsLoading ? "Gerando…" : "Gerar insights"}
              </Button>
            </div>
            {insights.length === 0 ? (
              <p className="text-xs text-white/70">
                Nenhum insight gerado ainda. Toque em “Gerar insights” que a IA local analisa os seus dados reais e salva aqui.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {insights.map((ins) => (
                  <div
                    key={ins.id}
                    className={`rounded-2xl border p-3 text-sm ${ins.isRead ? "border-white/10 bg-white/5" : "border-white/20 bg-white/10"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-white">{ins.title}</p>
                      {!ins.isRead && (
                        <button
                          type="button"
                          onClick={() => void markInsightRead(ins.id)}
                          className="text-[11px] text-white/70 hover:text-white underline shrink-0"
                        >
                          Marcar como lido
                        </button>
                      )}
                    </div>
                    <p className="text-white/80 text-xs mt-1 whitespace-pre-wrap">{ins.message}</p>
                    <p className="text-[11px] text-white/50 mt-1">
                      {ins.createdAt ? new Date(ins.createdAt).toLocaleDateString("pt-BR") : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
