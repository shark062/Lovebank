import { 
  users, transactions, goals, userProfiles, sessions, achievements, bankConnections, notifications,
  type User, type InsertUser,
  type Transaction, type InsertTransaction,
  type Goal, type InsertGoal,
  type UserProfile, type InsertUserProfile,
  type Session, type InsertSession,
  type Achievement, type InsertAchievement,
  type BankConnection, type InsertBankConnection,
  type Notification, type InsertNotification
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
  
  // User Profile methods
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  createUserProfile(insertProfile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile>;
  
  // Session methods
  createSession(insertSession: InsertSession): Promise<Session>;
  getSessionByToken(token: string): Promise<Session | undefined>;
  getSessionByRefreshToken(refreshToken: string): Promise<Session | undefined>;
  updateSession(id: string, updates: Partial<Session>): Promise<Session>;
  deactivateSession(id: string): Promise<void>;
  
  // Achievement methods
  getAchievementsByUserId(userId: string): Promise<Achievement[]>;
  createAchievement(insertAchievement: InsertAchievement): Promise<Achievement>;
  
  // Bank Connection methods
  getBankConnectionsByUserId(userId: string): Promise<BankConnection[]>;
  createBankConnection(insertConnection: InsertBankConnection): Promise<BankConnection>;
  updateBankConnection(id: string, updates: Partial<BankConnection>): Promise<BankConnection>;
  
  // Notification methods
  getNotificationsByUserId(userId: string): Promise<Notification[]>;
  createNotification(insertNotification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: string): Promise<void>;
  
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
    await db.delete(notifications).where(eq(notifications.userId, id));
    await db.delete(bankConnections).where(eq(bankConnections.userId, id));
    await db.delete(sessions).where(eq(sessions.userId, id));
    await db.delete(achievements).where(eq(achievements.userId, id));
    await db.delete(transactions).where(eq(transactions.userId, id));
    await db.delete(goals).where(eq(goals.userId, id));
    await db.delete(userProfiles).where(eq(userProfiles.userId, id));
    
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

  // User Profile implementations
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return profile || undefined;
  }

  async createUserProfile(insertProfile: InsertUserProfile): Promise<UserProfile> {
    const [profile] = await db
      .insert(userProfiles)
      .values(insertProfile)
      .returning();
    return profile;
  }

  async updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    const [profile] = await db
      .update(userProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return profile;
  }

  // Session implementations
  async createSession(insertSession: InsertSession): Promise<Session> {
    const [session] = await db
      .insert(sessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getSessionByToken(token: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.token, token), eq(sessions.isActive, true)));
    return session || undefined;
  }

  async getSessionByRefreshToken(refreshToken: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.refreshToken, refreshToken), eq(sessions.isActive, true)));
    return session || undefined;
  }

  async updateSession(id: string, updates: Partial<Session>): Promise<Session> {
    const [session] = await db
      .update(sessions)
      .set(updates)
      .where(eq(sessions.id, id))
      .returning();
    return session;
  }

  async deactivateSession(id: string): Promise<void> {
    await db
      .update(sessions)
      .set({ isActive: false })
      .where(eq(sessions.id, id));
  }

  // Achievement implementations
  async getAchievementsByUserId(userId: string): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.unlockedAt));
  }

  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const [achievement] = await db
      .insert(achievements)
      .values(insertAchievement)
      .returning();
    return achievement;
  }

  // Bank Connection implementations
  async getBankConnectionsByUserId(userId: string): Promise<BankConnection[]> {
    return await db
      .select()
      .from(bankConnections)
      .where(and(eq(bankConnections.userId, userId), eq(bankConnections.isActive, true)))
      .orderBy(desc(bankConnections.createdAt));
  }

  async createBankConnection(insertConnection: InsertBankConnection): Promise<BankConnection> {
    const [connection] = await db
      .insert(bankConnections)
      .values(insertConnection)
      .returning();
    return connection;
  }

  async updateBankConnection(id: string, updates: Partial<BankConnection>): Promise<BankConnection> {
    const [connection] = await db
      .update(bankConnections)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(bankConnections.id, id))
      .returning();
    return connection;
  }

  // Notification implementations
  async getNotificationsByUserId(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(insertNotification)
      .returning();
    return notification;
  }

  async markNotificationAsRead(id: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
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