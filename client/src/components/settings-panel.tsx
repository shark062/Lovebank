
import { useState } from "react";
import { useTheme } from "@/hooks/use-theme";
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

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { theme, setTheme } = useTheme();
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [isGoalsDialogOpen, setIsGoalsDialogOpen] = useState(false);
  const [isRulesDialogOpen, setIsRulesDialogOpen] = useState(false);
  const [isNotificationsDialogOpen, setIsNotificationsDialogOpen] = useState(false);
  const [isSecurityDialogOpen, setIsSecurityDialogOpen] = useState(false);
  
  // Estados para configurações
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [weeklyReports, setWeeklyReports] = useState(true);
  
  // Estados para perfil
  const [profileData, setProfileData] = useState({
    name: "João Silva",
    email: "joao@email.com",
    phone: "(11) 99999-9999"
  });
  
  // Estados para metas compartilhadas
  const [sharedGoals, setSharedGoals] = useState([
    { id: 1, title: "Viagem para Paris", target: 15000, current: 3500 },
    { id: 2, title: "Casa própria", target: 250000, current: 45000 }
  ]);
  
  // Estados para regras de gastos
  const [expenseRules, setExpenseRules] = useState({
    monthlyLimit: 5000,
    individualLimit: 500,
    approvalRequired: 1000,
    categoryLimits: {
      food: 800,
      entertainment: 400,
      shopping: 600
    }
  });

  const themes = [
    { id: "default", name: "Rosa", gradient: "from-pink-500 to-pink-300" },
    { id: "purple", name: "Roxo", gradient: "from-purple-500 to-purple-300" },
    { id: "green", name: "Verde", gradient: "from-green-500 to-green-300" },
    { id: "blue", name: "Azul", gradient: "from-blue-500 to-blue-300" },
    { id: "orange", name: "Laranja", gradient: "from-orange-500 to-orange-300" },
    { id: "teal", name: "Verde-azulado", gradient: "from-teal-500 to-teal-300" },
  ];

  const handleThemeChange = (themeId: string) => {
    setTheme(themeId as any);
  };

  const handleProfileSave = () => {
    // Aqui você salvaria os dados do perfil
    console.log("Salvando perfil:", profileData);
    setIsProfileDialogOpen(false);
  };

  const handleGoalsSave = () => {
    // Aqui você salvaria as metas compartilhadas
    console.log("Salvando metas:", sharedGoals);
    setIsGoalsDialogOpen(false);
  };

  const handleRulesSave = () => {
    // Aqui você salvaria as regras de gastos
    console.log("Salvando regras:", expenseRules);
    setIsRulesDialogOpen(false);
  };

  const handleNotificationsSave = () => {
    // Aqui você salvaria as configurações de notificações
    console.log("Salvando notificações:", {
      notificationsEnabled,
      emailNotifications,
      pushNotifications,
      weeklyReports
    });
    setIsNotificationsDialogOpen(false);
  };

  const handleLogout = () => {
    // Limpar dados do localStorage
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('userSettings');
    
    // Limpar sessionStorage
    sessionStorage.clear();
    
    // Redirecionar para página de login
    window.location.href = '/auth';
  };

  const handleAccountDeletion = async () => {
    try {
      // Buscar o ID do usuário do localStorage
      const userId = localStorage.getItem('userId') || '28189618-4d20-44d1-8065-40f1664e6cc0';
      
      // Fazer chamada para a API para deletar a conta
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Limpar todos os dados locais
        localStorage.clear();
        sessionStorage.clear();
        
        // Redirecionar para página de login com mensagem
        window.location.href = '/auth?message=account-deleted';
      } else {
        throw new Error('Falha ao excluir conta');
      }
    } catch (error) {
      console.error('Erro ao encerrar conta:', error);
      // Mostrar mensagem de erro ao usuário
      alert('Erro ao encerrar conta. Tente novamente.');
    }
  };

  const openHelp = () => {
    window.open("https://lovebank.help", "_blank");
  };

  const openContact = () => {
    window.open("mailto:suporte@lovebank.com", "_blank");
  };

  return (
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
        
        {/* Theme Selection */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Tema</h3>
          <div className="grid grid-cols-3 gap-3">
            {themes.map((themeOption) => (
              <button
                key={themeOption.id}
                className={`h-16 rounded-lg border-2 transition-colors relative overflow-hidden ${
                  theme === themeOption.id ? 'border-primary' : 'border-transparent hover:border-primary'
                }`}
                onClick={() => handleThemeChange(themeOption.id)}
                data-testid={`theme-${themeOption.id}`}
              >
                <div className={`w-full h-full bg-gradient-to-br ${themeOption.gradient}`}></div>
                {theme === themeOption.id && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <i className="fas fa-check text-white text-lg"></i>
                  </div>
                )}
              </button>
            ))}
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
                  <div>
                    <Label htmlFor="partner1">Nome do Parceiro 1</Label>
                    <Input id="partner1" placeholder="Nome do primeiro parceiro" />
                  </div>
                  <div>
                    <Label htmlFor="partner2">Nome do Parceiro 2</Label>
                    <Input id="partner2" placeholder="Nome do segundo parceiro" />
                  </div>
                  <div>
                    <Label htmlFor="anniversary">Data do relacionamento</Label>
                    <Input id="anniversary" type="date" />
                  </div>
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
                    <Input id="current-password" type="password" />
                  </div>
                  <div>
                    <Label htmlFor="new-password">Nova Senha</Label>
                    <Input id="new-password" type="password" />
                  </div>
                  <div>
                    <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                    <Input id="confirm-password" type="password" />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Autenticação em Duas Etapas</Label>
                      <p className="text-sm text-muted-foreground">Adicionar camada extra de segurança</p>
                    </div>
                    <Switch />
                  </div>
                </div>
                <DialogFooter>
                  <Button>Atualizar Segurança</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {/* Support */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Suporte</h3>
          <div className="space-y-3">
            <button 
              className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
              data-testid="button-help"
              onClick={openHelp}
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-question-circle text-primary"></i>
                <span>Central de Ajuda</span>
              </div>
              <i className="fas fa-external-link-alt text-muted-foreground"></i>
            </button>
            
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
                <AlertDialogTitle className="text-red-600">⚠️ Encerrar Conta Permanentemente</AlertDialogTitle>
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
  );
}
