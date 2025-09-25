import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { 
  loginSchema, 
  registerSchema, 
  type LoginData, 
  type RegisterData,
  type AuthResponse 
} from "@shared/schema";

const JWT_SECRET = process.env.JWT_SECRET || "lovebank-super-secret-key-change-in-production";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "lovebank-refresh-secret-key";
const JWT_EXPIRES_IN = "15m"; // Token principal expira em 15 minutos
const REFRESH_EXPIRES_IN = "7d"; // Refresh token expira em 7 dias

// Hash password
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

// Generate JWT tokens
export function generateTokens(userId: string): { accessToken: string; refreshToken: string } {
  const accessToken = jwt.sign(
    { userId, type: "access" },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { userId, type: "refresh" },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
}

// Verify JWT token
export function verifyAccessToken(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded.type !== "access") return null;
    return { userId: decoded.userId };
  } catch (error) {
    return null;
  }
}

// Verify refresh token
export function verifyRefreshToken(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as any;
    if (decoded.type !== "refresh") return null;
    return { userId: decoded.userId };
  } catch (error) {
    return null;
  }
}

// Auth middleware
export async function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token de acesso obrigatório" });
  }

  const decoded = verifyAccessToken(token);
  if (!decoded) {
    return res.status(403).json({ message: "Token inválido ou expirado" });
  }

  // Verificar se a sessão ainda está ativa
  const session = await storage.getSessionByToken(token);
  if (!session || !session.isActive) {
    return res.status(403).json({ message: "Sessão inválida ou expirada" });
  }

  // Verificar se o usuário ainda existe
  const user = await storage.getUser(decoded.userId);
  const profile = await storage.getUserProfile(decoded.userId);
  if (!user || !profile || !profile.isActive) {
    return res.status(403).json({ message: "Usuário não encontrado ou inativo" });
  }

  (req as any).userId = decoded.userId;
  next();
}

// Middleware para validar se o userId do parâmetro corresponde ao usuário autenticado
export function validateUserAccess(req: Request, res: Response, next: NextFunction) {
  const authenticatedUserId = (req as any).userId;
  const requestedUserId = req.params.userId || req.body.userId;

  if (requestedUserId && requestedUserId !== authenticatedUserId) {
    return res.status(403).json({ message: "Acesso negado: você só pode acessar seus próprios dados" });
  }

  next();
}

// Login function
export async function loginUser(loginData: LoginData): Promise<AuthResponse | null> {
  const user = await storage.getUserByUsername(loginData.username);
  if (!user) {
    return null;
  }

  const isPasswordValid = await verifyPassword(loginData.password, user.password);
  if (!isPasswordValid) {
    return null;
  }

  // Gerar tokens
  const { accessToken, refreshToken } = generateTokens(user.id);

  // Atualizar último login no perfil
  await storage.updateUserProfile(user.id, { 
    lastLoginAt: new Date() 
  });

  // Criar sessão
  await storage.createSession({
    userId: user.id,
    token: accessToken,
    refreshToken,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutos
    deviceInfo: "Web Browser",
    ipAddress: "127.0.0.1"
  });

  // Remover senha da resposta
  const { password, ...userWithoutPassword } = user;

  return {
    user: userWithoutPassword,
    token: accessToken,
    refreshToken,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
  };
}

// Register function
export async function registerUser(registerData: RegisterData): Promise<AuthResponse | null> {
  // Verificar se usuário já existe
  const existingUser = await storage.getUserByUsername(registerData.username);
  if (existingUser) {
    throw new Error("Usuário já existe");
  }

  // Hash da senha
  const hashedPassword = await hashPassword(registerData.password);

  // Criar usuário
  const newUser = await storage.createUser({
    username: registerData.username,
    password: hashedPassword,
    name: registerData.name,
    partnerName: registerData.partnerName || null,
    theme: registerData.theme || "default"
  });

  // Criar perfil estendido
  await storage.createUserProfile({
    userId: newUser.id,
    email: null,
    points: 100, // Pontos de boas-vindas
    level: 1
  });

  // Gerar tokens
  const { accessToken, refreshToken } = generateTokens(newUser.id);

  // Criar sessão
  await storage.createSession({
    userId: newUser.id,
    token: accessToken,
    refreshToken,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    deviceInfo: "Web Browser",
    ipAddress: "127.0.0.1"
  });

  // Primeira conquista
  await storage.createAchievement({
    userId: newUser.id,
    type: "first_transaction",
    name: "Bem-vindo ao Lovebank! 💕",
    description: "Sua jornada financeira romântica começou!",
    points: 100
  });

  // Remover senha da resposta
  const { password, ...userWithoutPassword } = newUser;

  return {
    user: userWithoutPassword,
    token: accessToken,
    refreshToken,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
  };
}

// Refresh token function
export async function refreshUserToken(refreshToken: string): Promise<{ accessToken: string } | null> {
  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    return null;
  }

  // Verificar se a sessão existe e está ativa
  const session = await storage.getSessionByRefreshToken(refreshToken);
  if (!session || !session.isActive) {
    return null;
  }

  // Gerar novo access token
  const { accessToken } = generateTokens(decoded.userId);

  // Atualizar sessão
  await storage.updateSession(session.id, {
    token: accessToken,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000)
  });

  return { accessToken };
}