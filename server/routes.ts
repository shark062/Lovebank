import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTransactionSchema, insertGoalSchema, loginSchema, registerSchema } from "@shared/schema";
import { loginUser, registerUser, refreshUserToken, authenticateToken, validateUserAccess } from "./auth";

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

  // Rotas protegidas por autenticação
  // Transactions endpoints (protegidos)
  app.get("/api/transactions/:userId", authenticateToken, validateUserAccess, async (req, res) => {
    try {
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

  // User settings endpoints (protegidos)
  app.put("/api/users/:id/settings", authenticateToken, validateUserAccess, async (req, res) => {
    const userId = req.params.id;
    if (userId !== (req as any).userId) {
      return res.status(403).json({ message: "Acesso negado: você só pode alterar suas próprias configurações" });
    }
    try {
      const updatedUser = await storage.updateUserSettings(req.params.id, req.body);
      res.json(updatedUser);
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

  const httpServer = createServer(app);
  return httpServer;
}
