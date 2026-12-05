import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, getCurrentUser } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const FREQUENCY_LABELS: Record<string, string> = {
  daily: "Diária",
  weekly: "Semanal",
  monthly: "Mensal",
};

const CATEGORY_NAMES: Record<string, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  moradia: "Moradia",
  entretenimento: "Entretenimento",
  saude: "Saúde",
  trabalho: "Trabalho",
  outros: "Outros",
};

function formatCurrency(amount: string | number): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number.isFinite(n) ? n : 0,
  );
}

function formatDate(value: string | Date | null): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-BR");
}

export default function RecurringTransactions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("outros");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [nextDue, setNextDue] = useState(() => new Date().toISOString().split("T")[0]);

  const { data: recurring = [], isLoading } = useQuery({
    queryKey: ["/api/recurring-transactions"],
    queryFn: () => api.getRecurring(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createRecurring({
        amount,
        description: description.trim(),
        category: category as "alimentacao" | "transporte" | "moradia" | "entretenimento" | "saude" | "trabalho" | "outros",
        type,
        person: currentUser?.name ?? "Eu",
        frequency,
        nextDue: new Date(`${nextDue}T12:00:00`),
        active: true,
        userId: currentUser?.id ?? "",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recurring-transactions"] });
      toast({ title: "Recorrência criada", description: "Ela vai gerar a transação na data do vencimento." });
      setShowForm(false);
      setDescription("");
      setAmount("");
    },
    onError: () => {
      toast({ title: "Erro", description: "Não foi possível criar a recorrência.", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      api.updateRecurring(id, { active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/recurring-transactions"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteRecurring(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recurring-transactions"] });
      toast({ title: "Recorrência removida" });
    },
  });

  const processMutation = useMutation({
    mutationFn: () => api.processRecurring(),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["/api/recurring-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/financial-summary"] });
      toast({
        title: "Recorrências processadas",
        description: created > 0 ? `${created} transação(ões) vencida(s) criada(s).` : "Nenhuma conta vencida.",
      });
    },
  });

  const upcoming = recurring
    .filter((r) => r.active)
    .filter((r) => {
      const due = new Date(r.nextDue);
      const in7 = new Date();
      in7.setDate(in7.getDate() + 7);
      return due <= in7;
    })
    .sort((a, b) => new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime());

  return (
    <section className="mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Contas Recorrentes</h2>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => processMutation.mutate()} disabled={processMutation.isPending} data-testid="button-process-recurring">
            Processar vencidas
          </Button>
          <Button size="sm" onClick={() => setShowForm((v) => !v)} data-testid="button-new-recurring">
            {showForm ? "Fechar" : "Nova"}
          </Button>
        </div>
      </div>

      {upcoming.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mb-4">
          <p className="text-sm font-medium mb-2">⏰ Vencem nos próximos 7 dias</p>
          {upcoming.map((r) => (
            <p key={r.id} className="text-sm flex justify-between">
              <span>
                {r.description} • {formatDate(r.nextDue)}
              </span>
              <span className="font-semibold">{formatCurrency(r.amount)}</span>
            </p>
          ))}
        </div>
      )}

      {showForm && (
        <div className="bg-card rounded-xl p-4 shadow-lg border border-border space-y-3 mb-4">
          <div>
            <Label htmlFor="rec-description">Descrição</Label>
            <Input id="rec-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Aluguel, Netflix, Salário" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="rec-amount">Valor (R$)</Label>
              <Input id="rec-amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
            </div>
            <div>
              <Label>Próximo vencimento</Label>
              <Input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Categoria</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_NAMES).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as "income" | "expense")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Despesa</SelectItem>
                  <SelectItem value="income">Receita</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Frequência</Label>
              <Select value={frequency} onValueChange={(v) => setFrequency(v as "daily" | "weekly" | "monthly")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Diária</SelectItem>
                  <SelectItem value="weekly">Semanal</SelectItem>
                  <SelectItem value="monthly">Mensal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            className="w-full"
            disabled={!description.trim() || !amount || parseFloat(amount) <= 0 || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            data-testid="button-save-recurring"
          >
            Salvar recorrência
          </Button>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : recurring.length === 0 ? (
        <div className="bg-card rounded-xl p-4 shadow-lg border border-border text-center py-8 text-muted-foreground">
          <p className="font-medium">Nenhuma conta recorrente</p>
          <p className="text-sm">Crie aluguel, assinaturas ou salários para gerar as transações automaticamente.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {recurring.map((r) => (
            <div key={r.id} className="bg-card rounded-xl p-3 shadow-lg border border-border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{r.description}</p>
                <p className="text-xs text-muted-foreground">
                  {CATEGORY_NAMES[r.category] ?? r.category} • {FREQUENCY_LABELS[r.frequency]} • próximo: {formatDate(r.nextDue)}
                  {!r.active ? " • pausada" : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-semibold text-sm ${r.type === "income" ? "text-green-600" : "text-destructive"}`}>
                  {r.type === "income" ? "+" : "-"}
                  {formatCurrency(r.amount)}
                </span>
                <Button size="sm" variant="outline" onClick={() => toggleMutation.mutate({ id: r.id, active: !r.active })} data-testid={`button-toggle-recurring-${r.id}`}>
                  {r.active ? "Pausar" : "Ativar"}
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteMutation.mutate(r.id)} data-testid={`button-delete-recurring-${r.id}`}>
                  Excluir
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
