
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCoupleDisplayName } from "@/hooks/use-appearance";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  onOpenSettings: () => void;
  onAddIncome: () => void;
  onAddExpense: () => void;
  onTransfer: () => void;
  onNavigate: (section: string) => void;
}

export default function Header({ onOpenSettings, onAddIncome, onAddExpense, onTransfer, onNavigate }: HeaderProps) {
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const coupleDisplayName = useCoupleDisplayName();

  // Fecha o menu no toque/click fora dele, já no pointerdown. O Radix
  // (modal) só fecha o menu no `click` após o pointerdown quando o toque
  // é de dedo — e um toque que o navegador interpreta como rolagem não
  // gera `click`, então o menu ficava aberto travando a tela inteira
  // (body com pointer-events:none). Fechar no pointerdown resolve isso.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuTriggerRef.current?.contains(target)) return;
      if ((target as HTMLElement).closest?.('[role="menu"]')) return;
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDownOutside, true);
    return () => document.removeEventListener("pointerdown", onPointerDownOutside, true);
  }, [menuOpen]);

  const { data: summary } = useQuery({
    queryKey: ["/api/financial-summary"],
    queryFn: () => api.getFinancialSummary(),
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount);
  };

  const toggleBalanceVisibility = () => {
    setBalanceVisible(!balanceVisible);
  };

  return (
    <header className="glass-card text-white p-6 m-4 rounded-3xl relative overflow-hidden hover-lift">
      {/* Background decorative elements */}
      <div className="floating-decoration" style={{ top: '15%', left: '8%', width: '30px', height: '30px', animationDelay: '0s' }} />
      <div className="floating-decoration" style={{ top: '25%', right: '12%', width: '20px', height: '20px', animationDelay: '3s' }} />
      <div className="floating-decoration" style={{ bottom: '20%', left: '15%', width: '25px', height: '25px', animationDelay: '1.5s' }} />
      <div className="floating-decoration" style={{ bottom: '15%', right: '8%', width: '15px', height: '15px', animationDelay: '4s' }} />

      <div className="relative z-10">
        {/* Header Top */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center logo-pulse" style={{ background: 'var(--gradient-secondary)' }}>
              <i className="fas fa-heart text-xl"></i>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gradient leading-tight">LoveBank</h1>
              <p className="text-xs text-white/80 leading-tight" data-testid="text-couple-name">
                {coupleDisplayName}
              </p>
            </div>
          </div>
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                ref={menuTriggerRef}
                className="p-3 rounded-full glass-card hover-lift transition-colors"
                data-testid="button-menu"
              >
                <i className="fas fa-bars text-lg"></i>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 glass-card border-white/20">
              <DropdownMenuLabel className="text-white">Menu Principal</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-white/20" />
              
              <DropdownMenuItem onClick={() => onNavigate('dashboard')} className="text-white hover:bg-white/10">
                <i className="fas fa-home mr-2"></i>
                Dashboard
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('transactions')} className="text-white hover:bg-white/10">
                <i className="fas fa-list mr-2"></i>
                Transações
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('reports')} className="text-white hover:bg-white/10">
                <i className="fas fa-chart-bar mr-2"></i>
                Relatórios
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('profile')} className="text-white hover:bg-white/10">
                <i className="fas fa-user mr-2"></i>
                Perfil
              </DropdownMenuItem>
              
              <DropdownMenuSeparator className="bg-white/20" />
              
              <DropdownMenuItem onClick={() => onNavigate('coupleProfile')} className="text-white hover:bg-white/10">
                <i className="fas fa-heart mr-2"></i>
                Perfil do Casal
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('quotes')} className="text-white hover:bg-white/10">
                <i className="fas fa-quote-left mr-2"></i>
                Frases de Amor
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('dreams')} className="text-white hover:bg-white/10">
                <i className="fas fa-star mr-2"></i>
                Pote dos Sonhos
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('challenges')} className="text-white hover:bg-white/10">
                <i className="fas fa-trophy mr-2"></i>
                Desafios do Casal
              </DropdownMenuItem>
              
              <DropdownMenuSeparator className="bg-white/20" />
              
              <DropdownMenuItem onClick={() => onNavigate('expenses')} className="text-white hover:bg-white/10">
                <i className="fas fa-receipt mr-2"></i>
                Gastos Compartilhados
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('health')} className="text-white hover:bg-white/10">
                <i className="fas fa-heartbeat mr-2"></i>
                Saúde Financeira
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('overview')} className="text-white hover:bg-white/10">
                <i className="fas fa-chart-line mr-2"></i>
                Visão Mensal
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onNavigate('goals')} className="text-white hover:bg-white/10">
                <i className="fas fa-bullseye mr-2"></i>
                Metas
              </DropdownMenuItem>
              
              <DropdownMenuSeparator className="bg-white/20" />
              
              <DropdownMenuItem onClick={() => onNavigate('notifications')} className="text-white hover:bg-white/10">
                <i className="fas fa-bell mr-2"></i>
                Notificações Românticas
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => onNavigate('chat')} className="text-white hover:bg-white/10">
                <i className="fas fa-comments mr-2"></i>
                Chat do Casal
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => onNavigate('assistant')} className="text-white hover:bg-white/10">
                <i className="fas fa-robot mr-2"></i>
                Assistente IA
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => onNavigate('recurring')} className="text-white hover:bg-white/10">
                <i className="fas fa-calendar-alt mr-2"></i>
                Contas Recorrentes
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={onOpenSettings} className="text-white hover:bg-white/10">
                <i className="fas fa-cog mr-2"></i>
                Configurações
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        {/* Balance Display */}
        <div className="text-center mb-6">
          <p className="text-sm opacity-90 mb-2">Saldo Total do Casal</p>
          <div 
            className="flex items-center justify-center space-x-3 cursor-pointer hover-lift" 
            onClick={toggleBalanceVisibility}
            data-testid="button-toggle-balance"
          >
            {balanceVisible ? (
              <span className="text-4xl font-bold text-white" data-testid="text-balance">
                {formatCurrency(summary?.totalBalance ?? 0)}
              </span>
            ) : (
              <div className="text-4xl font-bold balance-hidden text-white" data-testid="text-balance-hidden">
                ••••••
              </div>
            )}
            <i className={`fas ${balanceVisible ? 'fa-eye' : 'fa-eye-slash'} text-lg opacity-75 hover:opacity-100 transition-opacity`}></i>
          </div>
        </div>
        
        {/* Quick Actions */}
        <div className="flex justify-around space-x-4">
          <button 
            className="flex flex-col items-center p-4 rounded-2xl glass-card hover-lift transition-all flex-1" 
            onClick={onAddIncome}
            data-testid="button-add-income"
          >
            <i className="fas fa-plus-circle text-2xl mb-2"></i>
            <span className="text-sm font-medium">Adicionar</span>
          </button>
          <button 
            className="flex flex-col items-center p-4 rounded-2xl glass-card hover-lift transition-all flex-1" 
            onClick={onAddExpense}
            data-testid="button-add-expense"
          >
            <i className="fas fa-minus-circle text-2xl mb-2"></i>
            <span className="text-sm font-medium">Gastar</span>
          </button>
          <button 
            className="flex flex-col items-center p-4 rounded-2xl glass-card hover-lift transition-all flex-1" 
            onClick={onTransfer}
            data-testid="button-transfer"
          >
            <i className="fas fa-exchange-alt text-2xl mb-2"></i>
            <span className="text-sm font-medium">Transferir</span>
          </button>
        </div>
      </div>
    </header>
  );
}
