import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import MonthlyReport from "./monthly-report";

export default function MonthlyOverview() {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const { data: summary } = useQuery({
    queryKey: ["/api/financial-summary"],
    queryFn: () => api.getFinancialSummary(),
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Sem dados reais, mostra 0 — nunca valores inventados.
  const monthlyIncome = summary?.monthlyIncome ?? 0;
  const monthlyExpenses = summary?.monthlyExpenses ?? 0;

  return (
    <section className="mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Visão Mensal</h2>
        <button
          className="text-sm text-primary font-medium hover:underline"
          onClick={() => setIsReportOpen(true)}
          data-testid="button-view-report"
        >
          Ver relatório
        </button>
      </div>
      <MonthlyReport isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} />
      
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card rounded-lg p-4 shadow-lg border-2 border-black/10">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-muted-foreground">Receitas</h3>
            <i className="fas fa-arrow-up text-green-500 drop-shadow-sm"></i>
          </div>
          <p className="text-2xl font-bold text-green-600" data-testid="text-monthly-income">
            {formatCurrency(monthlyIncome)}
          </p>
          <p className="text-xs text-muted-foreground mt-1 font-medium">Últimos 30 dias</p>
        </div>

        <div className="bg-card rounded-lg p-4 shadow-lg border-2 border-black/10">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-muted-foreground">Despesas</h3>
            <i className="fas fa-arrow-down text-destructive drop-shadow-sm"></i>
          </div>
          <p className="text-2xl font-bold text-destructive" data-testid="text-monthly-expenses">
            {formatCurrency(monthlyExpenses)}
          </p>
          <p className="text-xs text-muted-foreground mt-1 font-medium">Últimos 30 dias</p>
        </div>
      </div>
    </section>
  );
}
