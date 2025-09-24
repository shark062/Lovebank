import { apiRequest } from "./queryClient";
import type { Transaction, Goal, InsertTransaction, InsertGoal } from "@shared/schema";

// ID do usuário de teste - em produção viria da autenticação
const MOCK_USER_ID = "28189618-4d20-44d1-8065-40f1664e6cc0";

export const api = {
  // Transactions
  async getTransactions(): Promise<Transaction[]> {
    const response = await apiRequest("GET", `/api/transactions/${MOCK_USER_ID}`);
    return response.json();
  },

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const response = await apiRequest("POST", "/api/transactions", {
      ...transaction,
      userId: MOCK_USER_ID,
    });
    return response.json();
  },

  async deleteTransaction(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/transactions/${id}`);
  },

  // Goals
  async getGoals(): Promise<Goal[]> {
    const response = await apiRequest("GET", `/api/goals/${MOCK_USER_ID}`);
    return response.json();
  },

  async createGoal(goal: InsertGoal): Promise<Goal> {
    const response = await apiRequest("POST", "/api/goals", {
      ...goal,
      userId: MOCK_USER_ID,
    });
    return response.json();
  },

  async updateGoal(id: string, updates: Partial<Goal>): Promise<Goal> {
    const response = await apiRequest("PUT", `/api/goals/${id}`, updates);
    return response.json();
  },

  // Financial Summary
  async getFinancialSummary(): Promise<{
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    healthScore: number;
    healthStatus: string;
  }> {
    const response = await apiRequest("GET", `/api/financial-summary/${MOCK_USER_ID}`);
    return response.json();
  },

  // User settings
  async updateUserSettings(settings: { theme?: string; balanceVisible?: string }): Promise<void> {
    await apiRequest("PUT", `/api/users/${MOCK_USER_ID}/settings`, settings);
  },
};
