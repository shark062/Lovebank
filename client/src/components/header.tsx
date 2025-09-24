import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

interface HeaderProps {
  onOpenSettings: () => void;
  onAddIncome: () => void;
  onAddExpense: () => void;
  onTransfer: () => void;
}

export default function Header({ onOpenSettings, onAddIncome, onAddExpense, onTransfer }: HeaderProps) {
  const [balanceVisible, setBalanceVisible] = useState(true);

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
    <header className="gradient-bg text-primary-foreground p-6 rounded-b-lg relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-4 left-4 w-8 h-8 bg-white rounded-full"></div>
        <div className="absolute top-12 right-8 w-4 h-4 bg-white rounded-full"></div>
        <div className="absolute bottom-8 left-12 w-6 h-6 bg-white rounded-full"></div>
        <div className="absolute bottom-4 right-4 w-3 h-3 bg-white rounded-full"></div>
      </div>

      <div className="relative z-10">
        {/* Header Top */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-2">
            <i className="fas fa-heart text-2xl pulse-gentle"></i>
            <h1 className="text-xl font-bold">Casal Finance</h1>
          </div>
          <button 
            className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors" 
            onClick={onOpenSettings}
            data-testid="button-settings"
          >
            <i className="fas fa-cog text-lg"></i>
          </button>
        </div>
        
        {/* Balance Display */}
        <div className="text-center mb-6">
          <p className="text-sm opacity-90 mb-2">Saldo Total do Casal</p>
          <div 
            className="flex items-center justify-center space-x-3 cursor-pointer" 
            onClick={toggleBalanceVisibility}
            data-testid="button-toggle-balance"
          >
            {balanceVisible ? (
              <span className="text-3xl font-bold" data-testid="text-balance">
                {summary ? formatCurrency(summary.totalBalance) : formatCurrency(5247.89)}
              </span>
            ) : (
              <div className="text-3xl font-bold balance-hidden" data-testid="text-balance-hidden">
                ••••••
              </div>
            )}
            <i className={`fas ${balanceVisible ? 'fa-eye' : 'fa-eye-slash'} text-lg opacity-75 hover:opacity-100 transition-opacity`}></i>
          </div>
        </div>
        
        {/* Quick Actions */}
        <div className="flex justify-around space-x-4">
          <button 
            className="flex flex-col items-center p-3 rounded-lg bg-white/20 hover:bg-white/30 transition-all hover:-translate-y-1 flex-1" 
            onClick={onAddIncome}
            data-testid="button-add-income"
          >
            <i className="fas fa-plus-circle text-xl mb-1"></i>
            <span className="text-xs font-medium">Adicionar</span>
          </button>
          <button 
            className="flex flex-col items-center p-3 rounded-lg bg-white/20 hover:bg-white/30 transition-all hover:-translate-y-1 flex-1" 
            onClick={onAddExpense}
            data-testid="button-add-expense"
          >
            <i className="fas fa-minus-circle text-xl mb-1"></i>
            <span className="text-xs font-medium">Gastar</span>
          </button>
          <button 
            className="flex flex-col items-center p-3 rounded-lg bg-white/20 hover:bg-white/30 transition-all hover:-translate-y-1 flex-1" 
            onClick={onTransfer}
            data-testid="button-transfer"
          >
            <i className="fas fa-exchange-alt text-xl mb-1"></i>
            <span className="text-xs font-medium">Transferir</span>
          </button>
        </div>
      </div>
    </header>
  );
}
