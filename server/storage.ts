import { 
  users, transactions, goals, userProfiles, sessions, achievements, bankConnections, notifications,
  aiInsights,
  sharedExpenses, couples, coupleMembers, coupleMessages, coupleStickers,
  passwordResets, recurringTransactions, expenseApprovals,
  type User, type InsertUser,
  type Transaction, type InsertTransaction,
  type Goal, type InsertGoal,
  type UserProfile, type InsertUserProfile,
  type Session, type InsertSession,
  type Achievement, type InsertAchievement,
  type BankConnection, type InsertBankConnection,
  type Notification, type InsertNotification,
  type AiInsight, type InsertAiInsight,
  type SharedExpense, type InsertSharedExpense,
  type Couple, type InsertCouple,
  type CoupleMember, type InsertCoupleMember,
  type CoupleMessage, type InsertCoupleMessage,
  type CoupleSticker, type InsertCoupleSticker,
  type CoupleMessageWithSender,
  type ServerAppearance,
  type PasswordReset, type InsertPasswordReset,
  type RecurringTransaction, type InsertRecurringTransaction,
  type ExpenseApproval, type InsertExpenseApproval,
  type ExpenseApprovalWithRequester
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

// Storage interface definition
export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  updateUserSettings(id: string, settings: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;

  // Aparência sincronizada: preferências pessoais no users + fundo e
  // nome do casal no couples (quando há casal vinculado).
  getAppearance(userId: string): Promise<ServerAppearance>;
  updateAppearance(userId: string, prefs: Partial<ServerAppearance>): Promise<ServerAppearance>;
  updateCoupleAppearance(coupleId: string, prefs: { background?: string; coupleName?: string }): Promise<void>;

  // Foto de perfil (coluna profile_photo em users; data URL JPEG ~512px).
  updateUserPhoto(userId: string, profilePhoto: string): Promise<void>;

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

  // IA local: insights gerados a partir dos dados reais do usuário
  // e guardados no Postgres (banco leve, sem modelo externo).
  getAiInsightsByUserId(userId: string): Promise<AiInsight[]>;
  createAiInsight(insertInsight: InsertAiInsight): Promise<AiInsight>;
  markAiInsightAsRead(id: string): Promise<void>;
  // Analisa os dados reais e (re)gera os insights do momento: apaga
  // os não lidos anteriores e insere o conjunto atual. Sem dados,
  // gera um único insight explicando o primeiro passo.
  generateAiInsights(userId: string): Promise<AiInsight[]>;

  // Shared Expense methods
  getSharedExpensesByUserId(userId: string): Promise<SharedExpense[]>;
  getSharedExpenseById(id: string): Promise<SharedExpense | undefined>;
  createSharedExpense(insertExpense: InsertSharedExpense): Promise<SharedExpense>;
  deleteSharedExpense(id: string): Promise<void>;

  // Couple / Chat methods
  createCouple(insertCouple: InsertCouple): Promise<Couple>;
  getCoupleByCode(code: string): Promise<Couple | undefined>;
  getCoupleByUserId(userId: string): Promise<Couple | undefined>;
  getCoupleMembers(coupleId: string): Promise<CoupleMember[]>;
  addCoupleMember(insertMember: InsertCoupleMember): Promise<CoupleMember>;
  isCoupleMember(coupleId: string, userId: string): Promise<boolean>;
  getCoupleMessages(coupleId: string): Promise<CoupleMessageWithSender[]>;
  getCoupleMessageById(id: string): Promise<CoupleMessage | undefined>;
  createCoupleMessage(insertMessage: InsertCoupleMessage): Promise<CoupleMessage>;
  // Marca como entregues as mensagens do parceiro ainda como "sent"
  // (o parceiro buscou as mensagens) e como lidas quando o chat está aberto.
  markCoupleMessagesDelivered(coupleId: string, userId: string): Promise<void>;
  markCoupleMessagesRead(coupleId: string, userId: string): Promise<void>;
  toggleCoupleMessageReaction(messageId: string, userId: string, emoji: string): Promise<CoupleMessage | undefined>;
  getCustomStickersByCoupleId(coupleId: string): Promise<CoupleSticker[]>;
  createCustomSticker(insertSticker: InsertCoupleSticker): Promise<CoupleSticker>;

  // Password reset methods
  updateUserPassword(id: string, hashedPassword: string): Promise<User>;
  deactivateSessionsExcept(userId: string, keepToken: string): Promise<void>;
  deactivateAllSessions(userId: string): Promise<void>;
  createPasswordReset(insertReset: InsertPasswordReset): Promise<PasswordReset>;
  getPasswordResetByTokenHash(tokenHash: string): Promise<PasswordReset | undefined>;
  markPasswordResetUsed(id: string): Promise<void>;

  // Recurring transaction methods
  getRecurringByUserId(userId: string): Promise<RecurringTransaction[]>;
  getRecurringById(id: string): Promise<RecurringTransaction | undefined>;
  createRecurring(insertRecurring: InsertRecurringTransaction): Promise<RecurringTransaction>;
  updateRecurring(id: string, updates: Partial<RecurringTransaction>): Promise<RecurringTransaction>;
  deleteRecurring(id: string): Promise<void>;
  // Cria as transações vencidas (nextDue <= hoje) e avança o nextDue.
  // Retorna quantas transações foram criadas (sem duplicar).
  processRecurringDue(userId: string): Promise<number>;

  // Expense approval methods
  createExpenseApproval(insertApproval: InsertExpenseApproval): Promise<ExpenseApproval>;
  getExpenseApprovalById(id: string): Promise<ExpenseApproval | undefined>;
  getExpenseApprovalsForUser(userId: string): Promise<ExpenseApprovalWithRequester[]>;
  updateExpenseApprovalStatus(id: string, status: "approved" | "rejected"): Promise<ExpenseApproval>;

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

  async getAppearance(userId: string): Promise<ServerAppearance> {
    const user = await this.getUser(userId);
    const couple = await this.getCoupleByUserId(userId);
    // Sem casal: fundo/nome vêm do usuário (fallback). Com casal: o
    // fundo e o nome do casal valem para os dois membros.
    const background =
      couple && couple.background ? couple.background : (user?.background ?? "default");
    const coupleName =
      couple && couple.coupleName?.trim()
        ? couple.coupleName
        : (user?.coupleName ?? "");
    return {
      theme: user?.theme ?? "default",
      mode: user?.mode ?? "dark",
      font: user?.font ?? "poppins",
      fontSize: user?.fontSize ?? "medium",
      background,
      coupleName,
      coupleId: couple?.id ?? null,
      hasCouple: !!couple,
    };
  }

  async updateAppearance(userId: string, prefs: Partial<ServerAppearance>): Promise<ServerAppearance> {
    const couple = await this.getCoupleByUserId(userId);
    const personal: Partial<User> = {};
    if (prefs.theme !== undefined) personal.theme = prefs.theme;
    if (prefs.mode !== undefined) personal.mode = prefs.mode;
    if (prefs.font !== undefined) personal.font = prefs.font;
    if (prefs.fontSize !== undefined) personal.fontSize = prefs.fontSize;
    // Fundo e nome do casal: com casal, vão para a tabela couples
    // (compartilhados); sem casal, ficam no usuário como fallback.
    if (couple) {
      const shared: { background?: string; coupleName?: string } = {};
      if (prefs.background !== undefined) shared.background = prefs.background;
      if (prefs.coupleName !== undefined) shared.coupleName = prefs.coupleName;
      if (Object.keys(shared).length > 0) {
        await this.updateCoupleAppearance(couple.id, shared);
      }
    } else {
      if (prefs.background !== undefined) personal.background = prefs.background;
      if (prefs.coupleName !== undefined) personal.coupleName = prefs.coupleName;
    }
    if (Object.keys(personal).length > 0) {
      await db.update(users).set(personal).where(eq(users.id, userId));
    }
    return this.getAppearance(userId);
  }

  async updateCoupleAppearance(coupleId: string, prefs: { background?: string; coupleName?: string }): Promise<void> {
    const patch: { background?: string; coupleName?: string; updatedAt: Date } = { updatedAt: new Date() };
    if (prefs.background !== undefined) patch.background = prefs.background;
    if (prefs.coupleName !== undefined) patch.coupleName = prefs.coupleName;
    await db.update(couples).set(patch).where(eq(couples.id, coupleId));
  }

  async deleteUser(id: string): Promise<void> {
    // Deletar dados relacionados primeiro (devido às foreign keys)
    await db.delete(notifications).where(eq(notifications.userId, id));
    await db.delete(bankConnections).where(eq(bankConnections.userId, id));
    await db.delete(sessions).where(eq(sessions.userId, id));
    await db.delete(achievements).where(eq(achievements.userId, id));
    await db.delete(transactions).where(eq(transactions.userId, id));
    await db.delete(goals).where(eq(goals.userId, id));
    await db.delete(sharedExpenses).where(eq(sharedExpenses.userId, id));
    await db.delete(recurringTransactions).where(eq(recurringTransactions.userId, id));
    await db.delete(expenseApprovals).where(eq(expenseApprovals.requesterId, id));
    await db.delete(expenseApprovals).where(eq(expenseApprovals.approverId, id));
    await db.delete(passwordResets).where(eq(passwordResets.userId, id));
    await db.delete(aiInsights).where(eq(aiInsights.userId, id));
    await db.delete(userProfiles).where(eq(userProfiles.userId, id));
    // Chat do casal: mensagens enviadas, figurinhas, participação e casais criados por ele
    await db.delete(coupleMessages).where(eq(coupleMessages.senderId, id));
    await db.delete(coupleStickers).where(eq(coupleStickers.createdBy, id));
    await db.delete(coupleMembers).where(eq(coupleMembers.userId, id));
    const myCouples = await db.select({ id: couples.id }).from(couples).where(eq(couples.createdBy, id));
    for (const c of myCouples) {
      await db.delete(coupleMessages).where(eq(coupleMessages.coupleId, c.id));
      await db.delete(coupleStickers).where(eq(coupleStickers.coupleId, c.id));
      await db.delete(coupleMembers).where(eq(coupleMembers.coupleId, c.id));
    }
    await db.delete(couples).where(eq(couples.createdBy, id));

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

  // Foto de perfil (coluna profile_photo em users).
  async updateUserPhoto(userId: string, profilePhoto: string): Promise<void> {
    await db.update(users).set({ profilePhoto }).where(eq(users.id, userId));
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

  // IA local — insights
  async getAiInsightsByUserId(userId: string): Promise<AiInsight[]> {
    return await db
      .select()
      .from(aiInsights)
      .where(eq(aiInsights.userId, userId))
      .orderBy(desc(aiInsights.createdAt));
  }

  async createAiInsight(insertInsight: InsertAiInsight): Promise<AiInsight> {
    const [row] = await db.insert(aiInsights).values(insertInsight).returning();
    return row;
  }

  async markAiInsightAsRead(id: string): Promise<void> {
    await db
      .update(aiInsights)
      .set({ isRead: true })
      .where(eq(aiInsights.id, id));
  }

  async generateAiInsights(userId: string): Promise<AiInsight[]> {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sevenDaysAhead = new Date(now);
    sevenDaysAhead.setDate(sevenDaysAhead.getDate() + 7);
    const fmt = (v: number) =>
      new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

    const summary = await this.getFinancialSummary(userId);
    const allTx = await this.getTransactionsByUserId(userId);
    const recentTx = allTx.filter((t) => t.createdAt && new Date(t.createdAt) >= thirtyDaysAgo);
    const goals = await this.getGoalsByUserId(userId);
    const recurring = await this.getRecurringByUserId(userId);
    const approvals = (await this.getExpenseApprovalsForUser(userId)).filter((a) => a.status === "pending");

    type Draft = Omit<InsertAiInsight, "userId">;
    const drafts: Draft[] = [];

    // Sem nenhum dado: um único insight honesto, sem inventar números.
    if (allTx.length === 0 && goals.length === 0) {
      drafts.push({
        type: "empty",
        title: "Comece por aqui",
        message:
          "Ainda não há transações nem metas registradas. Adicione a primeira transação ou crie uma meta para o casal que a IA local passa a analisar os seus dados de verdade.",
        data: {},
      });
    }

    // Maior categoria de gasto nos últimos 30 dias.
    const byCategory = new Map<string, number>();
    for (const t of recentTx) {
      if (t.type !== "expense") continue;
      byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + parseFloat(t.amount));
    }
    const topCategory = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topCategory && summary.monthlyExpenses > 0) {
      const [category, amount] = topCategory;
      const share = Math.round((amount / summary.monthlyExpenses) * 100);
      const labels: Record<string, string> = {
        alimentacao: "Alimentação",
        transporte: "Transporte",
        moradia: "Moradia",
        entretenimento: "Entretenimento",
        saude: "Saúde",
        trabalho: "Trabalho",
        outros: "Outros",
      };
      drafts.push({
        type: "top_category",
        title: `Maior gasto: ${labels[category] ?? category}`,
        message:
          share >= 40
            ? `Nos últimos 30 dias vocês gastaram ${fmt(amount)} com ${labels[category] ?? category}, ${share}% de todas as despesas. Vale revisar essa categoria primeiro.`
            : `Nos últimos 30 dias o maior gasto foi ${labels[category] ?? category}, com ${fmt(amount)} (${share}% das despesas).`,
        data: { category, amount, share, monthlyExpenses: summary.monthlyExpenses },
      });
    }

    // Saúde financeira e economia.
    if (summary.monthlyIncome > 0 && summary.monthlyExpenses > 0) {
      if (summary.healthScore < 40) {
        drafts.push({
          type: "health_alert",
          title: "Saúde financeira em atenção",
          message: `A saúde financeira está em ${summary.healthScore}% (${summary.healthStatus}): despesas de ${fmt(summary.monthlyExpenses)} contra receitas de ${fmt(summary.monthlyIncome)} nos últimos 30 dias. Cortar um gasto recorrente pequeno já ajuda a virar o mês.`,
          data: { healthScore: summary.healthScore, monthlyIncome: summary.monthlyIncome, monthlyExpenses: summary.monthlyExpenses },
        });
      } else if (summary.healthScore >= 80) {
        drafts.push({
          type: "health_good",
          title: "Saúde financeira excelente",
          message: `Vocês estão com ${summary.healthScore}% (${summary.healthStatus}) e economizaram ${fmt(summary.totalBalance)} nos últimos 30 dias. Que tal direcionar parte dessa sobra para uma meta?`,
          data: { healthScore: summary.healthScore, balance: summary.totalBalance },
        });
      }
    }
    if (summary.totalBalance < 0) {
      drafts.push({
        type: "overspend",
        title: "Vocês gastaram mais do que ganharam",
        message: `Nos últimos 30 dias as despesas superaram as receitas em ${fmt(Math.abs(summary.totalBalance))}. Revisem as transações recentes para achar o que pode esperar para o próximo mês.`,
        data: { balance: summary.totalBalance },
      });
    }

    // Metas perto do prazo ou concluídas.
    for (const g of goals) {
      const current = parseFloat(g.currentAmount ?? "0");
      const target = parseFloat(g.targetAmount);
      const progress = target > 0 ? Math.round((current / target) * 100) : 0;
      if (g.isCompleted) continue;
      if (g.deadline) {
        const daysLeft = Math.ceil((new Date(g.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysLeft >= 0 && daysLeft <= 14) {
          drafts.push({
            type: "goal_deadline",
            title: `Meta perto do prazo: ${g.name}`,
            message: `Faltam ${daysLeft} dia(s) para o prazo e a meta está em ${progress}% (${fmt(current)} de ${fmt(target)}).`,
            data: { goalId: g.id, goalName: g.name, progress, daysLeft },
          });
        }
      }
    }
    const completedGoals = goals.filter((g) => g.isCompleted);
    if (completedGoals.length > 0) {
      drafts.push({
        type: "goal_completed",
        title: "Meta(s) concluída(s)",
        message: `Vocês já concluíram ${completedGoals.length} meta(s): ${completedGoals.map((g) => g.name).join(", ")}. Que tal criar a próxima?`,
        data: { count: completedGoals.length },
      });
    }

    // Contas recorrentes a vencer nos próximos 7 dias.
    const dueSoon = recurring.filter(
      (r) => r.active && new Date(r.nextDue) >= now && new Date(r.nextDue) <= sevenDaysAhead,
    );
    for (const r of dueSoon) {
      drafts.push({
        type: "bill_due",
        title: `Conta a vencer: ${r.description}`,
        message: `${fmt(parseFloat(r.amount))} vence em ${new Date(r.nextDue).toLocaleDateString("pt-BR")} (${r.frequency === "daily" ? "diária" : r.frequency === "weekly" ? "semanal" : "mensal"}).`,
        data: { recurringId: r.id, description: r.description, amount: parseFloat(r.amount), nextDue: new Date(r.nextDue).toISOString() },
      });
    }

    // Aprovações pendentes do parceiro.
    if (approvals.length > 0) {
      const total = approvals.reduce((sum, a) => sum + parseFloat(a.amount), 0);
      drafts.push({
        type: "approval_pending",
        title: `${approvals.length} gasto(s) aguardando aprovação`,
        message: `Há ${approvals.length} pedido(s) de aprovação pendente(s), totalizando ${fmt(total)}. O parceiro pode aprovar ou rejeitar na seção de aprovações.`,
        data: { count: approvals.length, total },
      });
    }

    // Conjunto atual substitui os insights não lidos anteriores (eles
    // são um retrato do momento; os já lidos ficam guardados).
    await db.delete(aiInsights).where(and(eq(aiInsights.userId, userId), eq(aiInsights.isRead, false)));
    const created: AiInsight[] = [];
    for (const d of drafts.slice(0, 8)) {
      created.push(await this.createAiInsight({ ...d, userId }));
    }
    return created;
  }

  // Shared Expense implementations
  async getSharedExpensesByUserId(userId: string): Promise<SharedExpense[]> {
    return await db
      .select()
      .from(sharedExpenses)
      .where(eq(sharedExpenses.userId, userId))
      .orderBy(desc(sharedExpenses.createdAt));
  }

  async getSharedExpenseById(id: string): Promise<SharedExpense | undefined> {
    const [expense] = await db.select().from(sharedExpenses).where(eq(sharedExpenses.id, id));
    return expense || undefined;
  }

  async createSharedExpense(insertExpense: InsertSharedExpense): Promise<SharedExpense> {
    const [expense] = await db
      .insert(sharedExpenses)
      .values(insertExpense)
      .returning();
    return expense;
  }

  async deleteSharedExpense(id: string): Promise<void> {
    await db.delete(sharedExpenses).where(eq(sharedExpenses.id, id));
  }

  // Couple / Chat implementations
  async createCouple(insertCouple: InsertCouple): Promise<Couple> {
    const [couple] = await db.insert(couples).values(insertCouple).returning();
    return couple;
  }

  async getCoupleByCode(code: string): Promise<Couple | undefined> {
    const [couple] = await db.select().from(couples).where(eq(couples.code, code));
    return couple || undefined;
  }

  async getCoupleByUserId(userId: string): Promise<Couple | undefined> {
    const [member] = await db.select().from(coupleMembers).where(eq(coupleMembers.userId, userId));
    if (!member) return undefined;
    const [couple] = await db.select().from(couples).where(eq(couples.id, member.coupleId));
    return couple || undefined;
  }

  async getCoupleMembers(coupleId: string): Promise<CoupleMember[]> {
    return await db
      .select()
      .from(coupleMembers)
      .where(eq(coupleMembers.coupleId, coupleId))
      .orderBy(coupleMembers.joinedAt);
  }

  async addCoupleMember(insertMember: InsertCoupleMember): Promise<CoupleMember> {
    const [member] = await db.insert(coupleMembers).values(insertMember).returning();
    return member;
  }

  async isCoupleMember(coupleId: string, userId: string): Promise<boolean> {
    const [member] = await db
      .select()
      .from(coupleMembers)
      .where(and(eq(coupleMembers.coupleId, coupleId), eq(coupleMembers.userId, userId)));
    return !!member;
  }

  async getCoupleMessages(coupleId: string): Promise<CoupleMessageWithSender[]> {
    const rows = await db
      .select({
        id: coupleMessages.id,
        coupleId: coupleMessages.coupleId,
        senderId: coupleMessages.senderId,
        content: coupleMessages.content,
        messageType: coupleMessages.messageType,
        mediaData: coupleMessages.mediaData,
        mediaMime: coupleMessages.mediaMime,
        status: coupleMessages.status,
        replyToId: coupleMessages.replyToId,
        reactions: coupleMessages.reactions,
        durationSeconds: coupleMessages.durationSeconds,
        createdAt: coupleMessages.createdAt,
        senderName: users.name,
        senderUsername: users.username,
      })
      .from(coupleMessages)
      .innerJoin(users, eq(users.id, coupleMessages.senderId))
      .where(eq(coupleMessages.coupleId, coupleId))
      .orderBy(coupleMessages.createdAt);
    return rows;
  }

  async getCoupleMessageById(id: string): Promise<CoupleMessage | undefined> {
    const [message] = await db.select().from(coupleMessages).where(eq(coupleMessages.id, id));
    return message || undefined;
  }

  async createCoupleMessage(insertMessage: InsertCoupleMessage): Promise<CoupleMessage> {
    const [message] = await db.insert(coupleMessages).values(insertMessage).returning();
    return message;
  }

  async markCoupleMessagesDelivered(coupleId: string, userId: string): Promise<void> {
    await db
      .update(coupleMessages)
      .set({ status: "delivered" })
      .where(
        and(
          eq(coupleMessages.coupleId, coupleId),
          sql`${coupleMessages.senderId} != ${userId}`,
          eq(coupleMessages.status, "sent"),
        ),
      );
  }

  async markCoupleMessagesRead(coupleId: string, userId: string): Promise<void> {
    await db
      .update(coupleMessages)
      .set({ status: "read" })
      .where(
        and(
          eq(coupleMessages.coupleId, coupleId),
          sql`${coupleMessages.senderId} != ${userId}`,
          sql`${coupleMessages.status} != 'read'`,
        ),
      );
  }

  async toggleCoupleMessageReaction(messageId: string, userId: string, emoji: string): Promise<CoupleMessage | undefined> {
    const message = await this.getCoupleMessageById(messageId);
    if (!message) return undefined;
    const reactions = Array.isArray(message.reactions) ? [...message.reactions] : [];
    const existingIndex = reactions.findIndex((r) => r.userId === userId);
    if (existingIndex >= 0 && reactions[existingIndex].emoji === emoji) {
      // Tocou no mesmo emoji de novo: remove a reação.
      reactions.splice(existingIndex, 1);
    } else if (existingIndex >= 0) {
      // Troca a reação (um emoji por usuário por mensagem, como no WhatsApp).
      reactions[existingIndex] = { userId, emoji };
    } else {
      reactions.push({ userId, emoji });
    }
    const [updated] = await db
      .update(coupleMessages)
      .set({ reactions })
      .where(eq(coupleMessages.id, messageId))
      .returning();
    return updated || undefined;
  }

  async getCustomStickersByCoupleId(coupleId: string): Promise<CoupleSticker[]> {
    return await db
      .select()
      .from(coupleStickers)
      .where(eq(coupleStickers.coupleId, coupleId))
      .orderBy(coupleStickers.createdAt);
  }

  async createCustomSticker(insertSticker: InsertCoupleSticker): Promise<CoupleSticker> {
    const [sticker] = await db.insert(coupleStickers).values(insertSticker).returning();
    return sticker;
  }

  // Password reset implementations
  async updateUserPassword(id: string, hashedPassword: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deactivateSessionsExcept(userId: string, keepToken: string): Promise<void> {
    await db
      .update(sessions)
      .set({ isActive: false })
      .where(and(eq(sessions.userId, userId), sql`${sessions.token} != ${keepToken}`));
  }

  async deactivateAllSessions(userId: string): Promise<void> {
    await db
      .update(sessions)
      .set({ isActive: false })
      .where(eq(sessions.userId, userId));
  }

  async createPasswordReset(insertReset: InsertPasswordReset): Promise<PasswordReset> {
    const [reset] = await db.insert(passwordResets).values(insertReset).returning();
    return reset;
  }

  async getPasswordResetByTokenHash(tokenHash: string): Promise<PasswordReset | undefined> {
    const [reset] = await db
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.tokenHash, tokenHash));
    return reset || undefined;
  }

  async markPasswordResetUsed(id: string): Promise<void> {
    await db
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(eq(passwordResets.id, id));
  }

  // Recurring transaction implementations
  async getRecurringByUserId(userId: string): Promise<RecurringTransaction[]> {
    return await db
      .select()
      .from(recurringTransactions)
      .where(eq(recurringTransactions.userId, userId))
      .orderBy(recurringTransactions.nextDue);
  }

  async getRecurringById(id: string): Promise<RecurringTransaction | undefined> {
    const [row] = await db.select().from(recurringTransactions).where(eq(recurringTransactions.id, id));
    return row || undefined;
  }

  async createRecurring(insertRecurring: InsertRecurringTransaction): Promise<RecurringTransaction> {
    const [row] = await db.insert(recurringTransactions).values(insertRecurring).returning();
    return row;
  }

  async updateRecurring(id: string, updates: Partial<RecurringTransaction>): Promise<RecurringTransaction> {
    const [row] = await db
      .update(recurringTransactions)
      .set(updates)
      .where(eq(recurringTransactions.id, id))
      .returning();
    return row;
  }

  async deleteRecurring(id: string): Promise<void> {
    await db.delete(recurringTransactions).where(eq(recurringTransactions.id, id));
  }

  private advanceDue(current: Date, frequency: "daily" | "weekly" | "monthly"): Date {
    const next = new Date(current);
    if (frequency === "daily") next.setDate(next.getDate() + 1);
    else if (frequency === "weekly") next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1);
    return next;
  }

  async processRecurringDue(userId: string): Promise<number> {
    const now = new Date();
    const due = await db
      .select()
      .from(recurringTransactions)
      .where(
        and(
          eq(recurringTransactions.userId, userId),
          eq(recurringTransactions.active, true),
          lte(recurringTransactions.nextDue, now),
        ),
      );
    let created = 0;
    for (const item of due) {
      // Cria uma transação por vencimento perdido (limitado a 12, para
      // não gerar centenas de uma vez se ficou meses sem abrir o app)
      // e avança o nextDue a cada uma — por isso não duplica.
      let nextDue = new Date(item.nextDue);
      let guard = 0;
      while (nextDue <= now && guard < 12) {
        await db.insert(transactions).values({
          userId,
          amount: item.amount,
          description: item.description,
          category: item.category,
          type: item.type,
          person: item.person,
        });
        created++;
        guard++;
        nextDue = this.advanceDue(nextDue, item.frequency);
      }
      await db
        .update(recurringTransactions)
        .set({ nextDue })
        .where(eq(recurringTransactions.id, item.id));
    }
    return created;
  }

  // Expense approval implementations
  async createExpenseApproval(insertApproval: InsertExpenseApproval): Promise<ExpenseApproval> {
    const [row] = await db.insert(expenseApprovals).values(insertApproval).returning();
    return row;
  }

  async getExpenseApprovalById(id: string): Promise<ExpenseApproval | undefined> {
    const [row] = await db.select().from(expenseApprovals).where(eq(expenseApprovals.id, id));
    return row || undefined;
  }

  async getExpenseApprovalsForUser(userId: string): Promise<ExpenseApprovalWithRequester[]> {
    const rows = await db
      .select({
        id: expenseApprovals.id,
        requesterId: expenseApprovals.requesterId,
        approverId: expenseApprovals.approverId,
        coupleId: expenseApprovals.coupleId,
        amount: expenseApprovals.amount,
        description: expenseApprovals.description,
        category: expenseApprovals.category,
        type: expenseApprovals.type,
        person: expenseApprovals.person,
        status: expenseApprovals.status,
        createdAt: expenseApprovals.createdAt,
        decidedAt: expenseApprovals.decidedAt,
        requesterName: users.name,
        requesterUsername: users.username,
      })
      .from(expenseApprovals)
      .innerJoin(users, eq(users.id, expenseApprovals.requesterId))
      .where(
        sql`${expenseApprovals.requesterId} = ${userId} OR ${expenseApprovals.approverId} = ${userId}`,
      )
      .orderBy(desc(expenseApprovals.createdAt));
    return rows;
  }

  async updateExpenseApprovalStatus(id: string, status: "approved" | "rejected"): Promise<ExpenseApproval> {
    const [row] = await db
      .update(expenseApprovals)
      .set({ status, decidedAt: new Date() })
      .where(eq(expenseApprovals.id, id))
      .returning();
    return row;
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