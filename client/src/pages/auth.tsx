import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Heart, Sparkles, Shield, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { logout, deleteAccount } from "@/services/auth"; // Assuming these services exist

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

const floatingElements = [
  { icon: Heart, color: "text-pink-400", delay: 0 },
  { icon: Sparkles, color: "text-yellow-400", delay: 1 },
  { icon: Shield, color: "text-blue-400", delay: 2 },
];

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onLogin = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      // Simular autenticação
      await new Promise(resolve => setTimeout(resolve, 1500));
      toast({
        title: "🎉 Bem-vindo ao Lovebank!",
        description: "Login realizado com sucesso",
      });
    } catch (error) {
      toast({
        title: "Erro no login",
        description: "Verifique suas credenciais",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRegister = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      // Simular registro
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast({
        title: "🚀 Conta criada com sucesso!",
        description: "Seja bem-vindo à sua jornada financeira romântica",
      });
      setIsLogin(true);
    } catch (error) {
      toast({
        title: "Erro no cadastro",
        description: "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await logout(); // Chama a função de logout
      toast({
        title: "👋 Até logo!",
        description: "Você saiu da sua conta com sucesso.",
      });
      // Redirecionar ou atualizar o estado da aplicação após logout
    } catch (error) {
      toast({
        title: "Erro ao sair",
        description: "Não foi possível sair da sua conta. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsLoading(true);
    try {
      await deleteAccount(); // Chama a função de exclusão de conta
      toast({
        title: "💔 Conta encerrada.",
        description: "Sua conta foi excluída com sucesso. Sentiremos sua falta!",
      });
      // Redirecionar ou atualizar o estado da aplicação após exclusão
    } catch (error) {
      toast({
        title: "Erro ao encerrar conta",
        description: "Não foi possível excluir sua conta. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Elementos flutuantes animados */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {floatingElements.map((element, index) => (
          <motion.div
            key={index}
            className={`absolute ${element.color}`}
            initial={{ opacity: 0, scale: 0 }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
              x: [0, 100, -100, 0],
              y: [0, -100, 100, 0],
            }}
            transition={{
              duration: 8,
              delay: element.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
          >
            <element.icon size={24} />
          </motion.div>
        ))}
      </div>

      {/* Gradiente de partículas */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-pink-500/20 via-transparent to-transparent" />

      <div className="flex items-center justify-center min-h-screen p-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="w-full max-w-md"
        >
          {/* Logo e título */}
          <motion.div
            className="text-center mb-8"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full mb-4 shadow-2xl">
              <Heart className="w-10 h-10 text-white" fill="currentColor" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-2 bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
              Lovebank
            </h1>
            <p className="text-gray-300 text-sm">
              Sua jornada financeira romântica começa aqui ✨
            </p>
          </motion.div>

          {/* Card principal com glassmorphism */}
          <Card className="backdrop-blur-xl bg-white/10 border border-white/20 shadow-2xl relative overflow-hidden">
            {/* Efeito brilho no hover */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />

            <div className="p-8 relative z-10">
              {/* Toggle Login/Registro */}
              <div className="flex mb-8 bg-black/20 rounded-xl p-1">
                <motion.button
                  onClick={() => setIsLogin(true)}
                  className={cn(
                    "flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300",
                    isLogin
                      ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                      : "text-gray-300 hover:text-white"
                  )}
                  whileTap={{ scale: 0.98 }}
                  data-testid="button-login-tab"
                >
                  Entrar
                </motion.button>
                <motion.button
                  onClick={() => setIsLogin(false)}
                  className={cn(
                    "flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300",
                    !isLogin
                      ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                      : "text-gray-300 hover:text-white"
                  )}
                  whileTap={{ scale: 0.98 }}
                  data-testid="button-register-tab"
                >
                  Cadastrar
                </motion.button>
              </div>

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
                    <div className="space-y-2">
                      <Label htmlFor="username" className="text-gray-200 text-sm font-medium">
                        Usuário
                      </Label>
                      <Input
                        id="username"
                        {...loginForm.register("username")}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 transition-all duration-300"
                        placeholder="Digite seu usuário"
                        data-testid="input-username"
                      />
                      {loginForm.formState.errors.username && (
                        <p className="text-pink-400 text-xs" data-testid="error-username">
                          {loginForm.formState.errors.username.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-gray-200 text-sm font-medium">
                        Senha
                      </Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          {...loginForm.register("password")}
                          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 pr-12 transition-all duration-300"
                          placeholder="Digite sua senha"
                          data-testid="input-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                      {loginForm.formState.errors.password && (
                        <p className="text-pink-400 text-xs" data-testid="error-password">
                          {loginForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 py-6 text-lg font-semibold"
                        data-testid="button-submit-login"
                      >
                        {isLoading ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-6 h-6 border-2 border-white border-t-transparent rounded-full"
                          />
                        ) : (
                          <span className="flex items-center gap-2">
                            Entrar no Lovebank
                            <ArrowRight size={20} />
                          </span>
                        )}
                      </Button>
                    </motion.div>
                  </motion.form>
                ) : (
                  <motion.form
                    key="register"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    onSubmit={registerForm.handleSubmit(onRegister)}
                    className="space-y-6"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-gray-200 text-sm font-medium">
                        Nome completo
                      </Label>
                      <Input
                        id="name"
                        {...registerForm.register("name")}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 transition-all duration-300"
                        placeholder="Seu nome completo"
                        data-testid="input-name"
                      />
                      {registerForm.formState.errors.name && (
                        <p className="text-pink-400 text-xs" data-testid="error-name">
                          {registerForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="partner-name" className="text-gray-200 text-sm font-medium">
                        Nome do parceiro(a) <span className="text-gray-400">(opcional)</span>
                      </Label>
                      <Input
                        id="partner-name"
                        {...registerForm.register("partnerName")}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 transition-all duration-300"
                        placeholder="Nome do seu amor ❤️"
                        data-testid="input-partner-name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-username" className="text-gray-200 text-sm font-medium">
                        Usuário
                      </Label>
                      <Input
                        id="register-username"
                        {...registerForm.register("username")}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 transition-all duration-300"
                        placeholder="Escolha um usuário único"
                        data-testid="input-register-username"
                      />
                      {registerForm.formState.errors.username && (
                        <p className="text-pink-400 text-xs" data-testid="error-register-username">
                          {registerForm.formState.errors.username.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-password" className="text-gray-200 text-sm font-medium">
                        Senha
                      </Label>
                      <div className="relative">
                        <Input
                          id="register-password"
                          type={showPassword ? "text" : "password"}
                          {...registerForm.register("password")}
                          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 pr-12 transition-all duration-300"
                          placeholder="Crie uma senha segura"
                          data-testid="input-register-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                          data-testid="button-register-toggle-password"
                        >
                          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                      {registerForm.formState.errors.password && (
                        <p className="text-pink-400 text-xs" data-testid="error-register-password">
                          {registerForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirm-password" className="text-gray-200 text-sm font-medium">
                        Confirmar senha
                      </Label>
                      <Input
                        id="confirm-password"
                        type={showPassword ? "text" : "password"}
                        {...registerForm.register("confirmPassword")}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:bg-white/20 transition-all duration-300"
                        placeholder="Confirme sua senha"
                        data-testid="input-confirm-password"
                      />
                      {registerForm.formState.errors.confirmPassword && (
                        <p className="text-pink-400 text-xs" data-testid="error-confirm-password">
                          {registerForm.formState.errors.confirmPassword.message}
                        </p>
                      )}
                    </div>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 py-6 text-lg font-semibold"
                        data-testid="button-submit-register"
                      >
                        {isLoading ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-6 h-6 border-2 border-white border-t-transparent rounded-full"
                          />
                        ) : (
                          <span className="flex items-center gap-2">
                            Criar conta no Lovebank
                            <Sparkles size={20} />
                          </span>
                        )}
                      </Button>
                    </motion.div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Botão de Logout e Encerramento de Conta (visível apenas quando logado) */}
              {!isLogin && ( // Este é um placeholder, a lógica real dependeria do estado de autenticação
                <div className="mt-6 flex flex-col gap-3">
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button
                      onClick={handleLogout}
                      disabled={isLoading}
                      className="w-full bg-gray-700 hover:bg-gray-800 text-white shadow-md transition-all duration-300 py-3 text-sm font-medium"
                      data-testid="button-logout"
                    >
                      Sair da conta
                    </Button>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button
                      onClick={handleDeleteAccount}
                      disabled={isLoading}
                      className="w-full bg-red-600 hover:bg-red-700 text-white shadow-md transition-all duration-300 py-3 text-sm font-medium"
                      data-testid="button-delete-account"
                    >
                      Encerrar conta
                    </Button>
                  </motion.div>
                </div>
              )}
            </div>
          </Card>

          {/* Links adicionais */}
          <motion.div
            className="text-center mt-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            <p className="text-gray-400 text-sm">
              {isLogin ? "Novo por aqui?" : "Já tem uma conta?"}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-pink-400 hover:text-pink-300 ml-1 font-medium transition-colors"
                data-testid="button-switch-auth-mode"
              >
                {isLogin ? "Criar conta" : "Fazer login"}
              </button>
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}