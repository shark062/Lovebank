
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Heart, User, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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

      localStorage.setItem("authToken", result.token);
      localStorage.setItem("refreshToken", result.refreshToken);
      localStorage.setItem("user", JSON.stringify(result.user));

      toast({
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

      localStorage.setItem("authToken", result.token);
      localStorage.setItem("refreshToken", result.refreshToken);
      localStorage.setItem("user", JSON.stringify(result.user));

      toast({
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-500 via-purple-600 to-purple-800 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-pink-400/30 via-transparent to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-purple-400/20 via-transparent to-transparent" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="w-full max-w-sm mx-4"
      >
        {/* Main Container */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent rounded-3xl" />
          
          <div className="relative z-10">
            {/* Logo */}
            <motion.div
              className="flex justify-center mb-6"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, duration: 0.6, type: "spring" }}
            >
              <div className="w-20 h-20 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full flex items-center justify-center shadow-2xl">
                <Heart className="w-10 h-10 text-white" fill="currentColor" />
              </div>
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
                Sua jornada financeira romântica 💕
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
                      className="pl-12 h-14 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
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
                      className="pl-12 pr-12 h-14 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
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

                  {/* Login Button */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-14 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border-0"
                      data-testid="button-submit-login"
                    >
                      {isLoading ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                        />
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
                      className="pl-12 h-12 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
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
                      className="pl-12 h-12 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
                      data-testid="input-partner-name"
                    />
                  </div>

                  {/* Username Input */}
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...registerForm.register("username")}
                      placeholder="Escolha um usuário"
                      className="pl-12 h-12 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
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
                      className="pl-12 pr-12 h-12 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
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
                      className="pl-12 h-12 bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-2xl backdrop-blur-sm focus:bg-white/30 transition-all duration-300"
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
                      className="w-full h-14 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border-0"
                      data-testid="button-submit-register"
                    >
                      {isLoading ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                        />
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
