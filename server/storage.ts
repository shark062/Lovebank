import { 
  users, transactions, goals, sharedExpenses,
  type User, type InsertUser,
  type Transaction, type InsertTransaction,
  type Goal, type InsertGoal,
  type SharedExpense, type InsertSharedExpense
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, sql } from "drizzle-orm";

// Storage interface definition
export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  updateUserSettings(id: string, settings: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  
  // Transaction methods
  getTransactionsByUserId(userId: string): Promise<Transaction[]>;
  createTransaction(insertTransaction: InsertTransaction): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;
  
  // Goal methods
  getGoalsByUserId(userId: string): Promise<Goal[]>;
  createGoal(insertGoal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, updates: Partial<Goal>): Promise<Goal>;
  
  // Shared Expense methods
  getSharedExpensesByUserId(userId: string): Promise<SharedExpense[]>;
  createSharedExpense(insertSharedExpense: InsertSharedExpense): Promise<SharedExpense>;
  deleteSharedExpense(id: string): Promise<void>;
  
  // Financial summary
  getFinancialSummary(userId: string): Promise<{
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    healthScore: number;
    healthStatus: string;
  }>;
}

// Database storage implementation
export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserSettings(id: string, settings: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(settings)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    // Deletar dados relacionados primeiro (devido às foreign keys)
    await db.delete(sharedExpenses).where(eq(sharedExpenses.userId, id));
    await db.delete(transactions).where(eq(transactions.userId, id));
    await db.delete(goals).where(eq(goals.userId, id));
    
    // Deletar o usuário por último
    await db.delete(users).where(eq(users.id, id));
  }

  async getTransactionsByUserId(userId: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values(insertTransaction)
      .returning();
    return transaction;
  }

  async deleteTransaction(id: string): Promise<void> {
    await db.delete(transactions).where(eq(transactions.id, id));
  }

  async getGoalsByUserId(userId: string): Promise<Goal[]> {
    return await db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId))
      .orderBy(desc(goals.createdAt));
  }

  async createGoal(insertGoal: InsertGoal): Promise<Goal> {
    const [goal] = await db
      .insert(goals)
      .values(insertGoal)
      .returning();
    return goal;
  }

  async updateGoal(id: string, updates: Partial<Goal>): Promise<Goal> {
    const [goal] = await db
      .update(goals)
      .set(updates)
      .where(eq(goals.id, id))
      .returning();
    return goal;
  }

  async getSharedExpensesByUserId(userId: string): Promise<SharedExpense[]> {
    return await db
      .select()
      .from(sharedExpenses)
      .where(eq(sharedExpenses.userId, userId))
      .orderBy(desc(sharedExpenses.createdAt));
  }

  async createSharedExpense(insertSharedExpense: InsertSharedExpense): Promise<SharedExpense> {
    const [expense] = await db
      .insert(sharedExpenses)
      .values(insertSharedExpense)
      .returning();
    return expense;
  }

  async deleteSharedExpense(id: string): Promise<void> {
    await db.delete(sharedExpenses).where(eq(sharedExpenses.id, id));
  }

  async getFinancialSummary(userId: string): Promise<{
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    healthScore: number;
    healthStatus: string;
  }> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Get all transactions from the last 30 days
    const recentTransactions = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.createdAt, thirtyDaysAgo)
        )
      );

    // Calculate totals
    let totalIncome = 0;
    let totalExpenses = 0;
    
    recentTransactions.forEach(transaction => {
      const amount = parseFloat(transaction.amount);
      if (transaction.type === 'income') {
        totalIncome += amount;
      } else if (transaction.type === 'expense') {
        totalExpenses += amount;
      }
    });

    const totalBalance = totalIncome - totalExpenses;
    
    // Calcula a saúde financeira considerando casos especiais
    let healthScore = 0;
    if (totalIncome === 0 && totalExpenses === 0) {
      // Sem movimentação financeira
      healthScore = 50; // Neutro
    } else if (totalIncome === 0 && totalExpenses > 0) {
      // Apenas gastos, sem renda
      healthScore = 0; // Crítico
    } else if (totalIncome > 0) {
      // Cálculo normal: percentual da renda que sobra
      const savingsPercentage = ((totalIncome - totalExpenses) / totalIncome) * 100;
      healthScore = Math.min(Math.max(Math.round(savingsPercentage), 0), 100);
    } else {
      // Renda negativa (caso improvável)
      healthScore = 0;
    }
    
    let healthStatus = "Crítica";
    if (healthScore >= 80) healthStatus = "Excelente";
    else if (healthScore >= 60) healthStatus = "Muito Boa";
    else if (healthScore >= 40) healthStatus = "Boa";
    else if (healthScore >= 20) healthStatus = "Regular";
    else if (healthScore >= 1) healthStatus = "Precisa Atenção";
    else healthStatus = "Crítica";

    return {
      totalBalance,
      monthlyIncome: totalIncome,
      monthlyExpenses: totalExpenses,
      healthScore,
      healthStatus
    };
  }
}

export const storage = new DatabaseStorage();