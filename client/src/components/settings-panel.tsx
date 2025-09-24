import { useTheme } from "@/hooks/use-theme";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { theme, setTheme } = useTheme();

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
          </div>
        </div>

        {/* Account Settings */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Conta</h3>
          <div className="space-y-3">
            <button 
              className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
              data-testid="button-edit-profile"
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-user text-primary"></i>
                <span>Editar Perfil</span>
              </div>
              <i className="fas fa-chevron-right text-muted-foreground"></i>
            </button>
            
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
          </div>
        </div>
        
        {/* Support */}
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">Suporte</h3>
          <div className="space-y-3">
            <button 
              className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
              data-testid="button-help"
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-question-circle text-primary"></i>
                <span>Central de Ajuda</span>
              </div>
              <i className="fas fa-chevron-right text-muted-foreground"></i>
            </button>
            
            <button 
              className="w-full flex items-center justify-between p-3 hover:bg-muted rounded-lg transition-colors"
              data-testid="button-contact"
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-envelope text-primary"></i>
                <span>Contato</span>
              </div>
              <i className="fas fa-chevron-right text-muted-foreground"></i>
            </button>
          </div>
        </div>
        
        <div className="pt-4 border-t border-border">
          <button 
            className="w-full flex items-center justify-center space-x-2 p-3 text-destructive hover:bg-red-50 rounded-lg transition-colors"
            data-testid="button-logout"
          >
            <i className="fas fa-sign-out-alt"></i>
            <span>Sair da Conta</span>
          </button>
        </div>
      </div>
    </div>
  );
}
