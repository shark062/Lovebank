// IA LOCAL do Lovebank — motor embutido, sem LLM externo, sem chave
// de API e sem enviar nada para fora do servidor.
//
// Como funciona: o front envia a pergunta para POST /api/ai/local/ask.
// O servidor carrega os dados REAIS do usuário (resumo, transações,
// metas, recorrências, aprovações, insights e chat do casal) e responde
// com um motor de intenções em português (palavras-chave + regras sobre
// os números). Nada é inventado: sem dados, a resposta diz isso.
//
// Limitação honesta: ela entende perguntas diretas sobre os dados do
// app (saúde financeira, gastos, metas, contas, aprovações, chat). Não
// é um LLM geral como o ChatGPT — para conversa aberta, use o modo
// "Com minha chave" do assistente.

import type {
  AiInsight,
  ExpenseApprovalWithRequester,
  Goal,
  RecurringTransaction,
  Transaction,
} from "@shared/schema";

export type LocalAiIntent =
  | "health"
  | "top_spending"
  | "savings"
  | "goals"
  | "bills"
  | "approvals"
  | "summary"
  | "chat"
  | "insights"
  | "suggest_goal"
  | "help"
  | "unknown";

export interface LocalAiAction {
  id: string;
  label: string;
  /** Ação executável de verdade via POST /api/ai/local/act. */
  action: "create_goal" | "generate_insights" | "process_recurring";
  payload?: Record<string, unknown>;
}

export interface LocalAiContext {
  userName: string;
  coupleName: string | null;
  hasCouple: boolean;
  summary: {
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    healthScore: number;
    healthStatus: string;
  };
  transactions: Transaction[];
  goals: Goal[];
  recurring: RecurringTransaction[];
  approvals: ExpenseApprovalWithRequester[];
  insights: AiInsight[];
  unreadMessages: { senderName: string; content: string; messageType: string; createdAt: Date | null }[];
}

export interface LocalAiAnswer {
  intent: LocalAiIntent;
  reply: string;
  actions: LocalAiAction[];
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function brl(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function dateBR(d: Date | string | null | undefined): string {
  if (!d) return "sem data";
  return new Date(d).toLocaleDateString("pt-BR");
}

const CATEGORY_LABELS: Record<string, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  moradia: "Moradia",
  entretenimento: "Entretenimento",
  saude: "Saúde",
  trabalho: "Trabalho",
  outros: "Outros",
};

const TYPE_LABELS: Record<string, string> = {
  income: "Receita",
  expense: "Despesa",
  transfer: "Transferência",
};

function hasData(ctx: LocalAiContext): boolean {
  return ctx.transactions.length > 0 || ctx.goals.length > 0;
}

function noDataReply(ctx: LocalAiContext): string {
  return (
    "Ainda não há dados para analisar: nenhuma transação nem meta registrada. " +
    "Adicione a primeira transação (no botão Adicionar, no topo) ou crie uma meta, " +
    "que eu passo a responder com os seus números de verdade. " +
    (ctx.hasCouple ? "" : "E se ainda não vincularam o casal, o chat do casal está em Chat do Casal, com o código de convite.")
  );
}

function topCategory(ctx: LocalAiContext): { category: string; amount: number; share: number } | null {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const byCategory = new Map<string, number>();
  for (const t of ctx.transactions) {
    if (t.type !== "expense" || !t.createdAt || new Date(t.createdAt) < thirtyDaysAgo) continue;
    byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + parseFloat(t.amount));
  }
  const top = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1])[0];
  if (!top || ctx.summary.monthlyExpenses <= 0) return null;
  return { category: top[0], amount: top[1], share: Math.round((top[1] / ctx.summary.monthlyExpenses) * 100) };
}

