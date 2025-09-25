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
    <Card className="mb-6 glass-card border-white/20 shadow-2xl hover-lift relative overflow-hidden">
      <div className="floating-decoration" style={{ top: '15%', right: '10%', width: '18px', height: '18px', animationDelay: '0.5s' }} />
      <div className="floating-decoration" style={{ bottom: '25%', left: '8%', width: '22px', height: '22px', animationDelay: '2.5s' }} />

      <CardHeader className="pb-3 relative z-10">
        <CardTitle className="text-lg flex items-center text-white">
          <i className="fas fa-star text-yellow-300 mr-2 logo-pulse"></i>
          Pote dos Sonhos
        </CardTitle>
      </CardHeader>
      <CardContent className="relative z-10">
        {/* Dream Selection */}
        <div className="flex space-x-2 mb-4 overflow-x-auto">
          {dreams.map((dreamItem, index) => (
            <button
              key={dreamItem.id}
              onClick={() => setSelectedDream(index)}
              className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs font-medium transition-all hover-lift border border-black/10 ${
                selectedDream === index
                  ? 'btn-primary text-white shadow-lg'
                  : 'glass-card text-white/80 hover:bg-white/10'
              }`}
            >
              <i className={`${dreamItem.icon} mr-1`}></i>
              {dreamItem.title}
            </button>
          ))}
        </div>

        {/* Selected Dream Details */}
        <div className="text-center">
          <div className={`w-20 h-20 mx-auto mb-3 rounded-full bg-gradient-to-r ${dream.color} flex items-center justify-center logo-pulse shadow-2xl border-2 border-black/10`}>
            <i className={`${dream.icon} text-white text-2xl`}></i>
          </div>

          <h3 className="font-semibold text-lg mb-2 text-white">{dream.title}</h3>

          <div className="glass-card rounded-2xl p-4 mb-4 border border-white/20">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-white/80">Economizado</span>
              <span className="font-medium text-white">R$ {dream.saved.toLocaleString()}</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-3 mb-2 border border-black/10">
              <div 
                className={`h-3 rounded-full bg-gradient-to-r ${dream.color} transition-all duration-500 shadow-lg`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-white/70">
              <span>{progress.toFixed(1)}% concluído</span>
              <span>Meta: R$ {dream.target.toLocaleString()}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-3 mb-4 border border-white/20">
            <div className="text-sm text-white">
              <strong>Faltam R$ {remaining.toLocaleString()}</strong>
            </div>
            <div className="text-xs text-white/70">
              Economizando R$ 500/mês = {Math.ceil(remaining / 500)} meses restantes
            </div>
          </div>

          <div className="flex space-x-2">
            <Button className="flex-1 btn-primary shadow-lg border border-black/10" size="sm">
              <i className="fas fa-plus mr-2"></i>
              Adicionar R$
            </Button>
            <Button className="glass-card text-white hover:bg-white/10 border border-white/20" size="sm">
              <i className="fas fa-chart-line"></i>
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 pt-3 border-t border-white/20">
          <div className="text-xs text-white/70 text-center mb-2">Adicição rápida</div>
          <div className="flex space-x-2">
            {[50, 100, 250, 500].map((amount) => (
              <Button
                key={amount}
                className="flex-1 text-xs glass-card text-white hover:bg-white/10 border border-white/20"
                size="sm"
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