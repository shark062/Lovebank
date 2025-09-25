import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTransactionSchema, insertGoalSchema, insertSharedExpenseSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Transactions endpoints
  app.get("/api/transactions/:userId", async (req, res) => {
    try {
      const transactions = await storage.getTransactionsByUserId(req.params.userId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const validatedData = insertTransactionSchema.parse(req.body);
      const transaction = await storage.createTransaction(validatedData);
      res.status(201).json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid transaction data", error });
    }
  });

  app.delete("/api/transactions/:id", async (req, res) => {
    try {
      await storage.deleteTransaction(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete transaction" });
    }
  });

  // Goals endpoints
  app.get("/api/goals/:userId", async (req, res) => {
    try {
      const goals = await storage.getGoalsByUserId(req.params.userId);
      res.json(goals);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post("/api/goals", async (req, res) => {
    try {
      const validatedData = insertGoalSchema.parse(req.body);
      const goal = await storage.createGoal(validatedData);
      res.status(201).json(goal);
    } catch (error) {
      res.status(400).json({ message: "Invalid goal data", error });
    }
  });

  app.put("/api/goals/:id", async (req, res) => {
    try {
      const updatedGoal = await storage.updateGoal(req.params.id, req.body);
      res.json(updatedGoal);
    } catch (error) {
      res.status(500).json({ message: "Failed to update goal" });
    }
  });

  // User settings endpoints
  app.put("/api/users/:id/settings", async (req, res) => {
    try {
      const updatedUser = await storage.updateUserSettings(req.params.id, req.body);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user settings" });
    }
  });

  // Delete user account
  app.delete("/api/users/:id", async (req, res) => {
    try {
      await storage.deleteUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user account" });
    }
  });

  // Shared expenses endpoints
  app.get("/api/shared-expenses/:userId", async (req, res) => {
    try {
      const expenses = await storage.getSharedExpensesByUserId(req.params.userId);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shared expenses" });
    }
  });

  app.post("/api/shared-expenses", async (req, res) => {
    try {
      const validatedData = insertSharedExpenseSchema.parse(req.body);
      const expense = await storage.createSharedExpense(validatedData);
      res.status(201).json(expense);
    } catch (error) {
      res.status(400).json({ message: "Invalid shared expense data", error });
    }
  });

  app.delete("/api/shared-expenses/:id", async (req, res) => {
    try {
      await storage.deleteSharedExpense(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete shared expense" });
    }
  });

  // Financial summary endpoints
  app.get("/api/financial-summary/:userId", async (req, res) => {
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