export function detectLocalAiIntent(question: string): LocalAiIntent {
  const q = normalize(question);
  if (/(criar|nova) meta|guardar para|juntar para|quero (uma )?meta/.test(q)) return "suggest_goal";
  if (/insight|dica|sugest|alerta|aviso/.test(q)) return "insights";
  if (/aprovacao|aprova|pendente|aguardando/.test(q)) return "approvals";
  if (/conta|vence|vencimento|vencer|boleto|pagar|recorrente/.test(q)) return "bills";
  if (/meta|objetivo|sonho|progresso da meta|falta.*meta/.test(q)) return "goals";
  if (/onde.*(gasto|gastando|gastamos)|maior gasto|em que.*gasto|categoria.*gasto/.test(q)) return "top_spending";
  if (/econom|economizar|sobra|poupar|guardar dinheiro|posso gastar/.test(q)) return "savings";
  if (/saude|situacao|como (estamos|esta|estou)|como vai/.test(q)) return "health";
  if (/resumo|visao geral|geral|quanto (tenho|temos|sobrou)|balanco|saldo/.test(q)) return "summary";
  if (/chat|mensagem|parceiro|conversa|falar com/.test(q)) return "chat";
  if (/ajuda|como (usar|funciona)|o que (voce|vc) (faz|sabe|pode)/.test(q)) return "help";
  return "unknown";
}

