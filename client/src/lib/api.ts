import { apiRequest, getStoredUser } from "./queryClient";
import type { Transaction, Goal, InsertTransaction, InsertGoal, SharedExpense, InsertSharedExpense, RecurringTransaction, InsertRecurringTransaction, ExpenseApprovalWithRequester, ServerAppearance, AiInsight } from "@shared/schema";

export type { ServerAppearance, AiInsight };

export interface LocalAiAction {
  id: string;
  label: string;
  action: "create_goal" | "generate_insights" | "process_recurring";
  payload?: Record<string, unknown>;
}

export interface LocalAiAnswer {
  intent: string;
  reply: string;
  actions: LocalAiAction[];
}

// ID do usuário logado, lido da sessão (localStorage quando "Lembrar de mim"
// está marcado, sessionStorage quando não está). Antes era um ID fixo de
// teste, o que fazia o servidor responder 403.
export function getCurrentUserId(): string {
  const user = getStoredUser();
  if (!user?.id || typeof user.id !== "string") {
    throw new Error("Usuário não está logado");
  }
  return user.id as string;
}

export function getCurrentUser(): { id: string; name: string; partnerName?: string | null; username?: string; theme?: string | null; mode?: string | null; font?: string | null; fontSize?: string | null; background?: string | null; coupleName?: string | null; approvalThreshold?: string | null } | null {
  return getStoredUser();
}

// Atualiza o usuário salvo na sessão ("user") sem trocar de conta.
// Usado quando o nome / nome do parceiro muda nas configurações ou no perfil.
export function saveLocalUser(patch: { name?: string; partnerName?: string | null; theme?: string; mode?: string | null; font?: string | null; fontSize?: string | null; background?: string | null; coupleName?: string | null; approvalThreshold?: string | null }): void {
  try {
    const store = localStorage.getItem("user") ? localStorage : sessionStorage;
    const raw = store.getItem("user");
    if (!raw) return;
    const stored = JSON.parse(raw);
    store.setItem("user", JSON.stringify({ ...stored, ...patch }));
  } catch {
    // armazenamento indisponível: ignora
  }
}

