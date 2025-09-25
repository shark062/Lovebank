
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function DreamJar() {
  const [dreams] = useState([
    {
      id: 1,
      title: "Lua de Mel em Paris",
      target: 15000,
      saved: 8500,
      icon: "fas fa-plane",
      color: "from-pink-400 to-red-400"
    },
    {
      id: 2,
      title: "Casa Própria",
      target: 80000,
      saved: 25000,
      icon: "fas fa-home",
      color: "from-blue-400 to-blue-600"
    },
    {
      id: 3,
      title: "Carro Novo",
      target: 45000,
      saved: 12000,
      icon: "fas fa-car",
      color: "from-green-400 to-green-600"
    }
  ]);

  const [selectedDream, setSelectedDream] = useState(0);
  const dream = dreams[selectedDream];
  const progress = (dream.saved / dream.target) * 100;
  const remaining = dream.target - dream.saved;

  return (
    <Card className="mb-6 border-2 border-black/10 shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center text-black">
          <i className="fas fa-star text-yellow-500 mr-2 drop-shadow-sm"></i>
          Pote dos Sonhos
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Dream Selection */}
        <div className="flex space-x-2 mb-4 overflow-x-auto">
          {dreams.map((dreamItem, index) => (
            <button
              key={dreamItem.id}
              onClick={() => setSelectedDream(index)}
              className={`flex-shrink-0 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                selectedDream === index
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <i className={`${dreamItem.icon} mr-1`}></i>
              {dreamItem.title}
            </button>
          ))}
        </div>

        {/* Selected Dream Details */}
        <div className="text-center">
          <div className={`w-20 h-20 mx-auto mb-3 rounded-full bg-gradient-to-r ${dream.color} flex items-center justify-center`}>
            <i className={`${dream.icon} text-white text-2xl`}></i>
          </div>

          <h3 className="font-semibold text-lg mb-2">{dream.title}</h3>
          
          <div className="bg-muted rounded-lg p-3 mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Economizado</span>
              <span className="font-medium">R$ {dream.saved.toLocaleString()}</span>
            </div>
            <div className="w-full bg-background rounded-full h-3 mb-2">
              <div 
                className={`h-3 rounded-full bg-gradient-to-r ${dream.color} transition-all duration-500`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{progress.toFixed(1)}% concluído</span>
              <span>Meta: R$ {dream.target.toLocaleString()}</span>
            </div>
          </div>

          <div className="bg-accent rounded-lg p-3 mb-4">
            <div className="text-sm text-accent-foreground">
              <strong>Faltam R$ {remaining.toLocaleString()}</strong>
            </div>
            <div className="text-xs text-accent-foreground/70">
              Economizando R$ 500/mês = {Math.ceil(remaining / 500)} meses restantes
            </div>
          </div>

          <div className="flex space-x-2">
            <Button className="flex-1" size="sm">
              <i className="fas fa-plus mr-2"></i>
              Adicionar R$
            </Button>
            <Button variant="outline" size="sm">
              <i className="fas fa-chart-line"></i>
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 pt-3 border-t border-border">
          <div className="text-xs text-muted-foreground text-center mb-2">Adicição rápida</div>
          <div className="flex space-x-2">
            {[50, 100, 250, 500].map((amount) => (
              <Button
                key={amount}
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
              >
                R$ {amount}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
