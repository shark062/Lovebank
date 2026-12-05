import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { isEmailConfigured, sendPasswordResetEmail } from "./mailer";
import { 
  loginSchema, 
  registerSchema, 
  type LoginData, 
  type RegisterData,
  type AuthResponse 
} from "@shared/schema";

// Em produção os segredos são obrigatórios via env. Em dev, usa fallback
// apenas com aviso — nunca commitar segredos reais.
if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET)) {
  throw new Error("JWT_SECRET e JWT_REFRESH_SECRET devem estar definidos em produção (veja .env.example)");
}
if (process.env.NODE_ENV !== "production" && (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET)) {
  console.warn("[auth] Aviso: usando segredo JWT padrão de desenvolvimento. Defina JWT_SECRET e JWT_REFRESH_SECRET em produção.");
}
const JWT_SECRET = process.env.JWT_SECRET || "lovebank-dev-secret-only";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "lovebank-dev-refresh-secret-only";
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

  // Atualizar último login no perfil (cria o perfil se não existir,
  // ex.: usuário criado antes do perfil estendido — sem isso o
  // authenticateToken bloquearia o login com 403)
  const existingProfile = await storage.getUserProfile(user.id);
  if (existingProfile) {
    await storage.updateUserProfile(user.id, {
      lastLoginAt: new Date(),
    });
  } else {
    await storage.createUserProfile({
      userId: user.id,
      email: null,
      points: 0,
      level: 1,
    });
  }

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

// Troca de senha (usuário logado): verifica a senha atual, salva o hash
// da nova e invalida todas as outras sessões (a atual continua válida).
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  currentToken: string,
): Promise<{ ok: boolean; message?: string }> {
  const user = await storage.getUser(userId);
  if (!user) return { ok: false, message: "Usuário não encontrado" };
  const isCurrentValid = await verifyPassword(currentPassword, user.password);
  if (!isCurrentValid) return { ok: false, message: "Senha atual incorreta" };
  if (newPassword.length < 6) return { ok: false, message: "A nova senha deve ter pelo menos 6 caracteres" };
  if (newPassword === currentPassword) return { ok: false, message: "A nova senha deve ser diferente da atual" };
  const hashed = await hashPassword(newPassword);
  await storage.updateUserPassword(userId, hashed);
  await storage.deactivateSessionsExcept(userId, currentToken);
  return { ok: true };
}

// Token de recuperação: 32 bytes aleatórios; no banco fica só o hash
// SHA-256 (o token em texto claro só existe no link do e-mail).
export function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// "Esqueci a senha": gera o token e, se o SMTP estiver configurado e o
// usuário tiver e-mail cadastrado no perfil, envia o link. A resposta é
// sempre genérica — não revela se o usuário existe, se tem e-mail ou se
// o envio aconteceu. Retorna { sent } só para uso interno (logs).
export async function requestPasswordReset(
  username: string,
  appUrl: string,
): Promise<{ sent: boolean }> {
  const user = await storage.getUserByUsername(username);
  if (!user) return { sent: false };
  const profile = await storage.getUserProfile(user.id);
  const email = profile?.email?.trim();
  if (!email || !isEmailConfigured()) return { sent: false };
  const token = crypto.randomBytes(32).toString("hex");
  await storage.createPasswordReset({
    userId: user.id,
    tokenHash: hashResetToken(token),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hora
  });
  const resetUrl = `${appUrl.replace(/\/$/, "")}/reset-password?token=${token}`;
  try {
    await sendPasswordResetEmail(email, resetUrl, user.name);
    return { sent: true };
  } catch (error) {
    console.error("Password reset email error:", error);
    return { sent: false };
  }
}

// Redefinição com o token do link: valida hash, expiração e uso único,
// troca a senha e invalida todas as sessões.
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ ok: boolean; message?: string }> {
  if (newPassword.length < 6) return { ok: false, message: "A nova senha deve ter pelo menos 6 caracteres" };
  const reset = await storage.getPasswordResetByTokenHash(hashResetToken(token));
  if (!reset) return { ok: false, message: "Link de recuperação inválido ou expirado" };
  if (reset.usedAt) return { ok: false, message: "Este link já foi usado" };
  if (reset.expiresAt < new Date()) return { ok: false, message: "Link de recuperação expirado" };
  const hashed = await hashPassword(newPassword);
  await storage.updateUserPassword(reset.userId, hashed);
  await storage.markPasswordResetUsed(reset.id);
  await storage.deactivateAllSessions(reset.userId);
  return { ok: true };
}