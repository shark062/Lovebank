import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Goal } from "@shared/schema";

export default function Goals() {
  const { data: goals = [], isLoading } = useQuery({
    queryKey: ["/api/goals"],
    queryFn: () => api.getGoals(),
  });

  const formatCurrency = (amount: string | number | null) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : (amount || 0);
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(numAmount);
  };

  const calculateProgress = (current: string | number | null, target: string | number) => {
    const currentNum = typeof current === 'string' ? parseFloat(current) : (current || 0);
    const targetNum = typeof target === 'string' ? parseFloat(target) : target;
    return Math.min(Math.round((currentNum / targetNum) * 100), 100);
  };

  const getRemainingDays = (deadline: string | Date | null) => {
    if (!deadline) return null;
    const deadlineDate = typeof deadline === 'string' ? new Date(deadline) : deadline;
    const today = new Date();
    const diffTime = deadlineDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Metas do Casal</h2>
        </div>
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-card rounded-lg p-4 shadow-lg border border-border animate-pulse">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
                <div className="text-right">
                  <div className="h-6 bg-muted rounded w-20 mb-1"></div>
                  <div className="h-3 bg-muted rounded w-16"></div>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-2 mb-2"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Metas do Casal</h2>
        <button className="text-sm text-primary font-medium hover:underline" data-testid="button-manage-goals">
          Gerenciar
        </button>
      </div>
      
      <div className="space-y-4">
        {goals.length === 0 ? (
          <div className="bg-card rounded-lg p-4 shadow-lg border-2 border-black/10 text-center py-8 text-muted-foreground" data-testid="text-no-goals">
            <i className="fas fa-bullseye text-4xl mb-4 opacity-50 text-muted-foreground"></i>
            <p className="font-medium">Nenhuma meta definida</p>
            <p className="text-sm">Crie suas primeiras metas financeiras</p>
          </div>
        ) : (
          goals.map((goal: Goal) => {
            const progress = calculateProgress(goal.currentAmount, goal.targetAmount);
            const remainingDays = getRemainingDays(goal.deadline);
            
            return (
              <div key={goal.id} className="bg-card rounded-lg p-4 shadow-lg border-2 border-black/10" data-testid={`goal-item-${goal.id}`}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-medium" data-testid={`text-goal-name-${goal.id}`}>
                      {goal.name}
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid={`text-goal-deadline-${goal.id}`}>
                      {goal.deadline ? `Meta: ${new Date(goal.deadline).toLocaleDateString('pt-BR')}` : 'Sem prazo definido'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-primary" data-testid={`text-goal-current-${goal.id}`}>
                      {formatCurrency(goal.currentAmount)}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`text-goal-target-${goal.id}`}>
                      de {formatCurrency(goal.targetAmount)}
                    </p>
                  </div>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mb-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-500" 
                    style={{ width: `${progress}%` }}
                    data-testid={`progress-goal-${goal.id}`}
                  ></div>
                </div>
                <p className="text-xs text-muted-foreground" data-testid={`text-goal-progress-${goal.id}`}>
                  {remainingDays !== null ? `${remainingDays} dias restantes • ` : ''}{progress}% concluído
                </p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
