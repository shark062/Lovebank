import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { EmojiText } from "@/lib/emoji";

export default function FinancialHealth() {
  const { data: summary } = useQuery({
    queryKey: ["/api/financial-summary"],
    queryFn: () => api.getFinancialSummary(),
  });

  // Sem dados reais, mostra 0 — nunca valores inventados.
  const healthScore = summary?.healthScore ?? 0;
  const healthStatus = summary?.healthStatus ?? "Sem dados ainda";
  const totalIncome = summary?.monthlyIncome ?? 0;
  const totalExpenses = summary?.monthlyExpenses ?? 0;
  const savings = totalIncome - totalExpenses;
  const savingsPercentage = totalIncome > 0 ? ((savings / totalIncome) * 100) : 0;
  const expensesPercentage = totalIncome > 0 ? ((totalExpenses / totalIncome) * 100) : 0;

  // Calcular o círculo SVG
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (healthScore / 100) * circumference;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <section className="mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Saúde Financeira do Casal</h2>
        <button className="text-sm text-primary font-medium hover:underline" data-testid="button-health-details">
          Ver detalhes
        </button>
      </div>

      <div className="glass-card rounded-2xl p-6 shadow-2xl border border-white/20 relative overflow-hidden">
        <div className="floating-decoration" style={{ top: '20%', right: '15%', width: '20px', height: '20px', animationDelay: '1s' }} />
        <div className="floating-decoration" style={{ bottom: '25%', left: '12%', width: '15px', height: '15px', animationDelay: '4s' }} />

        {/* Circular Progress Chart */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative w-48 h-48 mb-4">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
              {/* Background circle */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                stroke="#f3f4f6"
                strokeWidth="12"
                fill="transparent"
              />
              {/* Progress circle */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                stroke={healthScore >= 70 ? "#10b981" : healthScore >= 40 ? "#f59e0b" : "#ef4444"}
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>

            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-2xl font-bold text-white" data-testid="text-health-score">
                {healthScore}%
              </div>
              <div className="text-sm text-white/70 text-center" data-testid="text-health-status">
                {healthStatus}
              </div>
            </div>
          </div>
        </div>

        {/* Financial Statistics */}
        <div className="space-y-3">
          {/* Income */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-sm text-white/80">Receitas mensais:</span>
            </div>
            <span className="font-semibold text-green-600">
              {formatCurrency(totalIncome)}
            </span>
          </div>

          {/* Expenses */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-sm text-white/80">Gastos mensais:</span>
            </div>
            <span className="font-semibold text-red-600">
              {formatCurrency(totalExpenses)} ({Math.round(expensesPercentage)}%)
            </span>
          </div>

          {/* Savings */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-sm text-white/80">Economia mensal:</span>
            </div>
            <span className={`font-semibold ${savings >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {formatCurrency(savings)} ({Math.round(savingsPercentage)}%)
            </span>
          </div>
        </div>

        {/* Status Message */}
        <div className="mt-4 p-3 rounded-lg bg-white/10 border border-white/10">
          <p className="text-sm text-white/70 text-center">
            {healthScore >= 80 && (
              <EmojiText text="🎉 Parabéns! Vocês estão com uma saúde financeira excelente!" />
            )}
            {healthScore >= 60 && healthScore < 80 && (
              <EmojiText text="👍 Muito bem! Vocês estão no caminho certo!" />
            )}
            {healthScore >= 40 && healthScore < 60 && (
              <EmojiText text="⚠️ Atenção! Algumas melhorias são necessárias." />
            )}
            {healthScore < 40 && (
              <EmojiText text="🚨 Cuidado! É hora de revisar os gastos do casal." />
            )}
          </p>
        </div>
      </div>
    </section>
  );
}