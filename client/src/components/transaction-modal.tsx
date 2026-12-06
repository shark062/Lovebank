import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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

const transactionSchema = z.object({
  amount: z
    .string()
    .min(1, "Valor é obrigatório")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, "Valor deve ser maior que zero"),
  description: z.string().min(1, "Descrição é obrigatória"),
  category: z.enum(["alimentacao", "transporte", "moradia", "entretenimento", "saude", "trabalho", "outros"]),
  person: z.string().min(1, "Selecione a pessoa responsável"),
});

type TransactionForm = z.infer<typeof transactionSchema>;

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "income" | "expense" | "transfer";
}

export default function TransactionModal({ isOpen, onClose, type }: TransactionModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPerson, setSelectedPerson] = useState("");
  // Responsáveis reais: o usuário logado e o parceiro cadastrado (se houver)
  const currentUser = getCurrentUser();
  const people = [currentUser?.name, currentUser?.partnerName].filter(
    (n): n is string => !!n,
  );

  const form = useForm<TransactionForm>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: "",
      description: "",
      category: "outros",
      person: "",
    },
  });

  const createTransactionMutation = useMutation({
    mutationFn: api.createTransaction,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/financial-summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/expense-approvals"] });
      if ("approvalRequired" in result && result.approvalRequired) {
        // Gasto acima do limite: não criou a transação — virou pedido
        // de aprovação para o parceiro decidir.
        toast({
          title: "Enviado para aprovação",
          description: result.message ?? "O parceiro precisa aprovar este gasto.",
        });
      } else {
        toast({
          title: "Transação adicionada",
          description: "A transação foi registrada com sucesso.",
        });
      }
      onClose();
      form.reset();
      setSelectedPerson("");
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Não foi possível adicionar a transação.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TransactionForm) => {
    createTransactionMutation.mutate({
      amount: data.amount,
      description: data.description,
      category: data.category,
      // "transfer" já existe no enum do banco — não converter para "expense"
      type,
      person: data.person,
      userId: currentUser?.id ?? "",
    });
  };

  const getModalTitle = () => {
    switch (type) {
      case "income":
        return "Adicionar Receita";
      case "expense":
        return "Adicionar Despesa";
      case "transfer":
        return "Fazer Transferência";
      default:
        return "Nova Transação";
    }
  };

  const categories = [
    { value: "alimentacao", label: "Alimentação" },
    { value: "transporte", label: "Transporte" },
    { value: "moradia", label: "Moradia" },
    { value: "entretenimento", label: "Entretenimento" },
    { value: "saude", label: "Saúde" },
    { value: "trabalho", label: "Trabalho" },
    { value: "outros", label: "Outros" },
  ];

  // Fecha com Escape, como o painel de Configurações. Antes o modal só
  // fechava pelo X ou tocando fora dele.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 z-50 flex items-end"
      onClick={onClose}
      data-testid="transaction-modal-overlay"
    >
      <div 
        className="bg-card rounded-t-2xl w-full max-w-md mx-auto slide-up"
        onClick={(e) => e.stopPropagation()}
        data-testid="transaction-modal"
      >
        <div className="p-6">
          {/* Modal Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold" data-testid="text-modal-title">
              {getModalTitle()}
            </h2>
            <button 
              className="p-2 hover:bg-muted rounded-lg transition-colors" 
              onClick={onClose}
              data-testid="button-close-modal"
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="amount">Valor</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">R$</span>
                <Input
                  {...form.register("amount")}
                  id="amount"
                  type="number"
                  step="0.01"
                  className="pl-8"
                  placeholder="0,00"
                  data-testid="input-amount"
                />
              </div>
              {form.formState.errors.amount && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.amount.message}
                </p>
              )}
            </div>
            
            <div>
              <Label htmlFor="description">Descrição</Label>
              <Input
                {...form.register("description")}
                id="description"
                placeholder="Ex: Supermercado, Salário..."
                data-testid="input-description"
              />
              {form.formState.errors.description && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>
            
            <div>
              <Label htmlFor="category">Categoria</Label>
              <Select onValueChange={(value) => form.setValue("category", value as any)}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.category && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.category.message}
                </p>
              )}
            </div>
            
            <div>
              <Label>Responsável</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                {people.length > 0 ? (
                  people.map((person) => (
                    <button
                      type="button"
                      key={person}
                      className={`p-3 border border-input rounded-lg hover:bg-accent transition-colors text-center ${
                        selectedPerson === person ? 'bg-accent' : ''
                      }`}
                      onClick={() => {
                        setSelectedPerson(person);
                        form.setValue("person", person);
                      }}
                      data-testid={`button-select-${person}`}
                    >
                      <i className="fas fa-user text-lg mb-1 block"></i>
                      <span className="text-sm">{person}</span>
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground col-span-2">
                    Faça login para registrar quem é o responsável.
                  </p>
                )}
              </div>
              {form.formState.errors.person && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.person.message}
                </p>
              )}
            </div>
            
            <Button 
              type="submit" 
              className="w-full" 
              disabled={createTransactionMutation.isPending}
              data-testid="button-submit-transaction"
            >
              {createTransactionMutation.isPending ? (
                <i className="fas fa-spinner fa-spin mr-2"></i>
              ) : (
                <i className="fas fa-plus mr-2"></i>
              )}
              Adicionar Transação
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
