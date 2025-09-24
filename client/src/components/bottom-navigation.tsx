import { useState } from "react";

export default function BottomNavigation() {
  const [activeTab, setActiveTab] = useState("dashboard");

  const navItems = [
    { id: "dashboard", icon: "fas fa-home", label: "Início" },
    { id: "transactions", icon: "fas fa-list", label: "Transações" },
    { id: "reports", icon: "fas fa-chart-bar", label: "Relatórios" },
    { id: "profile", icon: "fas fa-user", label: "Perfil" },
  ];

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    // In a real app, this would navigate to different routes
    console.log(`Navigating to: ${id}`);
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
