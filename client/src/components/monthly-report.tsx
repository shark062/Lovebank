import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { jsPDF } from "jspdf";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface MonthlyReportProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatCurrency(amount: number | string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number.isFinite(n) ? n : 0,
  );
}

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

const CATEGORY_NAMES: Record<string, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  moradia: "Moradia",
  entretenimento: "Entretenimento",
  saude: "Saúde",
  trabalho: "Trabalho",
  outros: "Outros",
};

export default function MonthlyReport({ isOpen, onClose }: MonthlyReportProps) {
  const { toast } = useToast();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const now = new Date();
  const monthLabel = now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const fileSuffix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const { data: summary } = useQuery({
    queryKey: ["/api/financial-summary"],
    queryFn: () => api.getFinancialSummary(),
    enabled: isOpen,
  });
  const { data: transactions = [] } = useQuery({
    queryKey: ["/api/transactions"],
    queryFn: () => api.getTransactions(),
    enabled: isOpen,
  });
  const { data: goals = [] } = useQuery({
    queryKey: ["/api/goals"],
    queryFn: () => api.getGoals(),
    enabled: isOpen,
  });

  // Só as transações deste mês (o resumo da API já é dos últimos 30 dias).
  const monthTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (!t.createdAt) return false;
      const d = new Date(t.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions]);

  const monthIncome = monthTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const monthExpenses = monthTransactions
    .filter((t) => t.type === "expense" || t.type === "transfer")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  if (!isOpen) return null;

  const exportCsv = () => {
    const header = ["Data", "Descrição", "Categoria", "Tipo", "Responsável", "Valor (R$)"].join(";");
    const lines = monthTransactions.map((t) =>
      [
        csvCell(formatDate(t.createdAt)),
        csvCell(t.description),
        csvCell(CATEGORY_NAMES[t.category] ?? t.category),
        csvCell(t.type === "income" ? "Receita" : t.type === "transfer" ? "Transferência" : "Despesa"),
        csvCell(t.person),
        csvCell(parseFloat(t.amount).toFixed(2).replace(".", ",")),
      ].join(";"),
    );
    const csv = [header, ...lines].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lovebank-relatorio-${fileSuffix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV exportado", description: `${monthTransactions.length} transações exportadas.` });
  };

  const exportPdf = () => {
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF();
      let y = 20;
      const line = (text: string, size = 11, bold = false) => {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(size);
        doc.text(text, 14, y);
        y += size > 14 ? 10 : 7;
      };
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text(`Lovebank — Relatório de ${monthLabel}`, 14, y);
      y += 12;
      line(`Receitas do mês: ${formatCurrency(monthIncome)}`, 12, true);
      line(`Despesas do mês: ${formatCurrency(monthExpenses)}`, 12, true);
      line(`Saldo do mês: ${formatCurrency(monthIncome - monthExpenses)}`, 12, true);
      line(
        `Saúde financeira: ${summary?.healthScore ?? 0}% — ${summary?.healthStatus ?? "—"}`,
        12,
      );
      y += 4;
      line("Transações do mês", 14, true);
      if (monthTransactions.length === 0) {
        line("Nenhuma transação neste mês.", 11);
      } else {
        for (const t of monthTransactions) {
          const sign = t.type === "income" ? "+" : "-";
          line(
            `${formatDate(t.createdAt)}  ${t.description}  (${CATEGORY_NAMES[t.category] ?? t.category} — ${t.person})  ${sign}${formatCurrency(t.amount)}`,
            10,
          );
        }
      }
      y += 4;
      line("Metas", 14, true);
      if (goals.length === 0) {
        line("Nenhuma meta cadastrada.", 11);
      } else {
        for (const g of goals) {
          const current = parseFloat(g.currentAmount ?? "0");
          const target = parseFloat(g.targetAmount);
          const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
          line(`${g.name}: ${formatCurrency(current)} de ${formatCurrency(target)} (${pct}%)`, 10);
        }
      }
      doc.save(`lovebank-relatorio-${fileSuffix}.pdf`);
      toast({ title: "PDF exportado", description: "O relatório mensal foi baixado." });
    } catch (error) {
      toast({
        title: "Erro ao gerar o PDF",
        description: error instanceof Error ? error.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-end"
      onClick={onClose}
      data-testid="monthly-report-overlay"
    >
      <div
        className="bg-card rounded-t-2xl w-full max-w-md mx-auto slide-up max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        data-testid="monthly-report"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-semibold capitalize" data-testid="text-report-title">
              Relatório de {monthLabel}
            </h2>
            <button
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              onClick={onClose}
              data-testid="button-close-report"
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Resumo real do mês, com as transações e metas do casal.
          </p>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-muted/40 rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Receitas do mês</p>
              <p className="text-lg font-bold text-green-600">{formatCurrency(monthIncome)}</p>
            </div>
            <div className="bg-muted/40 rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Despesas do mês</p>
              <p className="text-lg font-bold text-destructive">{formatCurrency(monthExpenses)}</p>
            </div>
            <div className="bg-muted/40 rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Saldo do mês</p>
              <p className="text-lg font-bold">{formatCurrency(monthIncome - monthExpenses)}</p>
            </div>
            <div className="bg-muted/40 rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Saúde financeira</p>
              <p className="text-lg font-bold">
                {summary?.healthScore ?? 0}% — {summary?.healthStatus ?? "—"}
              </p>
            </div>
          </div>

          <h3 className="font-medium mb-2">Transações do mês ({monthTransactions.length})</h3>
          <div className="space-y-2 mb-4 max-h-56 overflow-y-auto">
            {monthTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma transação neste mês.</p>
            ) : (
              monthTransactions.slice(0, 50).map((t) => (
                <div key={t.id} className="flex justify-between text-sm p-2 bg-muted/30 rounded-lg">
                  <span>
                    {t.description} • {formatDate(t.createdAt)}
                  </span>
                  <span className={t.type === "income" ? "text-green-600 font-semibold" : "text-destructive font-semibold"}>
                    {t.type === "income" ? "+" : "-"}
                    {formatCurrency(t.amount)}
                  </span>
                </div>
              ))
            )}
          </div>

          <h3 className="font-medium mb-2">Metas ({goals.length})</h3>
          <div className="space-y-2 mb-6">
            {goals.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma meta cadastrada.</p>
            ) : (
              goals.map((g) => {
                const current = parseFloat(g.currentAmount ?? "0");
                const target = parseFloat(g.targetAmount);
                const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                return (
                  <div key={g.id} className="text-sm p-2 bg-muted/30 rounded-lg">
                    <div className="flex justify-between">
                      <span>{g.name}</span>
                      <span className="font-semibold">{pct}%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(current)} de {formatCurrency(target)}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex gap-2">
            <Button onClick={exportCsv} variant="outline" className="flex-1" data-testid="button-export-csv">
              Exportar CSV
            </Button>
            <Button onClick={exportPdf} disabled={isGeneratingPdf} className="flex-1" data-testid="button-export-pdf">
              {isGeneratingPdf ? "Gerando…" : "Exportar PDF"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
