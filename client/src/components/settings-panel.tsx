
import { useState, useEffect, useRef } from "react";
import { useAppearance, BACKGROUNDS, FONTS, FONT_SIZES, THEMES } from "@/hooks/use-appearance";
import {
  AI_PROVIDERS,
  clearAiConfig,
  getProvider,
  hasAiKey,
  loadAiConfig,
  saveAiConfig,
  testAiConnection,
  type AiConfig,
  type AiProviderId,
} from "@/lib/ai";
import { compressBackgroundPhoto, notifyCoupleUpdated } from "@/lib/appearance";
import { useProfilePhoto } from "@/lib/profile-photo";
import { isInstallAvailable, onInstallAvailabilityChange, promptInstall } from "@/lib/pwa";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { api, getCurrentUser, saveLocalUser } from "@/lib/api";
import { EmojiText } from "@/lib/emoji";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const appearance = useAppearance();
  const { theme, setTheme, mode, setMode, font, setFont, fontSize, setFontSize, background, setBackground, customPhoto, setCustomPhoto, clearCustomPhoto, coupleName, setCoupleName, resetAppearance } = appearance;
  const { logout } = useAuth();
  const { toast } = useToast();
  const currentUser = getCurrentUser();
  const userKey = currentUser?.id ? `lovebank:settings:${currentUser.id}` : "lovebank:settings:anon";
  const bgPhotoInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingBgPhoto, setIsUploadingBgPhoto] = useState(false);
  const [coupleNameInput, setCoupleNameInput] = useState(coupleName);
  // O painel fica montado e só desliza para fora: sincroniza o campo ao abrir.
  useEffect(() => {
    if (isOpen) setCoupleNameInput(coupleName);
  }, [isOpen, coupleName]);

  // Fecha com Escape. Antes o painel só fechava pelo X — que no modo
  // escuro ficava invisível — e não havia como sair tocando fora dele.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [isGoalsDialogOpen, setIsGoalsDialogOpen] = useState(false);
  const [isRulesDialogOpen, setIsRulesDialogOpen] = useState(false);
  const [isNotificationsDialogOpen, setIsNotificationsDialogOpen] = useState(false);
  const [isSecurityDialogOpen, setIsSecurityDialogOpen] = useState(false);

  // Estados para configurações (persistidos por usuário no localStorage)
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => loadLocal(`${userKey}:notifications`, { enabled: true }).enabled,
  );
  const [emailNotifications, setEmailNotifications] = useState(
    () => loadLocal(`${userKey}:notifications`, { email: true }).email,
  );
  const [pushNotifications, setPushNotifications] = useState(
    () => loadLocal(`${userKey}:notifications`, { push: true }).push,
  );
  const [weeklyReports, setWeeklyReports] = useState(
    () => loadLocal(`${userKey}:notifications`, { weekly: true }).weekly,
  );

  // Foto de perfil (sua): aparece no perfil, no chat do casal e na
  // tela de login. Salva na hora ao escolher (não espera o "Salvar").
  const { photo: profilePhoto, isSaving: isSavingPhoto, setPhotoFile, removePhoto } = useProfilePhoto();
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);

  // Perfil real do usuário logado (sem dados inventados)
  const [profileData, setProfileData] = useState({
    name: currentUser?.name ?? "",
    partnerName: currentUser?.partnerName ?? "",
    email: "",
  });
  // E-mail do perfil (usado pela recuperação de senha) — carregado ao abrir.
  useEffect(() => {
    if (!isProfileDialogOpen) return;
    let cancelled = false;
    api.getProfileEmail()
      .then((email) => {
        if (!cancelled) setProfileData((prev) => ({ ...prev, email: email ?? "" }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isProfileDialogOpen]);

  // Segurança — troca de senha (endpoint real; o switch de 2FA continua
  // só visual até existir autenticação em duas etapas no servidor).
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Metas reais do usuário (carregadas da API quando o diálogo abre)
  const [sharedGoals, setSharedGoals] = useState<Array<{ id: string; title: string; target: number; current: number }>>([]);
  useEffect(() => {
    if (!isGoalsDialogOpen) return;
    let cancelled = false;
    api.getGoals()
      .then((goals) => {
        if (cancelled) return;
        setSharedGoals(
          goals.map((g) => ({
            id: g.id,
            title: g.name,
            target: parseFloat(g.targetAmount),
            current: parseFloat(g.currentAmount ?? "0"),
          })),
        );
      })
      .catch(() => {
        if (!cancelled) setSharedGoals([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isGoalsDialogOpen]);

  // Regras de gastos (persistidas por usuário no localStorage)
  // O limite de aprovação, quando já salvo no servidor, vale mais que o local.
  const [expenseRules, setExpenseRules] = useState(() => {
    const local = loadLocal(`${userKey}:expense-rules`, {
      monthlyLimit: 0,
      individualLimit: 0,
      approvalRequired: 0,
      categoryLimits: { food: 0, entertainment: 0, shopping: 0 },
    });
    const serverThreshold = currentUser?.approvalThreshold
      ? parseFloat(currentUser.approvalThreshold)
      : NaN;
    return Number.isFinite(serverThreshold) && serverThreshold > 0
      ? { ...local, approvalRequired: serverThreshold }
      : local;
  });

  // Inteligência Artificial — chave do PRÓPRIO usuário.
  // A chave fica SÓ neste navegador (localStorage por usuário) e nunca
  // é enviada ao servidor Lovebank. O assistente chama o provedor
  // direto do navegador, com a chave do usuário.
  const [aiConfig, setAiConfig] = useState<AiConfig>(() => loadAiConfig(currentUser?.id));
  const [showAiKey, setShowAiKey] = useState(false);
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  useEffect(() => {
    if (isOpen) {
      setAiConfig(loadAiConfig(currentUser?.id));
      setAiTestResult(null);
      setShowAiKey(false);
    }
    // Recarrega ao abrir o painel (a chave pode ter mudado em outro lugar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const aiProvider = getProvider(aiConfig.provider);
  const handleAiProviderChange = (providerId: AiProviderId) => {
    const provider = getProvider(providerId);
    setAiConfig((prev) => ({
      ...prev,
      provider: provider.id,
      // Ao trocar de provedor, sugere o modelo padrão dele (o usuário
      // pode editar o modelo livremente depois).
      model: provider.defaultModel,
      baseUrl: provider.baseUrl,
    }));
    setAiTestResult(null);
  };

  const handleAiSave = () => {
    if (aiConfig.apiKey.trim() && aiConfig.apiKey.trim().length < 10) {
      toast({ title: "Chave inválida", description: "Essa chave parece curta demais. Confira e cole novamente.", variant: "destructive" });
      return;
    }
    if (!aiConfig.model.trim()) {
      toast({ title: "Informe o modelo", description: "Ex.: gpt-4o-mini, claude-3-5-haiku, gemini-1.5-flash.", variant: "destructive" });
      return;
    }
    try {
      saveAiConfig(currentUser?.id, {
        ...aiConfig,
        apiKey: aiConfig.apiKey.trim(),
        model: aiConfig.model.trim(),
        baseUrl: aiConfig.baseUrl.trim() || aiProvider.baseUrl,
      });
      toast({ title: "Chave de API salva", description: "O assistente de IA já pode usar a sua chave neste aparelho." });
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar a chave neste navegador.", variant: "destructive" });
    }
  };

  const handleAiTest = async () => {
    if (!hasAiKey(aiConfig)) {
      toast({ title: "Falta a chave", description: "Cole a sua chave de API antes de testar.", variant: "destructive" });
      return;
    }
    setIsTestingAi(true);
    setAiTestResult(null);
    try {
      const reply = await testAiConnection(aiConfig);
      setAiTestResult({ ok: true, message: `Conexão OK — o provedor respondeu: “${reply}”.` });
    } catch (error) {
      // Erro REAL do provedor (chave inválida, modelo errado, sem
      // créditos, bloqueio de CORS, etc.) — nada simulado.
      setAiTestResult({
        ok: false,
        message: error instanceof Error ? error.message : "Não foi possível conectar ao provedor.",
      });
    } finally {
      setIsTestingAi(false);
    }
  };

  const handleAiDelete = () => {
    clearAiConfig(currentUser?.id);
    setAiConfig((prev) => ({ ...prev, apiKey: "" }));
    setAiTestResult(null);
    toast({ title: "Chave apagada", description: "O assistente de IA fica desativado até você colar outra chave." });
  };

  // Nome do casal: salva na hora (persiste por usuário e reflete no
  // header, no perfil e no chat).
  const handleCoupleNameSave = () => {
    setCoupleName(coupleNameInput);
    toast({ title: "Nome do casal salvo", description: "O novo nome já aparece no app." });
  };

  const handleBackgroundPhotoPicked = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Arquivo inválido", description: "Escolha uma foto (imagem).", variant: "destructive" });
      return;
    }
    setIsUploadingBgPhoto(true);
    try {
      const dataUrl = await compressBackgroundPhoto(file);
      setCustomPhoto(dataUrl);
      toast({ title: "Plano de fundo aplicado", description: "Sua foto agora é o fundo do app." });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Não foi possível usar essa foto.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingBgPhoto(false);
      if (bgPhotoInputRef.current) bgPhotoInputRef.current.value = "";
    }
  };

  const handleProfileSave = async () => {
    if (!profileData.name.trim()) {
      toast({ title: "Erro", description: "Informe o seu nome.", variant: "destructive" });
      return;
    }
    if (profileData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email.trim())) {
      toast({ title: "E-mail inválido", description: "Confira o e-mail digitado.", variant: "destructive" });
      return;
    }
    try {
      await api.updateUserSettings({ name: profileData.name.trim(), partnerName: profileData.partnerName.trim() || null });
      await api.updateProfileEmail(profileData.email.trim());
      // Atualiza o usuário salvo localmente para refletir em todo o app
      saveLocalUser({ name: profileData.name, partnerName: profileData.partnerName });
      notifyCoupleUpdated();
      if (currentUser?.id) {
        const key = `lovebank:couple-profile:${currentUser.id}`;
        const prev = loadLocal(key, { partner1: "", partner2: "", relationshipStart: "", bio: "" });
        localStorage.setItem(
          key,
          JSON.stringify({ ...prev, partner1: profileData.name, partner2: profileData.partnerName }),
        );
      }
      toast({ title: "Perfil atualizado", description: "Suas informações foram salvas." });
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar o perfil.", variant: "destructive" });
    }
    setIsProfileDialogOpen(false);
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      setPasswordMessage({ ok: false, text: "A nova senha deve ter pelo menos 6 caracteres." });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMessage({ ok: false, text: "A confirmação não é igual à nova senha." });
      return;
    }
    setIsChangingPassword(true);
    setPasswordMessage(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setPasswordMessage({ ok: true, text: "Senha alterada com sucesso. As outras sessões foram encerradas." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (error) {
      setPasswordMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Não foi possível trocar a senha.",
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleGoalsSave = () => {
    // As metas são gerenciadas na tela de Metas; aqui só exibe as reais.
    setIsGoalsDialogOpen(false);
  };

  const handleRulesSave = async () => {
    try {
      localStorage.setItem(`${userKey}:expense-rules`, JSON.stringify(expenseRules));
      // O limite de aprovação é o que vale de verdade: fica no servidor
      // (users.approvalThreshold) e o parceiro precisa aprovar gastos
      // acima dele. Os demais limites continuam só neste aparelho.
      const threshold = Math.max(0, Number(expenseRules.approvalRequired) || 0);
      await api.updateUserSettings({ approvalThreshold: String(threshold) });
      saveLocalUser({ approvalThreshold: String(threshold) });
      toast({
        title: "Regras salvas",
        description:
          threshold > 0
            ? `Gastos a partir de R$ ${threshold.toFixed(2)} precisam da aprovação do parceiro.`
            : "Aprovação do parceiro desativada (limite 0).",
      });
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar as regras.", variant: "destructive" });
    }
    setIsRulesDialogOpen(false);
  };

  const handleNotificationsSave = () => {
    try {
      localStorage.setItem(
        `${userKey}:notifications`,
        JSON.stringify({
          enabled: notificationsEnabled,
          email: emailNotifications,
          push: pushNotifications,
          weekly: weeklyReports,
        }),
      );
      toast({ title: "Notificações salvas", description: "Suas preferências foram salvas neste aparelho." });
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar as notificações.", variant: "destructive" });
    }
    setIsNotificationsDialogOpen(false);
  };

  // PWA — "Instalar app" só aparece quando o navegador permitir instalar.
  const [canInstall, setCanInstall] = useState(() => isInstallAvailable());
  const [installResult, setInstallResult] = useState<string | null>(null);
  useEffect(() => {
    return onInstallAvailabilityChange(() => setCanInstall(isInstallAvailable()));
  }, []);

  const handleInstallApp = async () => {
    const accepted = await promptInstall();
    setInstallResult(
      accepted
        ? "Instalação aceita — o Lovebank vai aparecer como aplicativo no seu celular."
        : "Instalação cancelada. Você pode tentar de novo quando quiser.",
    );
  };

  const handleLogout = () => {
    // Usa o logout do useAuth: invalida a sessão no servidor e limpa o local
    logout();
  };

  const handleAccountDeletion = async () => {
    try {
      const user = getCurrentUser();
      if (!user?.id) throw new Error("Usuário não está logado");
      await apiRequest("DELETE", `/api/users/${user.id}`);
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = '/auth?message=account-deleted';
    } catch (error) {
      console.error('Erro ao encerrar conta:', error);
      toast({ title: "Erro", description: "Erro ao encerrar conta. Tente novamente.", variant: "destructive" });
    }
  };

  const openContact = () => {
    window.open("mailto:suporte@lovebank.com", "_blank");
  };

  return (
    <>
      {/* Fundo escuro atrás do painel: tocar fora fecha. Antes não havia
          backdrop — o painel cobria a tela e só o X (invisível no modo
          escuro) fechava, deixando o app parecendo travado. */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={onClose}
          data-testid="settings-backdrop"
        />
      )}
    <div
      className={`fixed top-0 right-0 h-full w-80 bg-card shadow-2xl border-l border-border transition-transform duration-300 z-50 overflow-y-auto ${
        isOpen ? 'transform translate-x-0' : 'transform translate-x-full'
      }`}
      data-testid="settings-panel"
    >
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Configurações</h2>
          <button 
            className="p-2 hover:bg-muted rounded-lg transition-colors" 
            onClick={onClose}
            data-testid="button-close-settings"
          >
            <i className="fas fa-times text-lg"></i>
          </button>
        </div>
        
        {/* Aparência — tudo aplicado de verdade no app inteiro */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Aparência</h3>

          {/* Prévia ao vivo: usa as variáveis reais do app */}
          <div
            className="rounded-2xl p-4 mb-4 border border-border"
            style={{ background: "var(--gradient-background)" }}
            data-testid="appearance-preview"
          >
            <p className="font-display text-lg font-semibold text-white">
              <EmojiText text={`${coupleName.trim() || "Você & Parceiro(a)"} 💕`} />
            </p>
            <p className="text-sm text-white/80 mt-1">
              Assim fica o app com suas escolhas de tema, fonte e fundo.
            </p>
            <span className="inline-block mt-3 px-4 py-2 rounded-full text-sm font-semibold text-white" style={{ background: "var(--gradient-primary)" }}>
              Prévia do botão
            </span>
          </div>

          {/* Modo Dark / Light */}
          <p className="text-sm font-medium mb-2">Modo</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              className={`p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                mode === "dark" ? "border-primary bg-accent" : "border-transparent hover:border-primary"
              }`}
              onClick={() => setMode("dark")}
              data-testid="mode-dark"
            >
              <EmojiText text="🌙 Escuro" />
            </button>
            <button
              className={`p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                mode === "light" ? "border-primary bg-accent" : "border-transparent hover:border-primary"
              }`}
              onClick={() => setMode("light")}
              data-testid="mode-light"
            >
              <EmojiText text="☀️ Claro" />
            </button>
          </div>

          {/* Temas do casal */}
          <p className="text-sm font-medium mb-2">Tema do casal</p>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {THEMES.map((themeOption) => (
              <button
                key={themeOption.id}
                className={`rounded-lg border-2 transition-colors overflow-hidden ${
                  theme === themeOption.id ? "border-primary" : "border-transparent hover:border-primary"
                }`}
                onClick={() => setTheme(themeOption.id)}
                data-testid={`theme-${themeOption.id}`}
              >
                <div className={`w-full h-12 bg-gradient-to-br ${themeOption.preview}`}></div>
                <p className="text-[11px] font-medium py-1 px-1 text-center leading-tight">
                  {themeOption.name}
                </p>
                {theme === themeOption.id && (
                  <p className="text-[11px] text-primary font-semibold pb-1 text-center">✓ Ativo</p>
                )}
              </button>
            ))}
          </div>

          {/* Estilo de fonte */}
          <p className="text-sm font-medium mb-2">Estilo de fonte</p>
          <div className="space-y-2 mb-4">
            {FONTS.map((fontOption) => (
              <button
                key={fontOption.id}
                className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-colors text-left ${
                  font === fontOption.id ? "border-primary bg-accent" : "border-transparent hover:border-primary"
                }`}
                onClick={() => setFont(fontOption.id)}
                data-testid={`font-${fontOption.id}`}
              >
                <span style={{ fontFamily: fontOption.preview }} className="text-base">
                  Aa — {fontOption.name}
                </span>
                {font === fontOption.id && <span className="text-primary font-semibold">✓</span>}
              </button>
            ))}
            {FONTS.find((f) => f.id === font)?.note && (
              <p className="text-xs text-muted-foreground">{FONTS.find((f) => f.id === font)?.note}</p>
            )}
          </div>

          {/* Tamanho de fonte */}
          <p className="text-sm font-medium mb-2">Tamanho da fonte</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {FONT_SIZES.map((sizeOption) => (
              <button
                key={sizeOption.id}
                className={`p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                  fontSize === sizeOption.id ? "border-primary bg-accent" : "border-transparent hover:border-primary"
                }`}
                onClick={() => setFontSize(sizeOption.id)}
                data-testid={`font-size-${sizeOption.id}`}
              >
                {sizeOption.name}
              </button>
            ))}
          </div>

          {/* Planos de fundo */}
          <p className="text-sm font-medium mb-2">Plano de fundo</p>
          <div className="grid grid-cols-3 gap-3 mb-3">
            {BACKGROUNDS.filter((b) => b.id !== "photo").map((bgOption) => (
              <button
                key={bgOption.id}
                className={`rounded-lg border-2 transition-colors overflow-hidden ${
                  background === bgOption.id ? "border-primary" : "border-transparent hover:border-primary"
                }`}
                onClick={() => setBackground(bgOption.id)}
                data-testid={`background-${bgOption.id}`}
              >
                <div className={`w-full h-12 bg-gradient-to-br ${bgOption.preview}`}></div>
                <p className="text-[11px] font-medium py-1 px-1 text-center leading-tight">
                  {bgOption.name}
                </p>
                {background === bgOption.id && (
                  <p className="text-[11px] text-primary font-semibold pb-1 text-center">✓ Ativo</p>
                )}
              </button>
            ))}
          </div>
          <input
            ref={bgPhotoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleBackgroundPhotoPicked(e.target.files?.[0])}
            data-testid="input-background-photo"
          />
          <div className="flex gap-2 mb-4">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => bgPhotoInputRef.current?.click()}
              disabled={isUploadingBgPhoto}
              data-testid="button-background-photo"
            >
              {isUploadingBgPhoto ? (
                "Enviando..."
              ) : (
                <EmojiText text="📷 Usar minha foto de fundo" />
              )}
            </Button>
            {customPhoto && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  clearCustomPhoto();
                  toast({ title: "Foto removida", description: "O fundo voltou para o padrão." });
                }}
                data-testid="button-remove-background-photo"
              >
                Remover
              </Button>
            )}
          </div>
          {background === "photo" && customPhoto && (
            <p className="text-xs text-muted-foreground mb-4">Foto de fundo ativa (salva neste aparelho).</p>
          )}

          {/* Nome do casal */}
          <p className="text-sm font-medium mb-2">Nome do casal</p>
          <div className="flex gap-2">
            <Input
              value={coupleNameInput}
              onChange={(e) => setCoupleNameInput(e.target.value)}
              placeholder="Ex.: Alex & Maria"
              maxLength={60}
              data-testid="input-couple-name"
            />
            <Button onClick={handleCoupleNameSave} data-testid="button-save-couple-name">
              Salvar
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Aparece no topo do app, no perfil e no chat. Vazio mostra “Seu nome & Parceiro(a)”.
          </p>
          <button
            className="text-xs text-muted-foreground hover:text-primary font-medium mt-3 underline"
            onClick={() => {
              resetAppearance();
              setCoupleNameInput("");
              toast({ title: "Aparência restaurada", description: "Voltou para o padrão do Lovebank." });
            }}
            data-testid="button-reset-appearance"
          >
            Restaurar aparência padrão
          </button>
        </div>
        
        {/* Inteligência Artificial — chave do próprio usuário */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Inteligência Artificial</h3>
          <p className="text-sm text-muted-foreground mb-4">
            O assistente de IA ajuda nas finanças do casal usando a <strong>sua própria chave de API</strong>,
            obtida no provedor que você preferir. A chave fica só neste aparelho e nunca vai para o servidor do Lovebank.
          </p>

          <div className="space-y-4">
            <div>
              <Label htmlFor="ai-provider">Provedor</Label>
              <select
                id="ai-provider"
                value={aiConfig.provider}
                onChange={(e) => handleAiProviderChange(e.target.value as AiProviderId)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                data-testid="select-ai-provider"
              >
                {AI_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {aiProvider.keysUrl && (
                <a
                  href={aiProvider.keysUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary hover:underline font-medium inline-block mt-1"
                  data-testid="link-ai-keys"
                >
                  {aiProvider.keysLabel} ↗
                </a>
              )}
            </div>

            <div>
              <Label htmlFor="ai-model">Modelo</Label>
              <Input
                id="ai-model"
                value={aiConfig.model}
                onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                placeholder={aiProvider.defaultModel}
                data-testid="input-ai-model"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Sugestão para {aiProvider.name}: {aiProvider.defaultModel}. Você pode trocar pelo modelo que preferir.
              </p>
            </div>

            {aiConfig.provider === "custom" && (
              <div>
                <Label htmlFor="ai-base-url">URL base da API (OpenAI-compatível)</Label>
                <Input
                  id="ai-base-url"
                  value={aiConfig.baseUrl}
                  onChange={(e) => setAiConfig({ ...aiConfig, baseUrl: e.target.value })}
                  placeholder="https://api.seu-provedor.com/v1"
                  data-testid="input-ai-base-url"
                />
              </div>
            )}

            <div>
              <Label htmlFor="ai-key">Chave de API</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="ai-key"
                  type={showAiKey ? "text" : "password"}
                  value={aiConfig.apiKey}
                  onChange={(e) => {
                    setAiConfig({ ...aiConfig, apiKey: e.target.value });
                    setAiTestResult(null);
                  }}
                  placeholder="Cole aqui a sua chave (ex.: sk-…)"
                  autoComplete="off"
                  data-testid="input-ai-key"
                />
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setShowAiKey((v) => !v)}
                  data-testid="button-ai-toggle-key"
                >
                  {showAiKey ? "Ocultar" : "Mostrar"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {hasAiKey(aiConfig)
                  ? "✓ Chave salva neste aparelho. Ela nunca é enviada ao servidor do Lovebank."
                  : "Sem chave configurada — o assistente fica desativado até você colar uma."}
              </p>
            </div>

            {aiTestResult && (
              <p
                className={`text-sm rounded-lg p-3 ${aiTestResult.ok ? "bg-green-500/10 text-green-700" : "bg-red-500/10 text-red-700"}`}
                data-testid="text-ai-test-result"
              >
                {aiTestResult.message}
              </p>
            )}

            <div className="flex gap-2">
              <Button onClick={handleAiSave} className="flex-1" data-testid="button-ai-save">
                Salvar chave
              </Button>
              <Button
                variant="outline"
                onClick={handleAiTest}
                disabled={isTestingAi || !hasAiKey(aiConfig)}
                data-testid="button-ai-test"
              >
                {isTestingAi ? "Testando…" : "Testar conexão"}
              </Button>
            </div>
            {hasAiKey(aiConfig) && (
              <button
                type="button"
                onClick={handleAiDelete}
                className="text-xs text-destructive hover:underline font-medium"
                data-testid="button-ai-delete"
              >
                Apagar chave deste aparelho
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              Cada provedor cobra conforme o uso da sua chave. O Lovebank não cobra nada pela IA nem vê a sua chave.
            </p>
          </div>
        </div>

        {/* Couple Settings */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Configurações do Casal</h3>
          <div className="space-y-3">
            <Dialog open={isProfileDialogOpen} onOpenChange={setIsProfileDialogOpen}>
              <DialogTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
                  data-testid="button-couple-profile"
                >
                  <div className="flex items-center space-x-3">
                    <i className="fas fa-heart text-primary"></i>
                    <span>Perfil do Casal</span>
                  </div>
                  <i className="fas fa-chevron-right text-muted-foreground"></i>
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Perfil do Casal</DialogTitle>
                  <DialogDescription>
                    Configure as informações do seu relacionamento.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    {profilePhoto ? (
                      <img src={profilePhoto} alt="Sua foto de perfil" className="w-16 h-16 rounded-full object-cover ring-2 ring-primary/30 shrink-0" data-testid="profile-photo-preview" />
                    ) : (
                      <div className="w-16 h-16 rounded-full flex items-center justify-center bg-muted shrink-0">
                        <i className="fas fa-user text-2xl text-muted-foreground"></i>
                      </div>
                    )}
                    <div className="space-y-2">
                      <input
                        ref={profilePhotoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        data-testid="input-profile-photo"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              await setPhotoFile(file);
                              toast({ title: "Foto atualizada", description: "Sua foto de perfil foi salva." });
                            } catch {
                              toast({ title: "Não foi possível usar essa foto", description: "Tente outra imagem.", variant: "destructive" });
                            }
                          }
                          if (e.target) e.target.value = "";
                        }}
                      />
                      <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" disabled={isSavingPhoto} onClick={() => profilePhotoInputRef.current?.click()}>
                          {isSavingPhoto ? "Salvando…" : "Escolher foto"}
                        </Button>
                        {profilePhoto && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isSavingPhoto}
                            onClick={async () => {
                              await removePhoto();
                              toast({ title: "Foto removida", description: "Sua foto de perfil foi removida." });
                            }}
                          >
                            Remover
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Sua foto aparece no seu perfil, no chat do casal e na tela de login.
                      </p>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="partner1">Seu nome</Label>
                    <Input
                      id="partner1"
                      placeholder="Seu nome"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="partner2">Nome do parceiro(a)</Label>
                    <Input
                      id="partner2"
                      placeholder="Nome do parceiro(a)"
                      value={profileData.partnerName}
                      onChange={(e) => setProfileData({ ...profileData, partnerName: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="profile-email">E-mail (para recuperação de senha)</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      placeholder="voce@email.com"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      O link de “Esqueci a senha” é enviado para este e-mail (se o envio estiver configurado no servidor).
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    A data do relacionamento é editada no Perfil do Casal, na tela inicial.
                  </p>
                </div>
                <DialogFooter>
                  <Button onClick={handleProfileSave}>Salvar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            <Dialog open={isGoalsDialogOpen} onOpenChange={setIsGoalsDialogOpen}>
              <DialogTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
                  data-testid="button-shared-goals"
                >
                  <div className="flex items-center space-x-3">
                    <i className="fas fa-bullseye text-primary"></i>
                    <span>Metas Compartilhadas</span>
                  </div>
                  <i className="fas fa-chevron-right text-muted-foreground"></i>
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Metas Compartilhadas</DialogTitle>
                  <DialogDescription>
                    Gerencie suas metas financeiras em conjunto.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  {sharedGoals.map((goal) => (
                    <div key={goal.id} className="border rounded-lg p-4">
                      <h4 className="font-medium">{goal.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        R$ {goal.current.toLocaleString()} / R$ {goal.target.toLocaleString()}
                      </p>
                      <div className="w-full bg-muted rounded-full h-2 mt-2">
                        <div 
                          className="bg-primary h-2 rounded-full" 
                          style={{ width: `${(goal.current / goal.target) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
                <DialogFooter>
                  <Button onClick={handleGoalsSave}>Salvar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            <Dialog open={isRulesDialogOpen} onOpenChange={setIsRulesDialogOpen}>
              <DialogTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
                  data-testid="button-expense-rules"
                >
                  <div className="flex items-center space-x-3">
                    <i className="fas fa-handshake text-primary"></i>
                    <span>Regras de Gastos</span>
                  </div>
                  <i className="fas fa-chevron-right text-muted-foreground"></i>
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Regras de Gastos</DialogTitle>
                  <DialogDescription>
                    Configure limites e regras para os gastos do casal.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="monthlyLimit">Limite Mensal (R$)</Label>
                    <Input 
                      id="monthlyLimit" 
                      type="number" 
                      value={expenseRules.monthlyLimit}
                      onChange={(e) => setExpenseRules({...expenseRules, monthlyLimit: Number(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="individualLimit">Limite Individual (R$)</Label>
                    <Input 
                      id="individualLimit" 
                      type="number" 
                      value={expenseRules.individualLimit}
                      onChange={(e) => setExpenseRules({...expenseRules, individualLimit: Number(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="approvalRequired">Aprovação necessária acima de (R$)</Label>
                    <Input 
                      id="approvalRequired" 
                      type="number" 
                      value={expenseRules.approvalRequired}
                      onChange={(e) => setExpenseRules({...expenseRules, approvalRequired: Number(e.target.value)})}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Gastos a partir deste valor viram um pedido e só entram no app quando o parceiro aprovar. 0 = sem aprovação.
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleRulesSave}>Salvar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Account Settings */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Conta</h3>
          <div className="space-y-3">
            <button 
              className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
              data-testid="button-edit-profile"
              onClick={() => setIsProfileDialogOpen(true)}
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-user text-primary"></i>
                <span>Editar Perfil</span>
              </div>
              <i className="fas fa-chevron-right text-muted-foreground"></i>
            </button>
            
            <Dialog open={isNotificationsDialogOpen} onOpenChange={setIsNotificationsDialogOpen}>
              <DialogTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
                  data-testid="button-notifications"
                >
                  <div className="flex items-center space-x-3">
                    <i className="fas fa-bell text-primary"></i>
                    <span>Notificações</span>
                  </div>
                  <i className="fas fa-chevron-right text-muted-foreground"></i>
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Configurações de Notificações</DialogTitle>
                  <DialogDescription>
                    Configure como você quer receber notificações.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="notifications-enabled">Notificações Ativadas</Label>
                      <p className="text-sm text-muted-foreground">Receber todas as notificações</p>
                    </div>
                    <Switch 
                      id="notifications-enabled"
                      checked={notificationsEnabled}
                      onCheckedChange={setNotificationsEnabled}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="email-notifications">Email</Label>
                      <p className="text-sm text-muted-foreground">Receber notificações por email</p>
                    </div>
                    <Switch 
                      id="email-notifications"
                      checked={emailNotifications}
                      onCheckedChange={setEmailNotifications}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="push-notifications">Push</Label>
                      <p className="text-sm text-muted-foreground">Notificações no aplicativo</p>
                    </div>
                    <Switch 
                      id="push-notifications"
                      checked={pushNotifications}
                      onCheckedChange={setPushNotifications}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="weekly-reports">Relatórios Semanais</Label>
                      <p className="text-sm text-muted-foreground">Resumo financeiro semanal</p>
                    </div>
                    <Switch 
                      id="weekly-reports"
                      checked={weeklyReports}
                      onCheckedChange={setWeeklyReports}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleNotificationsSave}>Salvar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            <Dialog open={isSecurityDialogOpen} onOpenChange={setIsSecurityDialogOpen}>
              <DialogTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
                  data-testid="button-security"
                >
                  <div className="flex items-center space-x-3">
                    <i className="fas fa-shield-alt text-primary"></i>
                    <span>Segurança</span>
                  </div>
                  <i className="fas fa-chevron-right text-muted-foreground"></i>
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Configurações de Segurança</DialogTitle>
                  <DialogDescription>
                    Gerencie a segurança da sua conta.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="current-password">Senha Atual</Label>
                    <Input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      autoComplete="current-password"
                    />
                  </div>
                  <div>
                    <Label htmlFor="new-password">Nova Senha</Label>
                    <Input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  {passwordMessage && (
                    <p
                      className={`text-sm rounded-lg p-3 ${passwordMessage.ok ? "bg-green-500/10 text-green-700" : "bg-red-500/10 text-red-700"}`}
                      data-testid="text-change-password-result"
                    >
                      {passwordMessage.text}
                    </p>
                  )}
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Autenticação em Duas Etapas</Label>
                      <p className="text-sm text-muted-foreground">Ainda não disponível no Lovebank.</p>
                    </div>
                    <Switch disabled />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleChangePassword} disabled={isChangingPassword} data-testid="button-change-password">
                    {isChangingPassword ? "Alterando…" : "Alterar senha"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {/* Support */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Suporte</h3>
          <div className="space-y-3">
            {canInstall ? (
              <button
                className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
                data-testid="button-install-app"
                onClick={handleInstallApp}
              >
                <div className="flex items-center space-x-3">
                  <i className="fas fa-download text-primary"></i>
                  <span>Instalar app no celular</span>
                </div>
                <i className="fas fa-chevron-right text-muted-foreground"></i>
              </button>
            ) : (
              <p className="text-xs text-muted-foreground p-3 bg-muted/40 rounded-lg">
                Para instalar o Lovebank como aplicativo, use o menu do navegador
                (“Instalar app” / “Adicionar à tela inicial”). Quando o navegador
                permitir, aparece aqui um botão de instalar.
              </p>
            )}
            {installResult && (
              <p className="text-xs text-muted-foreground p-3 bg-muted/40 rounded-lg">{installResult}</p>
            )}
            <button 
              className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
              data-testid="button-contact"
              onClick={openContact}
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-envelope text-primary"></i>
                <span>Contato</span>
              </div>
              <i className="fas fa-external-link-alt text-muted-foreground"></i>
            </button>
          </div>
        </div>
        
        <div className="pt-4 border-t border-border space-y-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button 
                className="w-full flex items-center justify-center space-x-2 p-3 text-destructive hover:bg-red-50 rounded-lg transition-colors"
                data-testid="button-logout"
              >
                <i className="fas fa-sign-out-alt"></i>
                <span>Sair da Conta</span>
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar Logout</AlertDialogTitle>
                <AlertDialogDescription>
                  Tem certeza que deseja sair da sua conta? Você precisará fazer login novamente.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleLogout}>Sair</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button 
                className="w-full flex items-center justify-center space-x-2 p-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
                data-testid="button-delete-account"
              >
                <i className="fas fa-trash-alt"></i>
                <span>Encerrar Conta</span>
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-red-600">
                <EmojiText text="⚠️ Encerrar Conta Permanentemente" />
              </AlertDialogTitle>
                <AlertDialogDescription className="space-y-2">
                  <p>Esta ação é <strong>irreversível</strong> e resultará em:</p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Exclusão permanente de todos os dados financeiros</li>
                    <li>Perda de todas as transações e histórico</li>
                    <li>Remoção de todas as metas e conquistas</li>
                    <li>Exclusão do perfil do casal</li>
                  </ul>
                  <p className="text-red-600 font-medium mt-3">
                    Tem absoluta certeza que deseja encerrar sua conta?
                  </p>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleAccountDeletion}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Sim, Encerrar Conta
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
    </>
  );
}
