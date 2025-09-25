import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Transaction } from "@shared/schema";

export default function RecentTransactions() {
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["/api/transactions"],
    queryFn: () => api.getTransactions(),
  });

  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(numAmount);
  };

  const formatDate = (dateInput: string | Date | null | undefined) => {
    if (!dateInput) return 'Data não disponível';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hoje';
    if (diffDays === 1) return 'Ontem';
    if (diffDays <= 7) return `${diffDays} dias atrás`;

    return date.toLocaleDateString('pt-BR');
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      alimentacao: 'fas fa-shopping-cart',
      transporte: 'fas fa-car',
      moradia: 'fas fa-home',
      entretenimento: 'fas fa-gamepad',
      saude: 'fas fa-heart',
      trabalho: 'fas fa-money-bill-wave',
      outros: 'fas fa-tag',
    };
    return icons[category] || 'fas fa-tag';
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      alimentacao: 'bg-accent text-accent-foreground',
      transporte: 'bg-blue-100 text-blue-600',
      moradia: 'bg-green-100 text-green-600',
      entretenimento: 'bg-purple-100 text-purple-600',
      saude: 'bg-red-100 text-red-600',
      trabalho: 'bg-green-100 text-green-600',
      outros: 'bg-gray-100 text-gray-600',
    };
    return colors[category] || 'bg-gray-100 text-gray-600';
  };

  const getCategoryName = (category: string) => {
    const names: Record<string, string> = {
      alimentacao: 'Alimentação',
      transporte: 'Transporte',
      moradia: 'Moradia',
      entretenimento: 'Entretenimento',
      saude: 'Saúde',
      trabalho: 'Trabalho',
      outros: 'Outros',
    };
    return names[category] || 'Outros';
  };

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Transações Recentes</h2>
        </div>
        <div className="glass-card rounded-2xl shadow-2xl border border-white/20 relative overflow-hidden">
          <div className="floating-decoration" style={{ top: '10%', left: '8%', width: '15px', height: '15px', animationDelay: '2s' }} />
          <div className="p-4 relative z-10">
            <div className="space-y-4 animate-pulse">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-black/10 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-black/10 rounded mb-1"></div>
                    <div className="h-3 bg-black/10 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 bg-black/10 rounded w-20"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Transações Recentes</h2>
        <button className="text-sm text-primary font-medium hover:underline" data-testid="button-view-all-transactions">
          Ver todas
        </button>
      </div>

      <div className="glass-card rounded-2xl shadow-2xl border border-white/20 relative overflow-hidden">
          <div className="floating-decoration" style={{ top: '10%', left: '8%', width: '15px', height: '15px', animationDelay: '2s' }} />
          <div className="p-4 relative z-10">
            {transactions.length === 0 ? (
              <div className="text-center py-8 text-white/70" data-testid="text-no-transactions">
                <i className="fas fa-receipt text-4xl mb-4 opacity-50"></i>
                <p>Nenhuma transação encontrada</p>
                <p className="text-sm">Adicione sua primeira transação para começar</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-72 overflow-y-auto transaction-scroll">
                {transactions.slice(0, 5).map((transaction: Transaction) => (
                  <div
                    key={transaction.id}
                    className="transaction-item flex items-center justify-between p-2 hover:bg-black/10 rounded-lg transition-colors"
                    data-testid={`transaction-item-${transaction.id}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getCategoryColor(transaction.category)}`}>
                        <i className={getCategoryIcon(transaction.category)}></i>
                      </div>
                      <div>
                        <h4 className="font-medium text-sm text-white" data-testid={`text-transaction-description-${transaction.id}`}>
                          {transaction.description}
                        </h4>
                        <p className="text-xs text-white/70" data-testid={`text-transaction-date-${transaction.id}`}>
                          {formatDate(transaction.createdAt!)} • {transaction.person}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${transaction.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}
                        data-testid={`text-transaction-amount-${transaction.id}`}
                      >
                        {transaction.type === 'expense' ? '-' : '+'}{formatCurrency(transaction.amount)}
                      </p>
                      <p className="text-xs text-white/70" data-testid={`text-transaction-category-${transaction.id}`}>
                        {getCategoryName(transaction.category)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
    </section>
  );
}