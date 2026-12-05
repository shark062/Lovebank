import { useState } from "react";
import { Heart, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

// Página pública aberta pelo link do e-mail de recuperação:
// /reset-password?token=... — o token nunca aparece em log nem é
// mostrado em outro lugar; ele só é enviado de volta ao servidor.
export default function ResetPasswordPage() {
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("A confirmação não é igual à nova senha.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await api.resetPassword(token, newPassword);
      setDone(true);
      toast({ title: "Senha redefinida", description: "Agora faça login com a nova senha." });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível redefinir a senha.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{
        background:
          "radial-gradient(1000px 500px at 50% -10%, rgba(37, 99, 235, 0.55) 0%, transparent 60%), radial-gradient(800px 500px at 90% 110%, rgba(14, 165, 233, 0.35) 0%, transparent 55%), linear-gradient(180deg, #0b1e3a 0%, #071224 55%, #040a18 100%)",
      }}
    >
      <div className="w-full max-w-sm mx-4 relative z-10">
        <div className="bg-white/10 backdrop-blur-xl border border-white/25 rounded-[2rem] p-8 shadow-2xl">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full flex items-center justify-center shadow-2xl border-2 border-white/30">
              <Heart className="w-10 h-10 text-white" fill="currentColor" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white text-center mb-2">Redefinir senha</h1>
          <p className="text-white/80 text-sm text-center mb-6">Lovebank — crie uma nova senha para a sua conta.</p>

          {!token ? (
            <p className="text-sm text-pink-300 text-center">
              Link inválido: falta o token de recuperação. Peça um novo link na tela de login.
            </p>
          ) : done ? (
            <div className="text-center space-y-4">
              <p className="text-sm text-white/85">
                Senha redefinida com sucesso! Todas as outras sessões foram encerradas.
              </p>
              <Button
                className="w-full h-12 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-2xl"
                onClick={() => (window.location.href = "/auth")}
              >
                Ir para o login
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nova senha (mín. 6 caracteres)"
                  className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl"
                  data-testid="input-reset-password"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirme a nova senha"
                  className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 rounded-2xl"
                  data-testid="input-reset-confirm-password"
                />
              </div>
              {error && <p className="text-sm text-pink-300" data-testid="text-reset-error">{error}</p>}
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-2xl"
                data-testid="button-reset-password"
              >
                {isLoading ? "Redefinindo…" : "Redefinir senha"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