export function answerLocalAi(question: string, ctx: LocalAiContext): LocalAiAnswer {
  const intent = detectLocalAiIntent(question);
  const s = ctx.summary;
  const generateInsightsAction: LocalAiAction = {
    id: "generate-insights",
    label: "Gerar insights agora",
    action: "generate_insights",
  };

  switch (intent) {
    case "health": {
      if (!hasData(ctx)) return { intent, reply: noDataReply(ctx), actions: [] };
      return {
        intent,
        reply:
          `Saúde financeira do casal: ${s.healthScore}% (${s.healthStatus}). ` +
          `Nos últimos 30 dias, receitas de ${brl(s.monthlyIncome)} e despesas de ${brl(s.monthlyExpenses)}, ` +
          `saldo de ${brl(s.totalBalance)}. ` +
          (s.healthScore >= 80
            ? "Vocês estão indo muito bem — vale direcionar parte da sobra para uma meta."
            : s.healthScore >= 40
              ? "Está no caminho, mas dá para melhorar: olhe a maior categoria de gasto e veja o que pode esperar."
              : "Atenção: as despesas estão pesando muito na renda. Comece cortando um gasto recorrente pequeno."),
        actions: [generateInsightsAction],
      };
    }

    case "top_spending": {
      if (!hasData(ctx)) return { intent, reply: noDataReply(ctx), actions: [] };
      const top = topCategory(ctx);
      if (!top) {
        return {
          intent,
          reply: "Não há despesas nos últimos 30 dias para analisar. Adicione uma despesa que eu mostro onde vocês gastam mais.",
          actions: [],
        };
      }
      return {
        intent,
        reply:
          `O maior gasto dos últimos 30 dias foi ${CATEGORY_LABELS[top.category] ?? top.category}: ${brl(top.amount)}, ` +
          `${top.share}% de todas as despesas (${brl(s.monthlyExpenses)} no total).`,
        actions: [generateInsightsAction],
      };
    }

    case "savings": {
      if (!hasData(ctx)) return { intent, reply: noDataReply(ctx), actions: [] };
      if (s.monthlyIncome <= 0) {
        return {
          intent,
          reply: "Não há receitas registradas nos últimos 30 dias, então não dá para calcular quanto sobra. Registre uma receita primeiro.",
          actions: [],
        };
      }
      const monthlyTarget = s.monthlyExpenses > 0 ? Math.max(0, s.monthlyIncome - s.monthlyExpenses) : s.monthlyIncome;
      const goalAction: LocalAiAction = {
        id: "suggest-emergency-fund",
        label: `Criar meta "Reserva de emergência" de ${brl(Math.max(100, Math.round(s.monthlyExpenses)))}`,
        action: "create_goal",
        payload: {
          name: "Reserva de emergência",
          targetAmount: String(Math.max(100, Math.round(s.monthlyExpenses))),
        },
      };
      return {
        intent,
        reply:
          `Vocês podem economizar até ${brl(monthlyTarget)} por mês com a renda atual ` +
          `(${brl(s.monthlyIncome)} de receitas menos ${brl(s.monthlyExpenses)} de despesas). ` +
          `Uma boa meta é guardar o equivalente a um mês de despesas como reserva de emergência.`,
        actions: [goalAction, generateInsightsAction],
      };
    }

    case "goals": {
      if (ctx.goals.length === 0) {
        return {
          intent,
          reply: "Vocês ainda não criaram nenhuma meta. Quer que eu crie uma sugestão? Pergunte, por exemplo: “criar meta de viagem de 5000”.",
          actions: [],
        };
      }
      const lines = ctx.goals.map((g) => {
        const current = parseFloat(g.currentAmount ?? "0");
        const target = parseFloat(g.targetAmount);
        const progress = target > 0 ? Math.round((current / target) * 100) : 0;
        const deadline = g.deadline ? ` — prazo ${dateBR(g.deadline)}` : "";
        return `• ${g.name}: ${brl(current)} de ${brl(target)} (${progress}%)${g.isCompleted ? " — concluída! 🎉" : deadline}`;
      });
      const completed = ctx.goals.filter((g) => g.isCompleted).length;
      return {
        intent,
        reply: `Metas do casal (${completed} de ${ctx.goals.length} concluída(s)):\n${lines.join("\n")}`,
        actions: [generateInsightsAction],
      };
    }

    case "bills": {
      const now = new Date();
      const in7 = new Date(now);
      in7.setDate(in7.getDate() + 7);
      const dueSoon = ctx.recurring.filter(
        (r) => r.active && new Date(r.nextDue) >= now && new Date(r.nextDue) <= in7,
      );
      const overdue = ctx.recurring.filter((r) => r.active && new Date(r.nextDue) < now);
      const processAction: LocalAiAction = {
        id: "process-recurring",
        label: "Processar contas vencidas agora",
        action: "process_recurring",
      };
      if (ctx.recurring.length === 0) {
        return {
          intent,
          reply: "Não há contas recorrentes cadastradas. Cadastre uma em Contas Recorrentes (aluguel, assinatura, salário) que eu aviso quando vencer.",
          actions: [],
        };
      }
      const parts: string[] = [];
      if (overdue.length > 0) {
        parts.push(
          `Vencidas: ${overdue.map((r) => `${r.description} (${brl(parseFloat(r.amount))}, vencia ${dateBR(r.nextDue)})`).join("; ")}.`,
        );
      }
      if (dueSoon.length > 0) {
        parts.push(
          `Vencem nos próximos 7 dias: ${dueSoon.map((r) => `${r.description} (${brl(parseFloat(r.amount))}, ${dateBR(r.nextDue)})`).join("; ")}.`,
        );
      }
      if (parts.length === 0) {
        return {
          intent,
          reply: `Nenhuma conta recorrente vence nos próximos 7 dias. Vocês têm ${ctx.recurring.filter((r) => r.active).length} conta(s) ativa(s) cadastrada(s).`,
          actions: [],
        };
      }
      return { intent, reply: parts.join("\n"), actions: overdue.length > 0 ? [processAction] : [] };
    }

    case "approvals": {
      const pending = ctx.approvals.filter((a) => a.status === "pending");
      if (pending.length === 0) {
        return {
          intent,
          reply: "Nenhum gasto aguardando aprovação no momento. Gastos acima do limite definido em Configurações > Regras de Gastos aparecem aqui para o parceiro aprovar.",
          actions: [],
        };
      }
      const total = pending.reduce((sum, a) => sum + parseFloat(a.amount), 0);
      return {
        intent,
        reply:
          `${pending.length} gasto(s) aguardando aprovação, totalizando ${brl(total)}:\n` +
          pending
            .map((a) => `• ${a.description} — ${brl(parseFloat(a.amount))} (por ${a.requesterName})`)
            .join("\n") +
          "\nO parceiro aprova ou rejeita na seção de aprovações, no topo do Dashboard.",
        actions: [],
      };
    }

    case "summary": {
      if (!hasData(ctx)) return { intent, reply: noDataReply(ctx), actions: [] };
      const recent = ctx.transactions.slice(0, 5);
      return {
        intent,
        reply:
          `Resumo dos últimos 30 dias: receitas ${brl(s.monthlyIncome)}, despesas ${brl(s.monthlyExpenses)}, ` +
          `saldo ${brl(s.totalBalance)} e saúde financeira ${s.healthScore}% (${s.healthStatus}). ` +
          `Metas: ${ctx.goals.length} criada(s). ` +
          (recent.length > 0
            ? `Últimas transações: ${recent.map((t) => `${TYPE_LABELS[t.type] ?? t.type} de ${brl(parseFloat(t.amount))} — ${t.description}`).join("; ")}.`
            : "Nenhuma transação recente."),
        actions: [generateInsightsAction],
      };
    }

    case "chat": {
      if (!ctx.hasCouple) {
        return {
          intent,
          reply: "Vocês ainda não vincularam o casal. No Chat do Casal, um cria o casal e recebe um código de 6 letras; o parceiro entra com esse código na conta dele. Aí o chat entre os dois funciona de verdade.",
          actions: [],
        };
      }
      if (ctx.unreadMessages.length === 0) {
        return {
          intent,
          reply: "Nenhuma mensagem nova do parceiro no chat do casal. Quando ele mandar algo, aparece aqui e no Chat do Casal.",
          actions: [],
        };
      }
      return {
        intent,
        reply:
          `${ctx.unreadMessages.length} mensagem(ns) nova(s) do parceiro no chat:\n` +
          ctx.unreadMessages
            .slice(0, 5)
            .map((m) => `• ${m.senderName}: ${m.messageType === "text" ? m.content.slice(0, 120) : `[${m.messageType}]`}`)
            .join("\n") +
          "\nAbra o Chat do Casal para responder.",
        actions: [],
      };
    }

    case "insights": {
      if (ctx.insights.length === 0) {
        return {
          intent,
          reply: "Ainda não há insights gerados. Toque em “Gerar insights” que eu analiso os dados do casal e salvo os insights no banco.",
          actions: [generateInsightsAction],
        };
      }
      const unread = ctx.insights.filter((i) => !i.isRead);
      const list = (unread.length > 0 ? unread : ctx.insights).slice(0, 5);
      return {
        intent,
        reply:
          `Insights da IA local (${unread.length} não lido(s)):\n` +
          list.map((i) => `• ${i.title}: ${i.message}`).join("\n"),
        actions: [generateInsightsAction],
      };
    }

    case "suggest_goal": {
      const q = normalize(question);
      const amountMatch = q.match(/(\d+(?:[.,]\d+)?)/);
      const target = amountMatch ? Math.round(parseFloat(amountMatch[1].replace(",", "."))) : null;
      const nameMatch = q.match(/(?:para|de|chamada?)\s+([a-z0-9 ]+)/);
      let name = nameMatch ? nameMatch[1].trim() : "Nova meta do casal";
      // Tira o valor do fim do nome ("viagem de 5000" -> "viagem") e
      // preposições soltas que sobrarem ("viagem de" -> "viagem").
      name = name.replace(/\s*\d[\d.,]*\s*$/, "").trim();
      name = name.replace(/\s+(de|do|da|dos|das|para|em|com)$/i, "").trim();
      if (!name) name = "Nova meta do casal";
      const displayName = name.charAt(0).toUpperCase() + name.slice(1);
      const targetAmount = target && target > 0 ? target : Math.max(100, Math.round(s.monthlyExpenses || 1000));
      return {
        intent,
        reply:
          `Posso criar a meta "${displayName}" de ${brl(targetAmount)} para vocês. ` +
          (target ? "" : "Você não informou um valor, então sugeri um mês de despesas como alvo — dá para mudar depois em Metas. ") +
          "Toque no botão abaixo para criar de verdade.",
        actions: [
          {
            id: "create-suggested-goal",
            label: `Criar meta "${displayName}" de ${brl(targetAmount)}`,
            action: "create_goal",
            payload: { name: displayName, targetAmount: String(targetAmount) },
          },
        ],
      };
    }

    case "help": {
      return {
        intent,
        reply:
          "Sou a IA local do Lovebank: rodo dentro do app, sem chave e sem enviar seus dados para fora. " +
          "Posso responder com os seus números reais sobre: saúde financeira, onde vocês gastam mais, quanto dá para economizar, " +
          "progresso das metas, contas a vencer, aprovações pendentes, resumo do mês, mensagens novas do parceiro e insights. " +
          "Também consigo criar uma meta sugerida e gerar insights. Para conversa aberta e conselhos longos, use o modo “Com minha chave”.",
        actions: [generateInsightsAction],
      };
    }

    default: {
      if (!hasData(ctx)) return { intent: "unknown", reply: noDataReply(ctx), actions: [] };
      return {
        intent: "unknown",
        reply:
          `Não entendi exatamente — pergunte sobre os dados do casal, por exemplo: “como está nossa saúde financeira?”, “onde gastamos mais?”, “o que vence essa semana?” ou “tem aprovação pendente?”. ` +
          `Resumo rápido: saldo de ${brl(s.totalBalance)} nos últimos 30 dias, saúde ${s.healthScore}% (${s.healthStatus}).`,
        actions: [generateInsightsAction],
      };
    }
  }
}