export const api = {
  // Transactions
  async getTransactions(): Promise<Transaction[]> {
    const response = await apiRequest("GET", `/api/transactions/${getCurrentUserId()}`);
    return response.json();
  },

  async createTransaction(transaction: InsertTransaction): Promise<Transaction | { approvalRequired: true; approval: ExpenseApprovalWithRequester; message: string }> {
    const response = await apiRequest("POST", "/api/transactions", {
      ...transaction,
      userId: getCurrentUserId(),
    });
    return response.json();
  },

  async deleteTransaction(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/transactions/${id}`);
  },

  // Goals
  async getGoals(): Promise<Goal[]> {
    const response = await apiRequest("GET", `/api/goals/${getCurrentUserId()}`);
    return response.json();
  },

  async createGoal(goal: InsertGoal): Promise<Goal> {
    const response = await apiRequest("POST", "/api/goals", {
      ...goal,
      userId: getCurrentUserId(),
    });
    return response.json();
  },

  async updateGoal(id: string, updates: Partial<Goal>): Promise<Goal> {
    const response = await apiRequest("PUT", `/api/goals/${id}`, updates);
    return response.json();
  },

  // Shared expenses
  async getSharedExpenses(): Promise<SharedExpense[]> {
    const response = await apiRequest("GET", `/api/shared-expenses/${getCurrentUserId()}`);
    return response.json();
  },

  async createSharedExpense(expense: InsertSharedExpense): Promise<SharedExpense> {
    const response = await apiRequest("POST", "/api/shared-expenses", {
      ...expense,
      userId: getCurrentUserId(),
    });
    return response.json();
  },

  async deleteSharedExpense(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/shared-expenses/${id}`);
  },

  // Financial Summary
  async getFinancialSummary(): Promise<{
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    healthScore: number;
    healthStatus: string;
  }> {
    const response = await apiRequest("GET", `/api/financial-summary/${getCurrentUserId()}`);
    return response.json();
  },

  // User settings
  async updateUserSettings(settings: { theme?: string; mode?: string; font?: string; fontSize?: string; balanceVisible?: string; name?: string; partnerName?: string | null; approvalThreshold?: string | null }): Promise<void> {
    await apiRequest("PUT", `/api/users/${getCurrentUserId()}/settings`, settings);
  },

  // Aparência sincronizada com o servidor (GET/PUT /api/appearance).
  // Fundo e nome do casal, quando há casal, ficam no casal (compartilhados).
  async getAppearance(): Promise<ServerAppearance> {
    const response = await apiRequest("GET", "/api/appearance");
    return response.json();
  },
  async updateAppearance(patch: Partial<ServerAppearance>): Promise<ServerAppearance> {
    const response = await apiRequest("PUT", "/api/appearance", patch);
    return response.json();
  },

  // E-mail do perfil (usado pela recuperação de senha)
  async getProfileEmail(): Promise<string | null> {
    const response = await apiRequest("GET", `/api/users/${getCurrentUserId()}/profile`);
    const data = await response.json();
    return data?.email ?? null;
  },
  async updateProfileEmail(email: string): Promise<void> {
    await apiRequest("PUT", `/api/users/${getCurrentUserId()}/profile`, { email });
  },

  // Foto de perfil (data URL; null = sem foto). O servidor guarda na
  // coluna profile_photo de users (migração 0002).
  async getProfilePhoto(): Promise<string | null> {
    const response = await apiRequest("GET", `/api/users/${getCurrentUserId()}/photo`);
    const data = await response.json();
    return data?.profilePhoto ?? null;
  },
  async updateProfilePhoto(profilePhoto: string | null): Promise<string | null> {
    const response = await apiRequest("PUT", `/api/users/${getCurrentUserId()}/photo`, { profilePhoto });
    const data = await response.json();
    return data?.profilePhoto ?? null;
  },

  // Senha
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest("POST", "/api/auth/change-password", { currentPassword, newPassword });
  },
  async passwordResetConfigured(): Promise<boolean> {
    const response = await apiRequest("GET", "/api/auth/password-reset-configured");
    const data = await response.json();
    return Boolean(data?.emailConfigured);
  },
  async forgotPassword(username: string): Promise<void> {
    await apiRequest("POST", "/api/auth/forgot-password", { username });
  },
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiRequest("POST", "/api/auth/reset-password", { token, newPassword });
  },

  // Transações recorrentes
  async getRecurring(): Promise<RecurringTransaction[]> {
    const response = await apiRequest("GET", "/api/recurring-transactions");
    return response.json();
  },
  async createRecurring(item: InsertRecurringTransaction): Promise<RecurringTransaction> {
    const response = await apiRequest("POST", "/api/recurring-transactions", item);
    return response.json();
  },
  async updateRecurring(id: string, updates: Partial<RecurringTransaction>): Promise<RecurringTransaction> {
    const response = await apiRequest("PUT", `/api/recurring-transactions/${id}`, updates);
    return response.json();
  },
  async deleteRecurring(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/recurring-transactions/${id}`);
  },
  async processRecurring(): Promise<number> {
    const response = await apiRequest("POST", "/api/recurring-transactions/process");
    const data = await response.json();
    return data?.created ?? 0;
  },

  // Aprovações de gastos do parceiro
  async getExpenseApprovals(): Promise<ExpenseApprovalWithRequester[]> {
    const response = await apiRequest("GET", "/api/expense-approvals");
    return response.json();
  },
  async approveExpense(id: string): Promise<void> {
    await apiRequest("POST", `/api/expense-approvals/${id}/approve`);
  },
  async rejectExpense(id: string): Promise<void> {
    await apiRequest("POST", `/api/expense-approvals/${id}/reject`);
  },

  // IA LOCAL (sem chave, sem LLM externo): pergunta e ações no servidor.
  async askLocalAi(question: string): Promise<LocalAiAnswer> {
    const response = await apiRequest("POST", "/api/ai/local/ask", { question });
    return response.json();
  },
  async actLocalAi(action: LocalAiAction["action"], payload?: Record<string, unknown>): Promise<unknown> {
    const response = await apiRequest("POST", "/api/ai/local/act", { action, payload: payload ?? {} });
    return response.json();
  },

  // Insights da IA local (guardados no banco, só os seus).
  async getAiInsights(): Promise<AiInsight[]> {
    const response = await apiRequest("GET", "/api/ai/insights");
    return response.json();
  },
  async generateAiInsights(): Promise<AiInsight[]> {
    const response = await apiRequest("POST", "/api/ai/insights/generate");
    return response.json();
  },
  async markAiInsightRead(id: string): Promise<void> {
    await apiRequest("POST", `/api/ai/insights/${id}/read`);
  },
};
