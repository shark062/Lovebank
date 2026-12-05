import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getCurrentUser } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

function formatCurrency(amount: string | number): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number.isFinite(n) ? n : 0,
  );
}

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-BR");
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  rejected: "Rejeitado",
};

// Aparece no Dashboard sempre que houver algo para decidir ou acompanhar.
// Retorna null quando não há nenhum pedido — não ocupa espaço à toa.
export default function ExpenseApprovals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser();

  const { data: approvals = [] } = useQuery({
    queryKey: ["/api/expense-approvals"],
    queryFn: () => api.getExpenseApprovals(),
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      decision === "approve" ? api.approveExpense(id) : api.rejectExpense(id),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/expense-approvals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/financial-summary"] });
      toast({
        title: variables.decision === "approve" ? "Gasto aprovado" : "Gasto rejeitado",
        description:
          variables.decision === "approve"
            ? "A transação foi criada."
            : "O pedido foi descartado e nenhuma transação foi criada.",
      });
    },
    onError: () => {
      toast({ title: "Erro", description: "Não foi possível decidir este pedido.", variant: "destructive" });
    },
  });

  if (approvals.length === 0) return null;

  const pendingForMe = approvals.filter(
    (a) => a.status === "pending" && a.requesterId !== currentUser?.id,
  );
  const myPending = approvals.filter(
    (a) => a.status === "pending" && a.requesterId === currentUser?.id,
  );
  const decided = approvals.filter((a) => a.status !== "pending").slice(0, 3);

  return (
    <section className="mb-6" data-testid="expense-approvals">
      <h2 className="text-lg font-semibold mb-3">Aprovações pendentes</h2>

      {pendingForMe.length === 0 && myPending.length === 0 && (
        <p className="text-sm text-muted-foreground mb-2">Nenhum pedido pendente no momento.</p>
      )}

      {pendingForMe.map((a) => (
        <div key={a.id} className="bg-card rounded-xl p-4 shadow-lg border border-border mb-2">
          <p className="font-medium text-sm">
            {a.requesterName} quer gastar {formatCurrency(a.amount)}
          </p>
          <p className="text-xs text-muted-foreground mb-3">
            {a.description} • {formatDate(a.createdAt)}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => decideMutation.mutate({ id: a.id, decision: "approve" })}
              disabled={decideMutation.isPending}
              data-testid={`button-approve-${a.id}`}
            >
              Aprovar
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-destructive"
              onClick={() => decideMutation.mutate({ id: a.id, decision: "reject" })}
              disabled={decideMutation.isPending}
              data-testid={`button-reject-${a.id}`}
            >
              Rejeitar
            </Button>
          </div>
        </div>
      ))}

      {myPending.map((a) => (
        <div key={a.id} className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mb-2">
          <p className="text-sm">
            Aguardando aprovação do parceiro: <strong>{a.description}</strong> — {formatCurrency(a.amount)}
          </p>
          {!a.approverId && (
            <p className="text-xs text-muted-foreground mt-1">
              Ainda não há parceiro vinculado para aprovar. Vincule o casal pelo código no Chat do Casal.
            </p>
          )}
        </div>
      ))}

      {decided.map((a) => (
        <p key={a.id} className="text-xs text-muted-foreground">
          {a.description} — {formatCurrency(a.amount)} • {STATUS_LABELS[a.status] ?? a.status}
        </p>
      ))}
    </section>
  );
}
