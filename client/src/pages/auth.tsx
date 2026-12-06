import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Heart, User, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { saveAuthSession } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { EmojiText } from "@/lib/emoji";
import { useAppearance } from "@/hooks/use-appearance";
import { loadDeviceProfilePhoto } from "@/lib/profile-photo";

const loginSchema = z.object({
  username: z.string().min(3, "Usuário deve ter pelo menos 3 caracteres"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

const registerSchema = z.object({
  username: z.string().min(3, "Usuário deve ter pelo menos 3 caracteres"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
  confirmPassword: z.string(),
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  partnerName: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Senhas não coincidem",
  path: ["confirmPassword"],
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotUsername, setForgotUsername] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [isSendingForgot, setIsSendingForgot] = useState(false);
  // null = ainda não verificado; false = SMTP não configurado no servidor.
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/auth/password-reset-configured")
      .then((r) => r.json())
      .then((d) => setEmailConfigured(Boolean(d?.emailConfigured)))
      .catch(() => setEmailConfigured(false));
  }, []);
  const { toast } = useToast();
  // A tela de login segue o tema do usuário (o último usado neste
  // aparelho, guardado no aparelho; depois de logar, o do servidor).
  // Antes o fundo era sempre azul-marinho fixo, com botão e logo sempre
  // rosa/roxo — o tema escolhido não aparecia aqui. No modo claro o
  // fundo do tema pode ser claro demais para o texto branco, então usa
  // o gradiente principal do tema (sempre vivo, com contraste).
  const { mode } = useAppearance();
  const loginBackground =
    mode === "dark" ? "var(--gradient-background)" : "var(--gradient-primary)";
  // Foto de perfil do último usuário deste aparelho (sem login, não há
  // usuário — a foto vem da cópia guardada no aparelho). Com foto, ela
  // aparece no lugar do coração; sem foto, fica o coração de sempre.
  const [loginPhoto] = useState<string | null>(() => loadDeviceProfilePhoto());

  const onForgotPassword = async () => {
    if (!forgotUsername.trim()) {
      toast({ title: "Informe o usuário", description: "Digite o seu nome de usuário para receber o link.", variant: "destructive" });
      return;
    }
    setIsSendingForgot(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: forgotUsername.trim() }),
      });
      const result = await response.json();
      // Resposta genérica do servidor (não revela se o usuário existe).
      setForgotSent(true);
      toast({ title: "Pedido enviado", description: result.message ?? "Se o usuário existir, enviamos o link." });
    } catch {
      toast({ title: "Erro", description: "Não foi possível enviar o pedido. Tente novamente.", variant: "destructive" });
    } finally {
      setIsSendingForgot(false);
    }
  };

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onLogin = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Erro no login");
      }

      // Lembrar de mim: marcado = continua logado ao fechar o navegador;
      // desmarcado = a sessão some ao fechar o navegador.
      saveAuthSession(result, rememberMe);

      toast({
        // O toast deste projeto só aceita string no título/descrição
        // (ToastProps & ReactNode), então aqui o emoji fica nativo.
        title: "🎉 Bem-vindo ao Lovebank!",
        description: `Olá, ${result.user.name}! Login realizado com sucesso`,
      });

      window.location.href = "/";
    } catch (error: any) {
      toast({
        title: "Erro no login",
        description: error.message || "Verifique suas credenciais",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRegister = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Erro no cadastro");
      }

      // Conta recém-criada: mantém logado (como "Lembrar de mim" marcado).
      saveAuthSession(result, true);

      toast({
        // O toast deste projeto só aceita string no título/descrição
        // (ToastProps & ReactNode), então aqui o emoji fica nativo.
        title: "🚀 Conta criada com sucesso!",
        description: `Bem-vindo ${result.user.name}! Sua jornada financeira romântica começou! 🎉`,
      });

      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    } catch (error: any) {
      toast({
        title: "Erro no cadastro",
        description: error.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: loginBackground }}
    >
      {/* Brilho de fundo neutro — acompanha qualquer tema */}
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-white/15 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-5%] w-[400px] h-[300px] rounded-full bg-white/10 blur-[90px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="w-full max-w-sm mx-4 relative z-10"
      >
        {/* Cartão de vidro fosco translúcido */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/25 rounded-[2rem] p-8 shadow-2xl relative overflow-hidden">
          {/* Brilho no topo do vidro */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-white/5 to-transparent rounded-[2rem] pointer-events-none" />
          <div className="absolute top-0 left-8 right-8 h-px bg-white/40 pointer-events-none" />

          <div className="relative z-10">
            {/* Logo */}
            <motion.div
              className="flex justify-center mb-6"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, duration: 0.6, type: "spring" }}
            >
              {loginPhoto ? (
                <img
                  src={loginPhoto}
                  alt="Sua foto de perfil"
                  className="w-20 h-20 rounded-full object-cover shadow-2xl border-2 border-white/30"
                  data-testid="login-profile-photo"
                />
              ) : (
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center shadow-2xl border-2 border-white/30"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  <Heart className="w-10 h-10 text-white drop-shadow-sm" fill="currentColor" />
                </div>
              )}
            </motion.div>

            {/* Title */}
            <motion.div
              className="text-center mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              <h1 className="text-3xl font-bold text-white mb-2">Lovebank</h1>
              <p className="text-white/80 text-sm">
                <EmojiText text="Sua jornada financeira romântica 💕" />
              </p>
            </motion.div>

            <AnimatePresence mode="wait">
              {isLogin ? (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={loginForm.handleSubmit(onLogin)}
                  className="space-y-6"
                >
                  {/* Username Input */}
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...loginForm.register("username")}
                      placeholder="Usuário"
                      className="pl-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-username"
                    />
                    {loginForm.formState.errors.username && (
                      <p className="text-pink-300 text-xs mt-1" data-testid="error-username">
                        {loginForm.formState.errors.username.message}
                      </p>
                    )}
                  </div>

                  {/* Password Input */}
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...loginForm.register("password")}
                      type={showPassword ? "text" : "password"}
                      placeholder="Senha"
                      className="pl-12 pr-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                      data-testid="button-toggle-password"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                    {loginForm.formState.errors.password && (
                      <p className="text-pink-300 text-xs mt-1" data-testid="error-password">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  {/* Lembrar de mim / Esqueci a senha */}
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-white/80 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 accent-pink-500"
                        data-testid="checkbox-remember-me"
                      />
                      Lembrar de mim
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgot((v) => !v)}
                      className="text-sky-300 hover:text-sky-200 font-medium transition-colors"
                      data-testid="button-forgot-password"
                    >
                      Esqueci a senha
                    </button>
                  </div>
                  {showForgot && (
                    <div className="rounded-2xl bg-white/10 border border-white/20 p-3 space-y-3">
                      {emailConfigured === false ? (
                        <p className="text-xs text-white/85 leading-relaxed">
                          A recuperação de senha por e-mail não está configurada no servidor do
                          Lovebank — nenhum e-mail foi enviado. Cadastre o seu e-mail no perfil
                          (Configurações &gt; Perfil do Casal) e peça para configurar o envio, ou
                          troque a senha depois de entrar em outro aparelho logado.
                        </p>
                      ) : forgotSent ? (
                        <p className="text-xs text-white/85 leading-relaxed">
                          Se o usuário existir e houver um e-mail cadastrado no perfil, enviamos
                          um link de recuperação válido por 1 hora. Confira a caixa de entrada
                          (e o spam).
                        </p>
                      ) : (
                        <>
                          <p className="text-xs text-white/85 leading-relaxed">
                            Digite o seu usuário: o link de recuperação vai para o e-mail
                            cadastrado no seu perfil (válido por 1 hora).
                          </p>
                          <Input
                            value={forgotUsername}
                            onChange={(e) => setForgotUsername(e.target.value)}
                            placeholder="Seu usuário"
                            className="h-11 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-xl"
                            data-testid="input-forgot-username"
                          />
                          <Button
                            type="button"
                            onClick={onForgotPassword}
                            disabled={isSendingForgot}
                            className="w-full h-11 bg-white/20 hover:bg-white/30 text-white rounded-xl"
                            data-testid="button-send-reset-link"
                          >
                            {isSendingForgot ? "Enviando…" : "Enviar link de recuperação"}
                          </Button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Login Button */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-14 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover:opacity-90"
                      style={{ background: "var(--gradient-primary)" }}
                      data-testid="button-submit-login"
                    >
                      {isLoading ? (
                        <div className="loading-spinner" />
                      ) : (
                        "Entrar no Lovebank"
                      )}
                    </Button>
                  </motion.div>

                  {/* Switch to Register */}
                  <div className="text-center">
                    <p className="text-white/80 text-sm">
                      Novo por aqui?{" "}
                      <button
                        type="button"
                        onClick={() => setIsLogin(false)}
                        className="text-pink-300 hover:text-pink-200 font-semibold transition-colors"
                        data-testid="button-switch-to-register"
                      >
                        Criar conta
                      </button>
                    </p>
                  </div>
                </motion.form>
              ) : (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={registerForm.handleSubmit(onRegister)}
                  className="space-y-4"
                >
                  {/* Name Input */}
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...registerForm.register("name")}
                      placeholder="Nome completo"
                      className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-name"
                    />
                    {registerForm.formState.errors.name && (
                      <p className="text-pink-300 text-xs mt-1" data-testid="error-name">
                        {registerForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  {/* Partner Name Input */}
                  <div className="relative">
                    <Heart className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...registerForm.register("partnerName")}
                      placeholder="Nome do parceiro(a) (opcional)"
                      className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-partner-name"
                    />
                  </div>

                  {/* Username Input */}
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...registerForm.register("username")}
                      placeholder="Escolha um usuário"
                      className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-register-username"
                    />
                    {registerForm.formState.errors.username && (
                      <p className="text-pink-300 text-xs mt-1" data-testid="error-register-username">
                        {registerForm.formState.errors.username.message}
                      </p>
                    )}
                  </div>

                  {/* Password Input */}
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...registerForm.register("password")}
                      type={showPassword ? "text" : "password"}
                      placeholder="Crie uma senha"
                      className="pl-12 pr-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-register-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                      data-testid="button-register-toggle-password"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                    {registerForm.formState.errors.password && (
                      <p className="text-pink-300 text-xs mt-1" data-testid="error-register-password">
                        {registerForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  {/* Confirm Password Input */}
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...registerForm.register("confirmPassword")}
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirme sua senha"
                      className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all duration-300 shadow-inner"
                      data-testid="input-confirm-password"
                    />
                    {registerForm.formState.errors.confirmPassword && (
                      <p className="text-pink-300 text-xs mt-1" data-testid="error-confirm-password">
                        {registerForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  {/* Register Button */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="pt-2"
                  >
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-14 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover:opacity-90"
                      style={{ background: "var(--gradient-primary)" }}
                      data-testid="button-submit-register"
                    >
                      {isLoading ? (
                        <div className="loading-spinner" />
                      ) : (
                        "Criar conta no Lovebank"
                      )}
                    </Button>
                  </motion.div>

                  {/* Switch to Login */}
                  <div className="text-center">
                    <p className="text-white/80 text-sm">
                      Já tem uma conta?{" "}
                      <button
                        type="button"
                        onClick={() => setIsLogin(true)}
                        className="text-pink-300 hover:text-pink-200 font-semibold transition-colors"
                        data-testid="button-switch-to-login"
                      >
                        Fazer login
                      </button>
                    </p>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}