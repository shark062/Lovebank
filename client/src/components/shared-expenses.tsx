
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { SharedExpense } from "@shared/schema";

export default function SharedExpenses() {
  const [expenses, setExpenses] = useState<SharedExpense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast } = useToast();

  const [newExpense, setNewExpense] = useState({
    category: "",
    description: "",
    partner1Amount: "",
    partner2Amount: "",
    partner1Name: "Maria",
    partner2Name: "João",
    icon: "fas fa-shopping-cart"
  });

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      setIsLoading(true);
      const userId = "28189618-4d20-44d1-8065-40f1664e6cc0"; // Usar um ID de usuário válido
      const response = await fetch(`/api/shared-expenses/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setExpenses(data);
      }
    } catch (error) {
      console.error("Error fetching expenses:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os gastos compartilhados",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddExpense = async () => {
    if (!newExpense.category || !newExpense.description || !newExpense.partner1Amount || !newExpense.partner2Amount) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch("/api/shared-expenses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...newExpense,
          userId: "28189618-4d20-44d1-8065-40f1664e6cc0",
          partner1Amount: parseFloat(newExpense.partner1Amount),
          partner2Amount: parseFloat(newExpense.partner2Amount),
        }),
      });

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Gasto compartilhado adicionado com sucesso!",
        });
        setIsModalOpen(false);
        setNewExpense({
          category: "",
          description: "",
          partner1Amount: "",
          partner2Amount: "",
          partner1Name: "Maria",
          partner2Name: "João",
          icon: "fas fa-shopping-cart"
        });
        fetchExpenses();
      } else {
        throw new Error("Failed to add expense");
      }
    } catch (error) {
      console.error("Error adding expense:", error);
      toast({
        title: "Erro",
        description: "Não foi possível adicionar o gasto",
        variant: "destructive",
      });
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      const response = await fetch(`/api/shared-expenses/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Gasto removido com sucesso!",
        });
        fetchExpenses();
      } else {
        throw new Error("Failed to delete expense");
      }
    } catch (error) {
      console.error("Error deleting expense:", error);
      toast({
        title: "Erro",
        description: "Não foi possível remover o gasto",
        variant: "destructive",
      });
    }
  };

  const calculateBalance = () => {
    const totals = expenses.reduce((acc, expense) => ({
      partner1: acc.partner1 + parseFloat(expense.partner1Amount),
      partner2: acc.partner2 + parseFloat(expense.partner2Amount)
    }), { partner1: 0, partner2: 0 });

    const difference = totals.partner1 - totals.partner2;
    return { totals, difference };
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      "Supermercado": "fas fa-shopping-cart",
      "Combustível": "fas fa-gas-pump",
      "Restaurantes": "fas fa-utensils",
      "Entretenimento": "fas fa-gamepad",
      "Transporte": "fas fa-car",
      "Saúde": "fas fa-heart",
      "Casa": "fas fa-home",
      "Outros": "fas fa-receipt"
    };
    return icons[category] || "fas fa-receipt";
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <i className="fas fa-users text-primary"></i>
            <span>Gastos Compartilhados</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground">Carregando...</div>
        </CardContent>
      </Card>
    );
  }

  const { totals, difference } = calculateBalance();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <i className="fas fa-users text-primary"></i>
            <span>Gastos Compartilhados</span>
          </div>
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <i className="fas fa-plus mr-2"></i>
                Adicionar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Gasto Compartilhado</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="category">Categoria</Label>
                  <Select onValueChange={(value) => setNewExpense({...newExpense, category: value, icon: getCategoryIcon(value)})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Supermercado">Supermercado</SelectItem>
                      <SelectItem value="Combustível">Combustível</SelectItem>
                      <SelectItem value="Restaurantes">Restaurantes</SelectItem>
                      <SelectItem value="Entretenimento">Entretenimento</SelectItem>
                      <SelectItem value="Transporte">Transporte</SelectItem>
                      <SelectItem value="Saúde">Saúde</SelectItem>
                      <SelectItem value="Casa">Casa</SelectItem>
                      <SelectItem value="Outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Input
                    id="description"
                    value={newExpense.description}
                    onChange={(e) => setNewExpense({...newExpense, description: e.target.value})}
                    placeholder="Descrição do gasto"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="partner1Amount">Valor - {newExpense.partner1Name}</Label>
                    <Input
                      id="partner1Amount"
                      type="number"
                      step="0.01"
                      value={newExpense.partner1Amount}
                      onChange={(e) => setNewExpense({...newExpense, partner1Amount: e.target.value})}
                      placeholder="0,00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="partner2Amount">Valor - {newExpense.partner2Name}</Label>
                    <Input
                      id="partner2Amount"
                      type="number"
                      step="0.01"
                      value={newExpense.partner2Amount}
                      onChange={(e) => setNewExpense({...newExpense, partner2Amount: e.target.value})}
                      placeholder="0,00"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAddExpense}>Adicionar Gasto</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Totals */}
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-600 font-medium">{totals.partner1 > 0 ? "Maria" : "Maria"}</p>
              <p className="text-lg font-bold text-blue-700">R$ {totals.partner1.toFixed(2)}</p>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <p className="text-sm text-purple-600 font-medium">{totals.partner2 > 0 ? "João" : "João"}</p>
              <p className="text-lg font-bold text-purple-700">R$ {totals.partner2.toFixed(2)}</p>
            </div>
          </div>

          {/* Balance */}
          <div className={`rounded-lg p-3 text-center ${
            difference > 0 ? 'bg-green-50' : difference < 0 ? 'bg-red-50' : 'bg-gray-50'
          }`}>
            <div className={`text-sm font-medium ${
              difference > 0 ? 'text-green-700' : difference < 0 ? 'text-red-700' : 'text-gray-700'
            }`}>
              {difference === 0 
                ? "🎉 Vocês gastaram exatamente igual!"
                : difference > 0 
                  ? `João deve R$ ${Math.abs(difference).toFixed(2)} para Maria`
                  : `Maria deve R$ ${Math.abs(difference).toFixed(2)} para João`
              }
            </div>
          </div>

          {/* Expense Categories */}
          <div className="space-y-2">
            {expenses.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <i className="fas fa-receipt text-3xl mb-2"></i>
                <p>Nenhum gasto compartilhado ainda</p>
                <p className="text-sm">Adicione gastos para começar a organizar suas finanças a dois!</p>
              </div>
            ) : (
              expenses.map((expense) => (
                <div key={expense.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <i className={`${expense.icon} text-primary`}></i>
                    <div>
                      <p className="font-medium text-sm">{expense.category}</p>
                      <p className="text-xs text-muted-foreground">{expense.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-3 text-xs">
                      <span className="text-blue-600">M: R$ {parseFloat(expense.partner1Amount).toFixed(2)}</span>
                      <span className="text-purple-600">J: R$ {parseFloat(expense.partner2Amount).toFixed(2)}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteExpense(expense.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <i className="fas fa-trash text-xs"></i>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
