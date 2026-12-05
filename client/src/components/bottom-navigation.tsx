interface BottomNavigationProps {
  activeTab?: string;
  onNavigate?: (section: string) => void;
}

export default function BottomNavigation({ activeTab = "dashboard", onNavigate }: BottomNavigationProps) {
  const navItems = [
    { id: "dashboard", icon: "fas fa-home", label: "Início" },
    { id: "transactions", icon: "fas fa-list", label: "Transações" },
    { id: "chat", icon: "fas fa-comments", label: "Chat" },
    { id: "profile", icon: "fas fa-user", label: "Perfil" },
  ];

  const handleNavClick = (id: string) => {
    onNavigate?.(id);
  };

  return (
    <nav className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-card border-t border-border">
      <div className="flex justify-around py-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`flex flex-col items-center p-3 transition-colors m-1 rounded-lg ${
              activeTab === item.id
                ? "text-primary bg-accent"
                : "text-muted-foreground hover:text-primary"
            }`}
            onClick={() => handleNavClick(item.id)}
            data-testid={`nav-${item.id}`}
          >
            <i className={`${item.icon} text-lg mb-1`}></i>
            <span className="text-xs font-medium">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
