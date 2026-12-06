import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, timestamp, uuid, pgEnum, boolean, jsonb, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Mantém a estrutura existente do banco
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  partnerName: text("partner_name"),
  // Foto de perfil do usuário (data URL JPEG comprimida, ~512px).
  // Sincroniza com o servidor para aparecer em todos os aparelhos e na
  // tela de login; no aparelho fica também uma cópia local.
  profilePhoto: text("profile_photo").default(""),
  theme: text("theme").default("default"),
  // Aparência pessoal, sincronizada com o servidor (antes só o tema ia
  // para o servidor; modo/fonte/tamanho/fundo ficavam só no aparelho).
  // Fundo e nome do casal, quando há casal vinculado, vivem na tabela
  // couples (compartilhados); aqui ficam só como fallback sem casal.
  mode: text("mode").default("dark"),
  font: text("font").default("poppins"),
  fontSize: text("font_size").default("medium"),
  background: text("background").default("default"),
  coupleName: text("couple_name").default(""),
  balanceVisible: text("balance_visible").default("true"), // Mantém como text por enquanto
  // Valor (R$) a partir do qual um gasto precisa da aprovação do parceiro.
  // 0 ou null = sem aprovação (comportamento antigo).
  approvalThreshold: decimal("approval_threshold", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Nova tabela para recursos avançados dos usuários
export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull().unique(),
  email: text("email").unique(),
  mfaEnabled: boolean("mfa_enabled").default(false),
  mfaSecret: text("mfa_secret"),
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  points: integer("points").default(0),
  level: integer("level").default(1),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const transactionTypeEnum = pgEnum("transaction_type", ["income", "expense", "transfer"]);
export const categoryEnum = pgEnum("category", [
  "alimentacao", "transporte", "moradia", "entretenimento", 
  "saude", "trabalho", "outros"
]);

export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  category: categoryEnum("category").notNull(),
  type: transactionTypeEnum("type").notNull(),
  person: text("person").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  targetAmount: decimal("target_amount", { precision: 10, scale: 2 }).notNull(),
  currentAmount: decimal("current_amount", { precision: 10, scale: 2 }).default("0"),
  deadline: timestamp("deadline"),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Novas tabelas para gamificação e sistema bancário
export const achievementTypeEnum = pgEnum("achievement_type", [
  "first_transaction", "goal_completed", "streak_7_days", "streak_30_days",
  "savings_milestone", "budget_master", "love_goals", "financial_guru"
]);

export const achievements = pgTable("achievements", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  type: achievementTypeEnum("type").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  points: integer("points").notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  refreshToken: text("refresh_token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  deviceInfo: text("device_info"),
  ipAddress: text("ip_address"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Sistema de integração bancária
export const bankConnectionStatusEnum = pgEnum("bank_connection_status", [
  "pending", "connected", "error", "expired", "disconnected"
]);

export const bankConnections = pgTable("bank_connections", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  bankName: text("bank_name").notNull(),
  accountId: text("account_id").notNull(),
  connectionId: text("connection_id").notNull().unique(),
  status: bankConnectionStatusEnum("status").default("pending"),
  lastSyncAt: timestamp("last_sync_at"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  webhookUrl: text("webhook_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notificações em tempo real
export const notificationTypeEnum = pgEnum("notification_type", [
  "bank_transaction", "pix_received", "pix_sent", "goal_progress", 
  "achievement_unlocked", "budget_alert", "love_reminder", "system"
]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  type: notificationTypeEnum("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  data: jsonb("data"),
  isRead: boolean("is_read").default(false),
  isRealtime: boolean("is_realtime").default(false),
  scheduledFor: timestamp("scheduled_for"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insights da IA LOCAL (motor embutido, sem LLM externo): análises
// geradas a partir dos dados reais do usuário e guardadas no Postgres
// (banco leve, sem pgvector nem modelo externo). O assistente local lê
// esses insights e pode gerá-los de novo quando os dados mudam.
export const aiInsights = pgTable("ai_insights", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  data: jsonb("data"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Auditoria de segurança
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: text("resource_id"),
  oldValues: jsonb("old_values"),
  newValues: jsonb("new_values"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const sharedExpenses = pgTable("shared_expenses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  partner1Amount: decimal("partner1_amount", { precision: 10, scale: 2 }).notNull(),
  partner2Amount: decimal("partner2_amount", { precision: 10, scale: 2 }).notNull(),
  partner1Name: text("partner1_name").notNull(),
  partner2Name: text("partner2_name").notNull(),
  icon: text("icon").default("fas fa-shopping-cart"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat do casal: vínculo por código de convite (máximo 2 membros)
export const couples = pgTable("couples", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  createdBy: uuid("created_by").references(() => users.id).notNull(),
  // Visual compartilhado do casal: fundo e nome valem para os dois
  // membros — quem muda, muda para o parceiro também (ao recarregar).
  // A foto de fundo personalizada NÃO é sincronizada (imagem grande em
  // base64 no banco gratuito): ela continua só neste aparelho.
  background: text("background").default("default"),
  coupleName: text("couple_name").default(""),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const coupleMembers = pgTable("couple_members", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  coupleId: uuid("couple_id").references(() => couples.id).notNull(),
  userId: uuid("user_id").references(() => users.id).notNull().unique(),
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const messageTypeEnum = pgEnum("message_type", ["text", "image", "audio", "sticker"]);

export const messageStatusEnum = pgEnum("message_status", ["sent", "delivered", "read"]);

export type MessageReaction = { userId: string; emoji: string };

export const coupleMessages = pgTable("couple_messages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  coupleId: uuid("couple_id").references(() => couples.id).notNull(),
  senderId: uuid("sender_id").references(() => users.id).notNull(),
  content: text("content").notNull().default(""),
  messageType: messageTypeEnum("message_type").notNull().default("text"),
  // Mídia em base64 (sem aspas "data:..." — só o base64 puro) para foto/voz.
  // Sem armazenamento externo pago; o limite é validado no backend.
  mediaData: text("media_data"),
  mediaMime: text("media_mime"),
  // Estilo WhatsApp: status de entrega/leitura, resposta e reações.
  // status: sent (1 check) → delivered (2 checks) → read (2 checks azuis).
  status: messageStatusEnum("status").notNull().default("sent"),
  // Mensagem respondida (citação). Aponta para outra mensagem do mesmo casal.
  replyToId: uuid("reply_to_id").references((): any => coupleMessages.id),
  // Reações (um emoji por usuário por mensagem): [{userId, emoji}].
  reactions: jsonb("reactions").$type<MessageReaction[]>().default([]),
  // Duração da mensagem de voz, em segundos (só para audio).
  durationSeconds: integer("duration_seconds"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Recuperação de senha: só o hash do token é guardado; o token em texto
// claro só existe no link enviado por e-mail (nunca é mostrado na tela).
export const passwordResets = pgTable("password_resets", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const recurringFrequencyEnum = pgEnum("recurring_frequency", ["daily", "weekly", "monthly"]);

// Transações recorrentes (ex.: aluguel, assinatura, salário).
// nextDue é a próxima data de vencimento; ao processar, cria-se uma
// transação real e o nextDue avança conforme a frequência.
export const recurringTransactions = pgTable("recurring_transactions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  category: categoryEnum("category").notNull(),
  type: transactionTypeEnum("type").notNull(),
  person: text("person").notNull(),
  frequency: recurringFrequencyEnum("frequency").notNull().default("monthly"),
  nextDue: timestamp("next_due").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const approvalStatusEnum = pgEnum("approval_status", ["pending", "approved", "rejected"]);

// Pedido de aprovação de gasto: criado quando uma transação é >= ao
// limite do usuário. Só vira transação real quando o parceiro aprova.
export const expenseApprovals = pgTable("expense_approvals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  requesterId: uuid("requester_id").references(() => users.id).notNull(),
  approverId: uuid("approver_id").references(() => users.id),
  coupleId: uuid("couple_id").references(() => couples.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  category: categoryEnum("category").notNull(),
  type: transactionTypeEnum("type").notNull(),
  person: text("person").notNull(),
  status: approvalStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  decidedAt: timestamp("decided_at"),
});

// Figurinhas importadas pelo casal (ex.: uma figurinha que o usuário salvou/
// exportou de outro app e trouxe como arquivo). Não copiamos pacotes
// proprietários de outros apps: o usuário importa o arquivo dele.
export const coupleStickers = pgTable("couple_stickers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  coupleId: uuid("couple_id").references(() => couples.id).notNull(),
  createdBy: uuid("created_by").references(() => users.id).notNull(),
  name: text("name"),
  imageData: text("image_data").notNull(),
  mime: text("mime").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  transactions: many(transactions),
  goals: many(goals),
  sharedExpenses: many(sharedExpenses),
  achievements: many(achievements),
  sessions: many(sessions),
  bankConnections: many(bankConnections),
  notifications: many(notifications),
  aiInsights: many(aiInsights),
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId],
  }),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one }) => ({
  user: one(users, {
    fields: [goals.userId],
    references: [users.id],
  }),
}));

export const achievementsRelations = relations(achievements, ({ one }) => ({
  user: one(users, {
    fields: [achievements.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const bankConnectionsRelations = relations(bankConnections, ({ one }) => ({
  user: one(users, {
    fields: [bankConnections.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const aiInsightsRelations = relations(aiInsights, ({ one }) => ({
  user: one(users, {
    fields: [aiInsights.userId],
    references: [users.id],
  }),
}));

export const sharedExpensesRelations = relations(sharedExpenses, ({ one }) => ({
  user: one(users, {
    fields: [sharedExpenses.userId],
    references: [users.id],
  }),
}));

export const couplesRelations = relations(couples, ({ one, many }) => ({
  creator: one(users, {
    fields: [couples.createdBy],
    references: [users.id],
  }),
  members: many(coupleMembers),
  messages: many(coupleMessages),
}));

export const coupleMembersRelations = relations(coupleMembers, ({ one }) => ({
  couple: one(couples, {
    fields: [coupleMembers.coupleId],
    references: [couples.id],
  }),
  user: one(users, {
    fields: [coupleMembers.userId],
    references: [users.id],
  }),
}));

export const coupleMessagesRelations = relations(coupleMessages, ({ one }) => ({
  couple: one(couples, {
    fields: [coupleMessages.coupleId],
    references: [couples.id],
  }),
  sender: one(users, {
    fields: [coupleMessages.senderId],
    references: [users.id],
  }),
}));

export const passwordResetsRelations = relations(passwordResets, ({ one }) => ({
  user: one(users, {
    fields: [passwordResets.userId],
    references: [users.id],
  }),
}));

export const recurringTransactionsRelations = relations(recurringTransactions, ({ one }) => ({
  user: one(users, {
    fields: [recurringTransactions.userId],
    references: [users.id],
  }),
}));

export const expenseApprovalsRelations = relations(expenseApprovals, ({ one }) => ({
  requester: one(users, {
    fields: [expenseApprovals.requesterId],
    references: [users.id],
  }),
  approver: one(users, {
    fields: [expenseApprovals.approverId],
    references: [users.id],
  }),
  couple: one(couples, {
    fields: [expenseApprovals.coupleId],
    references: [couples.id],
  }),
}));

export const coupleStickersRelations = relations(coupleStickers, ({ one }) => ({
  couple: one(couples, {
    fields: [coupleStickers.coupleId],
    references: [couples.id],
  }),
  creator: one(users, {
    fields: [coupleStickers.createdBy],
    references: [users.id],
  }),
}));

// Schemas de validação
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
});

export const loginSchema = z.object({
  username: z.string().min(3, "Usuário deve ter pelo menos 3 caracteres"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

export const registerSchema = z.object({
  username: z.string().min(3, "Usuário deve ter pelo menos 3 caracteres"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
  confirmPassword: z.string(),
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  partnerName: z.string().optional(),
  theme: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Senhas não coincidem",
  path: ["confirmPassword"],
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export const insertGoalSchema = createInsertSchema(goals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isCompleted: true,
  completedAt: true,
});

export const insertSharedExpenseSchema = createInsertSchema(sharedExpenses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCoupleSchema = createInsertSchema(couples).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Aparência efetiva do usuário, como o servidor devolve em
// GET/PUT /api/appearance: preferências pessoais (tema/modo/fonte/
// tamanho) + fundo e nome do casal — do casal, quando houver casal
// vinculado; senão, os valores pessoais (fallback sem casal).
export type ServerAppearance = {
  theme: string;
  mode: string;
  font: string;
  fontSize: string;
  background: string;
  coupleName: string;
  coupleId: string | null;
  hasCouple: boolean;
};

export const insertCoupleMemberSchema = createInsertSchema(coupleMembers).omit({
  id: true,
  joinedAt: true,
});

export const insertCoupleMessageSchema = createInsertSchema(coupleMessages, {
  reactions: z.array(z.object({ userId: z.string(), emoji: z.string() })).optional(),
}).omit({
  id: true,
  createdAt: true,
});

export const insertPasswordResetSchema = createInsertSchema(passwordResets).omit({
  id: true,
  createdAt: true,
});

export const insertRecurringTransactionSchema = createInsertSchema(recurringTransactions).omit({
  id: true,
  createdAt: true,
});

export const insertExpenseApprovalSchema = createInsertSchema(expenseApprovals).omit({
  id: true,
  createdAt: true,
  decidedAt: true,
});

export const insertCoupleStickerSchema = createInsertSchema(coupleStickers).omit({
  id: true,
  createdAt: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
  unlockedAt: true,
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export const insertBankConnectionSchema = createInsertSchema(bankConnections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSyncAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  sentAt: true,
});

export const insertAiInsightSchema = createInsertSchema(aiInsights).omit({
  id: true,
  createdAt: true,
});

// Tipos TypeScript
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;
export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;

export type InsertSharedExpense = z.infer<typeof insertSharedExpenseSchema>;
export type SharedExpense = typeof sharedExpenses.$inferSelect;

export type InsertCouple = z.infer<typeof insertCoupleSchema>;
export type Couple = typeof couples.$inferSelect;
export type InsertCoupleMember = z.infer<typeof insertCoupleMemberSchema>;
export type CoupleMember = typeof coupleMembers.$inferSelect;
export type InsertCoupleMessage = z.infer<typeof insertCoupleMessageSchema>;
export type CoupleMessage = typeof coupleMessages.$inferSelect;
export type InsertCoupleSticker = z.infer<typeof insertCoupleStickerSchema>;
export type CoupleSticker = typeof coupleStickers.$inferSelect;

export type InsertPasswordReset = z.infer<typeof insertPasswordResetSchema>;
export type PasswordReset = typeof passwordResets.$inferSelect;

export type InsertRecurringTransaction = z.infer<typeof insertRecurringTransactionSchema>;
export type RecurringTransaction = typeof recurringTransactions.$inferSelect;

export type InsertExpenseApproval = z.infer<typeof insertExpenseApprovalSchema>;
export type ExpenseApproval = typeof expenseApprovals.$inferSelect;

// Pedido de aprovação com o nome de quem pediu (sem senha)
export type ExpenseApprovalWithRequester = ExpenseApproval & {
  requesterName: string;
  requesterUsername: string;
};

// Mensagem do chat com o nome de quem enviou (sem senha)
export type CoupleMessageWithSender = CoupleMessage & {
  senderName: string;
  senderUsername: string;
};

export type CoupleWithMembers = Couple & {
  members: Array<{ id: string; name: string; username: string }>;
};

export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type Achievement = typeof achievements.$inferSelect;

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

export type InsertBankConnection = z.infer<typeof insertBankConnectionSchema>;
export type BankConnection = typeof bankConnections.$inferSelect;

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export type InsertAiInsight = z.infer<typeof insertAiInsightSchema>;
export type AiInsight = typeof aiInsights.$inferSelect;

export type AuditLog = typeof auditLogs.$inferSelect;

// Tipos para resposta da API
export type AuthResponse = {
  user: Omit<User, 'password' | 'mfaSecret'>;
  token: string;
  refreshToken: string;
  expiresAt: string;
};

export type FinancialSummary = {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  goalsProgress: {
    completed: number;
    total: number;
    percentage: number;
  };
  recentTransactions: Transaction[];
  upcomingGoals: Goal[];
};

export type BankNotificationWebhook = {
  webhookId: string;
  webhookType: string;
  webhookCode: string;
  objectId: string;
  timestamp: string;
  data: {
    transactionId: string;
    amount: number;
    description: string;
    type: 'credit' | 'debit';
    pixInfo?: {
      endToEndId: string;
      txid: string;
      key: string;
    };
  };
};
