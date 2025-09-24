
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SharedExpenses() {
  const [expenses] = useState([
    { id: 1, category: "Supermercado", partner1: 150, partner2: 120, icon: "fas fa-shopping-cart" },
    { id: 2, category: "Combustível", partner1: 80, partner2: 95, icon: "fas fa-gas-pump" },
    { id: 3, category: "Restaurantes", partner1: 200, partner2: 180, icon: "fas fa-utensils" },
    { id: 4, category: "Entretenimento", partner1: 90, partner2: 110, icon: "fas fa-gamepad" }
  ]);

  const calculateBalance = () => {
    const totals = expenses.reduce((acc, expense) => ({
      partner1: acc.partner1 + expense.partner1,
      partner2: acc.partner2 + expense.partner2
    }), { partner1: 0, partner2: 0 });

    const difference = totals.partner1 - totals.partner2;
    return { totals, difference };
  };

  const { totals, difference } = calculateBalance();

  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <i className="fas fa-balance-scale text-primary mr-2"></i>
          Divisão de Gastos
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <div className="text-lg font-bold text-blue-600">
              R$ {totals.partner1.toFixed(2)}
            </div>
            <div className="text-xs text-blue-500">Maria gastou</div>
          </div>
          <div className="bg-purple-50 rounded-lg p-3 text-center">
            <div className="text-lg font-bold text-purple-600">
              R$ {totals.partner2.toFixed(2)}
            </div>
            <div className="text-xs text-purple-500">João gastou</div>
          </div>
        </div>

        {/* Balance */}
        <div className={`rounded-lg p-3 mb-4 text-center ${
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
          {expenses.map((expense) => (
            <div key={expense.id} className="flex items-center justify-between p-2 bg-muted/30 rounded-lg">
              <div className="flex items-center space-x-2">
                <i className={`${expense.icon} text-primary text-sm`}></i>
                <span className="text-sm font-medium">{expense.category}</span>
              </div>
              <div className="flex space-x-3 text-xs">
                <span className="text-blue-600">M: R$ {expense.partner1}</span>
                <span className="text-purple-600">J: R$ {expense.partner2}</span>
              </div>
            </div>
          ))}
        </div>

        <Button className="w-full mt-4" size="sm">
          <i className="fas fa-plus mr-2"></i>
          Adicionar Gasto Compartilhado
        </Button>
      </CardContent>
    </Card>
  );
}
