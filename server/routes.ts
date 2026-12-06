import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTransactionSchema, insertGoalSchema, insertSharedExpenseSchema, insertRecurringTransactionSchema, loginSchema, registerSchema, type ServerAppearance } from "@shared/schema";
import { loginUser, registerUser, refreshUserToken, authenticateToken, validateUserAccess, changePassword, requestPasswordReset, resetPassword } from "./auth";
import { isEmailConfigured } from "./mailer";
import { answerLocalAi, type LocalAiContext } from "./local-ai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth endpoints (não protegidos)
  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginSchema.parse(req.body);
      const authResult = await loginUser(validatedData);
      
      if (!authResult) {
        return res.status(401).json({ message: "Credenciais inválidas" });
      }
      
      res.json(authResult);
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ message: "Dados de login inválidos", error });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = registerSchema.parse(req.body);
      const authResult = await registerUser(validatedData);
      
      res.status(201).json(authResult);
    } catch (error: any) {
      console.error("Register error:", error);
      if (error.message === "Usuário já existe") {
        return res.status(409).json({ message: "Usuário já existe" });
      }
      res.status(400).json({ message: "Erro no cadastro", error: error.message });
    }
  });

  app.post("/api/auth/refresh", async (req, res) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ message: "Refresh token obrigatório" });
      }
      
      const result = await refreshUserToken(refreshToken);
      if (!result) {
        return res.status(403).json({ message: "Refresh token inválido" });
      }
      
      res.json(result);
    } catch (error) {
      console.error("Refresh token error:", error);
      res.status(500).json({ message: "Erro interno do servidor" });
    }
  });

  app.post("/api/auth/logout", authenticateToken, async (req, res) => {
    try {
      const authHeader = req.headers["authorization"];
      const token = authHeader && authHeader.split(" ")[1];
      
      if (token) {
        // Desativar a sessão específica
        const session = await storage.getSessionByToken(token);
        if (session) {
          await storage.deactivateSession(session.id);
        }
      }
      
      res.json({ message: "Logout realizado com sucesso" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "Erro no logout" });
    }
  });

  // Diz ao app se o e-mail de recuperação está configurado no servidor.
  // A tela de login usa isso para ser honesta: sem SMTP, não há envio.
  app.get("/api/auth/password-reset-configured", (_req, res) => {
    res.json({ emailConfigured: isEmailConfigured() });
  });

  // Troca de senha (usuário logado)
  app.post("/api/auth/change-password", authenticateToken, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
        return res.status(400).json({ message: "Informe a senha atual e a nova senha" });
      }
      const authHeader = req.headers["authorization"];
      const token = authHeader?.split(" ")[1] ?? "";
      const result = await changePassword((req as any).userId, currentPassword, newPassword, token);
      if (!result.ok) return res.status(400).json({ message: result.message });
      res.json({ message: "Senha alterada com sucesso" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Erro interno do servidor" });
    }
  });

  // "Esqueci a senha" — resposta sempre genérica (não revela se o usuário
  // existe, se tem e-mail ou se o envio aconteceu).
  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
      if (username) {
        const appUrl = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
        await requestPasswordReset(username, appUrl);
      }
      res.json({
        message:
          "Se o usuário existir e houver um e-mail cadastrado, enviamos um link de recuperação válido por 1 hora.",
      });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.json({
        message:
          "Se o usuário existir e houver um e-mail cadastrado, enviamos um link de recuperação válido por 1 hora.",
      });
    }
  });

  // Redefinição de senha com o token do link do e-mail
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, newPassword } = req.body ?? {};
      if (typeof token !== "string" || typeof newPassword !== "string") {
        return res.status(400).json({ message: "Token e nova senha são obrigatórios" });
      }
      const result = await resetPassword(token, newPassword);
      if (!result.ok) return res.status(400).json({ message: result.message });
      res.json({ message: "Senha redefinida com sucesso. Faça login com a nova senha." });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Erro interno do servidor" });
    }
  });

  // Rotas protegidas por autenticação
  // Transactions endpoints (protegidos)
  app.get("/api/transactions/:userId", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      // Antes de listar, processa as recorrências vencidas do usuário
      // (cria as transações e avança os vencimentos, sem duplicar).
      await storage.processRecurringDue(req.params.userId).catch(() => {});
      const transactions = await storage.getTransactionsByUserId(req.params.userId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post("/api/transactions", authenticateToken, async (req, res) => {
    // Forçar o userId do token autenticado (prevenir inserção maliciosa)
    const authenticatedUserId = (req as any).userId;
    req.body.userId = authenticatedUserId;
    try {
      const validatedData = insertTransactionSchema.parse(req.body);
      // Aprovação do parceiro: gasto/transferência >= limite do usuário não
      // cria a transação direto — vira um pedido de aprovação pendente.
      // Receitas e valores abaixo do limite seguem o fluxo normal.
      if (validatedData.type !== "income") {
        const user = await storage.getUser(authenticatedUserId);
        const threshold = user?.approvalThreshold ? parseFloat(user.approvalThreshold) : 0;
        const amount = parseFloat(validatedData.amount);
        if (threshold > 0 && amount >= threshold) {
          const couple = await storage.getCoupleByUserId(authenticatedUserId);
          let approverId: string | null = null;
          if (couple) {
            const members = await storage.getCoupleMembers(couple.id);
            const partner = members.find((m) => m.userId !== authenticatedUserId);
            approverId = partner?.userId ?? null;
          }
          const approval = await storage.createExpenseApproval({
            requesterId: authenticatedUserId,
            approverId,
            coupleId: couple?.id ?? null,
            amount: validatedData.amount,
            description: validatedData.description,
            category: validatedData.category,
            type: validatedData.type,
            person: validatedData.person,
          });
          return res.status(202).json({
            approvalRequired: true,
            approval,
            message: approverId
              ? "Gasto acima do limite: enviado para aprovação do parceiro."
              : "Gasto acima do limite: pedido criado, mas ainda não há parceiro vinculado para aprovar.",
          });
        }
      }
      const transaction = await storage.createTransaction(validatedData);
      res.status(201).json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid transaction data", error });
    }
  });

  app.delete("/api/transactions/:id", authenticateToken, async (req, res) => {
    const authenticatedUserId = (req as any).userId;
    
    // Verificar se a transação pertence ao usuário autenticado
    const transactions = await storage.getTransactionsByUserId(authenticatedUserId);
    const transaction = transactions.find(t => t.id === req.params.id);
    
    if (!transaction) {
      return res.status(403).json({ message: "Acesso negado: transação não encontrada ou não pertence a você" });
    }
    try {
      await storage.deleteTransaction(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete transaction" });
    }
  });

  // Goals endpoints (protegidos)
  app.get("/api/goals/:userId", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const goals = await storage.getGoalsByUserId(req.params.userId);
      res.json(goals);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post("/api/goals", authenticateToken, async (req, res) => {
    // Forçar o userId do token autenticado (prevenir inserção maliciosa)
    const authenticatedUserId = (req as any).userId;
    req.body.userId = authenticatedUserId;
    try {
      const validatedData = insertGoalSchema.parse(req.body);
      const goal = await storage.createGoal(validatedData);
      res.status(201).json(goal);
    } catch (error) {
      res.status(400).json({ message: "Invalid goal data", error });
    }
  });

  app.put("/api/goals/:id", authenticateToken, async (req, res) => {
    const authenticatedUserId = (req as any).userId;
    
    // Verificar se a meta pertence ao usuário autenticado
    const goals = await storage.getGoalsByUserId(authenticatedUserId);
    const goal = goals.find(g => g.id === req.params.id);
    
    if (!goal) {
      return res.status(403).json({ message: "Acesso negado: meta não encontrada ou não pertence a você" });
    }
    try {
      // Sanitizar payload: remover campos que não devem ser alterados pelo cliente
      const { userId, id, createdAt, ...allowedUpdates } = req.body;
      
      const updatedGoal = await storage.updateGoal(req.params.id, allowedUpdates);
      res.json(updatedGoal);
    } catch (error) {
      res.status(500).json({ message: "Failed to update goal" });
    }
  });

  // Aparência sincronizada com o servidor (protegido).
  // GET devolve a aparência efetiva; PUT salva no servidor (pessoais no
  // users; fundo e nome do casal no couples, quando há casal vinculado).
  // Valores fora da lista são rejeitados — o servidor não confia no front.
  const APPEARANCE_THEMES = ["default", "purple", "green", "blue", "orange", "teal", "red", "gold", "black", "lilac", "coral", "midnight"];
  const APPEARANCE_FONTS = ["inter", "poppins", "montserrat", "playfair", "caveat"];
  const APPEARANCE_FONT_SIZES = ["small", "medium", "large"];
  const APPEARANCE_BACKGROUNDS = ["default", "romantic", "night", "sunset", "sea", "forest", "soft", "photo"];
  function parseAppearancePatch(body: unknown): Partial<ServerAppearance> | null {
    if (!body || typeof body !== "object") return null;
    const patch: Partial<ServerAppearance> = {};
    const b = body as Record<string, unknown>;
    if (b.theme !== undefined) {
      if (typeof b.theme !== "string" || !APPEARANCE_THEMES.includes(b.theme)) return null;
      patch.theme = b.theme;
    }
    if (b.mode !== undefined) {
      if (b.mode !== "dark" && b.mode !== "light") return null;
      patch.mode = b.mode;
    }
    if (b.font !== undefined) {
      if (typeof b.font !== "string" || !APPEARANCE_FONTS.includes(b.font)) return null;
      patch.font = b.font;
    }
    if (b.fontSize !== undefined) {
      if (typeof b.fontSize !== "string" || !APPEARANCE_FONT_SIZES.includes(b.fontSize)) return null;
      patch.fontSize = b.fontSize;
    }
    if (b.background !== undefined) {
      if (typeof b.background !== "string" || !APPEARANCE_BACKGROUNDS.includes(b.background)) return null;
      patch.background = b.background;
    }
    if (b.coupleName !== undefined) {
      if (typeof b.coupleName !== "string" || b.coupleName.length > 60) return null;
      patch.coupleName = b.coupleName.trim().slice(0, 60);
    }
    return patch;
  }

  app.get("/api/appearance", authenticateToken, async (req, res) => {
    try {
      res.json(await storage.getAppearance((req as any).userId));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appearance" });
    }
  });

  app.put("/api/appearance", authenticateToken, async (req, res) => {
    try {
      const patch = parseAppearancePatch(req.body);
      if (!patch || Object.keys(patch).length === 0) {
        return res.status(400).json({ message: "Nenhuma preferência de aparência válida informada" });
      }
      res.json(await storage.updateAppearance((req as any).userId, patch));
    } catch (error) {
      console.error("Update appearance error:", error);
      res.status(500).json({ message: "Failed to update appearance" });
    }
  });

  // User settings endpoints (protegidos)
  app.put("/api/users/:id/settings", authenticateToken, validateUserAccess, async (req, res) => {
    const userId = req.params.id;
    if (userId !== (req as any).userId) {
      return res.status(403).json({ message: "Acesso negado: você só pode alterar suas próprias configurações" });
    }
    try {
      // Lista fechada: antes o corpo inteiro ia para o banco, o que
      // permitiria alterar campos que não são configuração (ex.: senha).
      const allowed: Record<string, unknown> = {};
      const b = (req.body ?? {}) as Record<string, unknown>;
      if (typeof b.theme === "string" && APPEARANCE_THEMES.includes(b.theme)) allowed.theme = b.theme;
      if (typeof b.mode === "string" && (b.mode === "dark" || b.mode === "light")) allowed.mode = b.mode;
      if (typeof b.font === "string" && APPEARANCE_FONTS.includes(b.font)) allowed.font = b.font;
      if (typeof b.fontSize === "string" && APPEARANCE_FONT_SIZES.includes(b.fontSize)) allowed.fontSize = b.fontSize;
      // Fundo e nome do casal NÃO passam por aqui: eles vão para a
      // tabela couples quando há casal vinculado, e só o endpoint
      // PUT /api/appearance faz esse roteamento certo.
      if (typeof b.balanceVisible === "string") allowed.balanceVisible = b.balanceVisible;
      if (typeof b.name === "string" && b.name.trim().length >= 2 && b.name.trim().length <= 100) allowed.name = b.name.trim();
      if (b.partnerName === null || (typeof b.partnerName === "string" && b.partnerName.trim().length <= 100)) {
        allowed.partnerName = b.partnerName === null ? null : (b.partnerName as string).trim() || null;
      }
      if (typeof b.approvalThreshold === "string" && /^\d+(\.\d{1,2})?$/.test(b.approvalThreshold)) {
        allowed.approvalThreshold = b.approvalThreshold;
      }
      const updatedUser = await storage.updateUserSettings(req.params.id, allowed as never);
      // Nunca devolver o hash da senha na resposta.
      const { password: _password, ...userWithoutPassword } = updatedUser as typeof updatedUser & { password?: string };
      void _password;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user settings" });
    }
  });

  // Delete user account (protegido)
  app.delete("/api/users/:id", authenticateToken, async (req, res) => {
    const userId = req.params.id;
    if (userId !== (req as any).userId) {
      return res.status(403).json({ message: "Acesso negado: você só pode deletar sua própria conta" });
    }
    try {
      await storage.deleteUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user account" });
    }
  });


  // Shared expenses endpoints (protegidos)
  app.get("/api/shared-expenses/:userId", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const expenses = await storage.getSharedExpensesByUserId(req.params.userId);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shared expenses" });
    }
  });

  app.post("/api/shared-expenses", authenticateToken, async (req, res) => {
    const authenticatedUserId = (req as any).userId;
    req.body.userId = authenticatedUserId;
    try {
      const validatedData = insertSharedExpenseSchema.parse(req.body);
      const expense = await storage.createSharedExpense(validatedData);
      res.status(201).json(expense);
    } catch (error) {
      res.status(400).json({ message: "Invalid shared expense data", error });
    }
  });

  app.delete("/api/shared-expenses/:id", authenticateToken, async (req, res) => {
    const authenticatedUserId = (req as any).userId;
    const expense = await storage.getSharedExpenseById(req.params.id);
    if (!expense || expense.userId !== authenticatedUserId) {
      return res.status(403).json({ message: "Acesso negado: gasto não encontrado ou não pertence a você" });
    }
    try {
      await storage.deleteSharedExpense(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete shared expense" });
    }
  });

  // Chat do casal (protegido, só membros do casal)
  function generateCoupleCode(): string {
    const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  app.post("/api/couples/create", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const existing = await storage.getCoupleByUserId(authenticatedUserId);
      if (existing) {
        return res.status(409).json({ message: "Você já faz parte de um casal" });
      }
      let code = generateCoupleCode();
      while (await storage.getCoupleByCode(code)) code = generateCoupleCode();
      const couple = await storage.createCouple({ code, createdBy: authenticatedUserId });
      await storage.addCoupleMember({ coupleId: couple.id, userId: authenticatedUserId });
      const members = await storage.getCoupleMembers(couple.id);
      res.status(201).json({ ...couple, members });
    } catch (error) {
      console.error("Create couple error:", error);
      res.status(500).json({ message: "Failed to create couple" });
    }
  });

  app.post("/api/couples/join", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const code = typeof req.body?.code === "string" ? req.body.code.trim().toUpperCase() : "";
      if (!code) return res.status(400).json({ message: "Código do casal é obrigatório" });
      const existing = await storage.getCoupleByUserId(authenticatedUserId);
      if (existing) {
        return res.status(409).json({ message: "Você já faz parte de um casal" });
      }
      const couple = await storage.getCoupleByCode(code);
      if (!couple) return res.status(404).json({ message: "Código não encontrado" });
      const members = await storage.getCoupleMembers(couple.id);
      if (members.length >= 2) {
        return res.status(409).json({ message: "Este casal já tem 2 membros" });
      }
      await storage.addCoupleMember({ coupleId: couple.id, userId: authenticatedUserId });
      const updatedMembers = await storage.getCoupleMembers(couple.id);
      res.json({ ...couple, members: updatedMembers });
    } catch (error) {
      console.error("Join couple error:", error);
      res.status(500).json({ message: "Failed to join couple" });
    }
  });

  app.get("/api/couples/me", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const couple = await storage.getCoupleByUserId(authenticatedUserId);
      if (!couple) return res.json(null);
      const members = await storage.getCoupleMembers(couple.id);
      const memberUsers = await Promise.all(members.map((m) => storage.getUser(m.userId)));
      res.json({
        ...couple,
        members: memberUsers
          .filter((u): u is NonNullable<typeof u> => !!u)
          .map((u) => ({ id: u.id, name: u.name, username: u.username, profilePhoto: u.profilePhoto || null })),
      });
    } catch (error) {
      console.error("Get couple error:", error);
      res.status(500).json({ message: "Failed to fetch couple" });
    }
  });

  app.get("/api/couples/:id/messages", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      const messages = await storage.getCoupleMessages(req.params.id);
      // Buscar as mensagens = elas foram entregues neste aparelho.
      storage.markCoupleMessagesDelivered(req.params.id, authenticatedUserId).catch(() => {});
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Marca as mensagens do parceiro como lidas (chat aberto no aparelho dele).
  app.post("/api/couples/:id/messages/read", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      await storage.markCoupleMessagesRead(req.params.id, authenticatedUserId);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark messages as read" });
    }
  });

  // Reagir a uma mensagem com emoji (um emoji por usuário por mensagem;
  // tocar no mesmo emoji de novo remove a reação).
  const ALLOWED_REACTION_EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🙏", "🔥", "🥰"];
  app.post("/api/couples/:id/messages/:messageId/reactions", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      const emoji = typeof req.body?.emoji === "string" ? req.body.emoji : "";
      if (!ALLOWED_REACTION_EMOJIS.includes(emoji)) {
        return res.status(400).json({ message: "Emoji de reação inválido" });
      }
      const message = await storage.getCoupleMessageById(req.params.messageId);
      if (!message || message.coupleId !== req.params.id) {
        return res.status(404).json({ message: "Mensagem não encontrada" });
      }
      const updated = await storage.toggleCoupleMessageReaction(req.params.messageId, authenticatedUserId, emoji);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to react to message" });
    }
  });

  // "Digitando..." — estado em memória no servidor, com expiração curta.
  // Sem WebSocket: o front avisa que está digitando e consulta a cada 3 s.
  const typingByCouple = new Map<string, Map<string, number>>();
  const TYPING_TTL_MS = 5000;
  app.post("/api/couples/:id/typing", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      let members = typingByCouple.get(req.params.id);
      if (!members) {
        members = new Map();
        typingByCouple.set(req.params.id, members);
      }
      members.set(authenticatedUserId, Date.now());
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to update typing status" });
    }
  });
  app.get("/api/couples/:id/typing", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      const members = typingByCouple.get(req.params.id);
      const now = Date.now();
      const typingUserIds = members
        ? Array.from(members.entries())
            .filter(([userId, at]) => userId !== authenticatedUserId && now - at <= TYPING_TTL_MS)
            .map(([userId]) => userId)
        : [];
      const typingUsers = (
        await Promise.all(typingUserIds.map((id) => storage.getUser(id)))
      )
        .filter((u): u is NonNullable<typeof u> => !!u)
        .map((u) => ({ id: u.id, name: u.name }));
      res.json(typingUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch typing status" });
    }
  });

  // Limites reais do chat (sem armazenamento externo pago):
  // foto em base64 no máximo ~5 MB; figurinha ~2 MB; áudio sem limite de
  // tempo — até 50 MB em base64 (~37 MB de áudio Opus, horas de gravação).
  // O limite do express.json (50mb) acompanha esse teto.
  const MAX_MEDIA_BASE64_CHARS = 2_800_000;
  const MAX_IMAGE_BASE64_CHARS = 6_700_000;
  const MAX_AUDIO_BASE64_CHARS = 50_000_000;
  const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png"];
  const ALLOWED_STICKER_MIMES = ["image/png", "image/webp", "image/jpeg"];
  const ALLOWED_AUDIO_MIMES = ["audio/webm", "audio/webm;codecs=opus", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/x-m4a"];
  // Stickers permitidos — mesmo pack do front (client/src/lib/stickers.ts)
  const ALLOWED_STICKERS = ["❤️", "😘", "🥰", "😍", "💋", "🌹", "🧸", "🎉", "😂", "🔥", "👍", "✨"];

  app.post("/api/couples/:id/messages", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const messageType = typeof req.body?.messageType === "string" ? req.body.messageType : "text";
      if (!["text", "image", "audio", "sticker"].includes(messageType)) {
        return res.status(400).json({ message: "Tipo de mensagem inválido" });
      }
      const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";
      const mediaData = typeof req.body?.mediaData === "string" ? req.body.mediaData : null;
      const mediaMime = typeof req.body?.mediaMime === "string" ? req.body.mediaMime : null;
      const replyToId = typeof req.body?.replyToId === "string" && req.body.replyToId ? req.body.replyToId : null;
      const durationSeconds =
        typeof req.body?.durationSeconds === "number" && Number.isFinite(req.body.durationSeconds)
          ? Math.max(0, Math.floor(req.body.durationSeconds))
          : null;

      if (messageType === "text") {
        if (content.length < 1 || content.length > 1000) {
          return res.status(400).json({ message: "Mensagem de texto deve ter entre 1 e 1000 caracteres" });
        }
      }
      if (messageType === "sticker") {
        // Sticker do pack embutido (código emoji) OU figurinha importada
        // ("custom" + imagem em base64 nos campos de mídia).
        if (content === "custom") {
          if (!mediaData || !mediaMime || !ALLOWED_STICKER_MIMES.includes(mediaMime)) {
            return res.status(400).json({ message: "Figurinha inválida: envie PNG, WebP ou JPEG" });
          }
          if (mediaData.length > MAX_MEDIA_BASE64_CHARS) {
            return res.status(413).json({ message: "Figurinha muito grande (máximo ~2 MB)" });
          }
        } else if (!ALLOWED_STICKERS.includes(content)) {
          return res.status(400).json({ message: "Sticker inválido" });
        }
      }
      if (messageType === "image") {
        if (content.length > 200) {
          return res.status(400).json({ message: "Legenda da foto deve ter no máximo 200 caracteres" });
        }
        if (!mediaData || !mediaMime || !ALLOWED_IMAGE_MIMES.includes(mediaMime)) {
          return res.status(400).json({ message: "Foto inválida: envie JPEG ou PNG" });
        }
        if (mediaData.length > MAX_IMAGE_BASE64_CHARS) {
          return res.status(413).json({ message: "Foto muito grande (máximo ~5 MB)" });
        }
      }
      if (messageType === "audio") {
        if (!mediaData || !mediaMime || !ALLOWED_AUDIO_MIMES.includes(mediaMime)) {
          return res.status(400).json({ message: "Áudio inválido: envie WebM/Opus" });
        }
        // Sem limite de tempo: o teto é só o tamanho (50 MB em base64,
        // o equivalente a horas de áudio em Opus).
        if (mediaData.length > MAX_AUDIO_BASE64_CHARS) {
          return res.status(413).json({ message: "Áudio muito grande (máximo ~50 MB)" });
        }
      }

      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      if (replyToId) {
        const replied = await storage.getCoupleMessageById(replyToId);
        if (!replied || replied.coupleId !== req.params.id) {
          return res.status(400).json({ message: "Mensagem respondida inválida" });
        }
      }
      const message = await storage.createCoupleMessage({
        coupleId: req.params.id,
        senderId: authenticatedUserId,
        content,
        messageType: messageType as "text" | "image" | "audio" | "sticker",
        mediaData:
          messageType === "image" || messageType === "audio" || (messageType === "sticker" && content === "custom")
            ? mediaData
            : null,
        mediaMime:
          messageType === "image" || messageType === "audio" || (messageType === "sticker" && content === "custom")
            ? mediaMime
            : null,
        replyToId,
        durationSeconds: messageType === "audio" ? durationSeconds : null,
      });
      res.status(201).json(message);
    } catch (error) {
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Figurinhas importadas do casal (só membros; a figurinha importada
  // aparece no picker dos dois). O usuário traz o arquivo dele — não
  // copiamos pacotes proprietários de outros apps.
  app.get("/api/couples/:id/stickers", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      const stickers = await storage.getCustomStickersByCoupleId(req.params.id);
      res.json(stickers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stickers" });
    }
  });

  app.post("/api/couples/:id/stickers", authenticateToken, async (req, res) => {
    try {
      const authenticatedUserId = (req as any).userId;
      const isMember = await storage.isCoupleMember(req.params.id, authenticatedUserId);
      if (!isMember) return res.status(403).json({ message: "Acesso negado: você não faz parte deste casal" });
      const imageData = typeof req.body?.imageData === "string" ? req.body.imageData : "";
      const mime = typeof req.body?.mime === "string" ? req.body.mime : "";
      const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 50) : null;
      if (!imageData || !ALLOWED_STICKER_MIMES.includes(mime)) {
        return res.status(400).json({ message: "Figurinha inválida: envie PNG, WebP ou JPEG" });
      }
      if (imageData.length > MAX_MEDIA_BASE64_CHARS) {
        return res.status(413).json({ message: "Figurinha muito grande (máximo ~2 MB)" });
      }
      const sticker = await storage.createCustomSticker({
        coupleId: req.params.id,
        createdBy: authenticatedUserId,
        name,
        imageData,
        mime,
      });
      res.status(201).json(sticker);
    } catch (error) {
      res.status(500).json({ message: "Failed to save sticker" });
    }
  });

  // E-mail do perfil (usado pela recuperação de senha). Cria o perfil
  // se ele não existir.
  app.get("/api/users/:id/profile", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const profile = await storage.getUserProfile(req.params.id);
      res.json({ email: profile?.email ?? null });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put("/api/users/:id/profile", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const userId = req.params.id;
      if (userId !== (req as any).userId) {
        return res.status(403).json({ message: "Acesso negado: você só pode alterar o seu próprio perfil" });
      }
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "E-mail inválido" });
      }
      const existing = await storage.getUserProfile(userId);
      const profile = existing
        ? await storage.updateUserProfile(userId, { email: email || null })
        : await storage.createUserProfile({ userId, email: email || null, points: 0, level: 1 });
      res.json({ email: profile.email });
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Foto de perfil (coluna profile_photo em users). Data URL de imagem
  // (JPEG/PNG/WebP comprimida no front, ~512px); vazia/null = remover.
  // Precisa da migração 0002 aplicada no banco; sem ela o front mantém
  // a foto só no aparelho e tenta sincronizar de novo depois.
  app.get("/api/users/:id/photo", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      res.json({ profilePhoto: user?.profilePhoto || null });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch profile photo" });
    }
  });

  app.put("/api/users/:id/photo", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const userId = req.params.id;
      if (userId !== (req as any).userId) {
        return res.status(403).json({ message: "Acesso negado: você só pode alterar a sua própria foto" });
      }
      const photo = req.body?.profilePhoto;
      if (photo !== null && photo !== "" && (typeof photo !== "string" || photo.length > 1_000_000 || !/^data:image\/(jpeg|png|webp);base64,/.test(photo))) {
        return res.status(400).json({ message: "Foto inválida: envie uma imagem JPEG/PNG/WebP de até ~700 KB" });
      }
      await storage.updateUserPhoto(userId, photo || "");
      res.json({ profilePhoto: photo || null });
    } catch (error) {
      console.error("Update profile photo error:", error);
      res.status(500).json({ message: "Failed to update profile photo" });
    }
  });

  // Transações recorrentes (protegidas)
  app.get("/api/recurring-transactions", authenticateToken, async (req, res) => {
    try {
      const list = await storage.getRecurringByUserId((req as any).userId);
      res.json(list);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recurring transactions" });
    }
  });

  app.post("/api/recurring-transactions", authenticateToken, async (req, res) => {
    try {
      // O JSON traz nextDue como string ISO; o schema do drizzle exige Date.
      const nextDue =
        typeof req.body?.nextDue === "string" ? new Date(req.body.nextDue) : req.body?.nextDue;
      const validatedData = insertRecurringTransactionSchema.parse({
        ...req.body,
        nextDue,
        userId: (req as any).userId,
      });
      const item = await storage.createRecurring(validatedData);
      res.status(201).json(item);
    } catch (error) {
      res.status(400).json({ message: "Invalid recurring transaction data", error });
    }
  });

  app.put("/api/recurring-transactions/:id", authenticateToken, async (req, res) => {
    try {
      const existing = await storage.getRecurringById(req.params.id);
      if (!existing || existing.userId !== (req as any).userId) {
        return res.status(403).json({ message: "Acesso negado: recorrência não encontrada ou não pertence a você" });
      }
      const { userId, id, createdAt, ...allowedUpdates } = req.body ?? {};
      if (typeof allowedUpdates.nextDue === "string") {
        allowedUpdates.nextDue = new Date(allowedUpdates.nextDue);
      }
      const updated = await storage.updateRecurring(req.params.id, allowedUpdates);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update recurring transaction" });
    }
  });

  app.delete("/api/recurring-transactions/:id", authenticateToken, async (req, res) => {
    try {
      const existing = await storage.getRecurringById(req.params.id);
      if (!existing || existing.userId !== (req as any).userId) {
        return res.status(403).json({ message: "Acesso negado: recorrência não encontrada ou não pertence a você" });
      }
      await storage.deleteRecurring(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete recurring transaction" });
    }
  });

  // Processa as recorrências vencidas agora (também acontece ao listar
  // as transações). Retorna quantas transações foram criadas.
  app.post("/api/recurring-transactions/process", authenticateToken, async (req, res) => {
    try {
      const created = await storage.processRecurringDue((req as any).userId);
      res.json({ created });
    } catch (error) {
      res.status(500).json({ message: "Failed to process recurring transactions" });
    }
  });

  // Pedidos de aprovação de gastos (protegidos)
  app.get("/api/expense-approvals", authenticateToken, async (req, res) => {
    try {
      const list = await storage.getExpenseApprovalsForUser((req as any).userId);
      res.json(list);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch expense approvals" });
    }
  });

  app.post("/api/expense-approvals/:id/approve", authenticateToken, async (req, res) => {
    try {
      const userId = (req as any).userId as string;
      const approval = await storage.getExpenseApprovalById(req.params.id);
      if (!approval) return res.status(404).json({ message: "Pedido não encontrado" });
      if (approval.status !== "pending") {
        return res.status(409).json({ message: "Este pedido já foi decidido" });
      }
      // Só o parceiro aprovador (ou o outro membro do casal) pode aprovar.
      const isApprover = approval.approverId === userId;
      const isCouplePartner = approval.coupleId
        ? await storage.isCoupleMember(approval.coupleId, userId)
        : false;
      if (!isApprover && !(isCouplePartner && approval.requesterId !== userId)) {
        return res.status(403).json({ message: "Acesso negado: só o parceiro pode aprovar este gasto" });
      }
      const updated = await storage.updateExpenseApprovalStatus(req.params.id, "approved");
      // Aprovado = a transação real é criada agora.
      const transaction = await storage.createTransaction({
        userId: approval.requesterId,
        amount: approval.amount,
        description: approval.description,
        category: approval.category,
        type: approval.type,
        person: approval.person,
      });
      res.json({ approval: updated, transaction });
    } catch (error) {
      console.error("Approve expense error:", error);
      res.status(500).json({ message: "Failed to approve expense" });
    }
  });

  app.post("/api/expense-approvals/:id/reject", authenticateToken, async (req, res) => {
    try {
      const userId = (req as any).userId as string;
      const approval = await storage.getExpenseApprovalById(req.params.id);
      if (!approval) return res.status(404).json({ message: "Pedido não encontrado" });
      if (approval.status !== "pending") {
        return res.status(409).json({ message: "Este pedido já foi decidido" });
      }
      const isApprover = approval.approverId === userId;
      const isCouplePartner = approval.coupleId
        ? await storage.isCoupleMember(approval.coupleId, userId)
        : false;
      if (!isApprover && !(isCouplePartner && approval.requesterId !== userId)) {
        return res.status(403).json({ message: "Acesso negado: só o parceiro pode rejeitar este gasto" });
      }
      const updated = await storage.updateExpenseApprovalStatus(req.params.id, "rejected");
      res.json({ approval: updated });
    } catch (error) {
      console.error("Reject expense error:", error);
      res.status(500).json({ message: "Failed to reject expense" });
    }
  });

  // Financial summary endpoints (protegido)
  app.get("/api/financial-summary/:userId", authenticateToken, validateUserAccess, async (req, res) => {
    try {
      const summary = await storage.getFinancialSummary(req.params.userId);
      res.json(summary);
    } catch (error) {
      console.error("Financial summary error:", error);
      res.status(500).json({ message: "Failed to fetch financial summary" });
    }
  });

  // IA LOCAL (sem chave, sem LLM externo, sem enviar nada para fora).
  // O motor de intenções roda no servidor com os dados reais do usuário.
  async function buildLocalAiContext(userId: string): Promise<LocalAiContext> {
    const user = await storage.getUser(userId);
    const couple = await storage.getCoupleByUserId(userId);
    const messages = couple ? await storage.getCoupleMessages(couple.id) : [];
    const [summary, transactions, goals, recurring, approvals, insights] = await Promise.all([
      storage.getFinancialSummary(userId),
      storage.getTransactionsByUserId(userId),
      storage.getGoalsByUserId(userId),
      storage.getRecurringByUserId(userId),
      storage.getExpenseApprovalsForUser(userId),
      storage.getAiInsightsByUserId(userId),
    ]);
    return {
      userName: user?.name ?? "você",
      coupleName: couple?.coupleName ?? null,
      hasCouple: !!couple,
      summary,
      transactions,
      goals,
      recurring,
      approvals,
      insights,
      unreadMessages: messages
        .filter((m) => m.senderId !== userId && m.status !== "read")
        .map((m) => ({ senderName: m.senderName, content: m.content, messageType: m.messageType, createdAt: m.createdAt })),
    };
  }

  // Pergunta à IA local: responde com os dados reais do usuário.
  app.post("/api/ai/local/ask", authenticateToken, async (req, res) => {
    try {
      const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
      if (!question || question.length > 1000) {
        return res.status(400).json({ message: "Pergunta deve ter entre 1 e 1000 caracteres" });
      }
      const ctx = await buildLocalAiContext((req as any).userId);
      res.json(answerLocalAi(question, ctx));
    } catch (error) {
      console.error("Local AI ask error:", error);
      res.status(500).json({ message: "Failed to answer with local AI" });
    }
  });

  // Executa uma ação sugerida pela IA local (criar meta, gerar insights
  // ou processar recorrências vencidas). Nada é executado sem o usuário
  // tocar no botão da ação.
  app.post("/api/ai/local/act", authenticateToken, async (req, res) => {
    try {
      const userId = (req as any).userId as string;
      const action = typeof req.body?.action === "string" ? req.body.action : "";
      const payload = (req.body?.payload ?? {}) as Record<string, unknown>;
      if (action === "create_goal") {
        const name = typeof payload.name === "string" ? payload.name.trim() : "";
        const targetRaw = payload.targetAmount;
        const target = typeof targetRaw === "string" ? parseFloat(targetRaw) : typeof targetRaw === "number" ? targetRaw : NaN;
        if (name.length < 2 || name.length > 100 || !Number.isFinite(target) || target <= 0) {
          return res.status(400).json({ message: "Meta inválida: informe um nome e um valor maior que zero" });
        }
        const goal = await storage.createGoal({ userId, name, targetAmount: String(Math.round(target)) });
        return res.json({ ok: true, action, goal });
      }
      if (action === "generate_insights") {
        const insights = await storage.generateAiInsights(userId);
        return res.json({ ok: true, action, insights, count: insights.length });
      }
      if (action === "process_recurring") {
        const created = await storage.processRecurringDue(userId);
        return res.json({ ok: true, action, created });
      }
      return res.status(400).json({ message: "Ação inválida" });
    } catch (error) {
      console.error("Local AI action error:", error);
      res.status(500).json({ message: "Failed to run local AI action" });
    }
  });

  // Insights da IA local (protegido, só os seus).
  app.get("/api/ai/insights", authenticateToken, async (req, res) => {
    try {
      res.json(await storage.getAiInsightsByUserId((req as any).userId));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch AI insights" });
    }
  });

  app.post("/api/ai/insights/generate", authenticateToken, async (req, res) => {
    try {
      const insights = await storage.generateAiInsights((req as any).userId);
      res.json(insights);
    } catch (error) {
      console.error("Generate insights error:", error);
      res.status(500).json({ message: "Failed to generate AI insights" });
    }
  });

  app.post("/api/ai/insights/:id/read", authenticateToken, async (req, res) => {
    try {
      const userId = (req as any).userId as string;
      const insights = await storage.getAiInsightsByUserId(userId);
      const insight = insights.find((i) => i.id === req.params.id);
      if (!insight) return res.status(404).json({ message: "Insight não encontrado" });
      await storage.markAiInsightAsRead(req.params.id);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark insight as read" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
