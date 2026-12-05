import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/api";

type Dream = {
  id: number;
  title: string;
  target: number;
  saved: number;
  icon: string;
  color: string;
};

const DEFAULT_DREAMS: Dream[] = [
  {
    id: 1,
    title: "Primeiro Sonho",
    target: 1000,
    saved: 0,
    icon: "fas fa-star",
    color: "from-pink-400 to-red-400"
  }
];

function loadDreams(): Dream[] {
  try {
    const user = getCurrentUser();
    const key = user?.id ? `lovebank:dreams:${user.id}` : "lovebank:dreams:anon";
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_DREAMS;
    const parsed = JSON.parse(raw) as Dream[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DREAMS;
  } catch {
    return DEFAULT_DREAMS;
  }
}

function saveDreams(dreams: Dream[]) {
  try {
    const user = getCurrentUser();
    const key = user?.id ? `lovebank:dreams:${user.id}` : "lovebank:dreams:anon";
    localStorage.setItem(key, JSON.stringify(dreams));
  } catch {
    // localStorage indisponível: mantém só em memória
  }
}

export default function DreamJar() {
  const [dreams, setDreams] = useState<Dream[]>(loadDreams);

  const [selectedDream, setSelectedDream] = useState(0);

  const addToDream = (amount: number) => {
    if (!dreams[selectedDream]) return;
    const updated = dreams.map((d, i) =>
      i === selectedDream ? { ...d, saved: Math.min(d.saved + amount, d.target) } : d,
    );
    setDreams(updated);
    saveDreams(updated);
  };

  // Handle the case where dreams array is empty
  const dream = dreams.length > 0 ? dreams[selectedDream] : null;

  let progress = 0;
  let remaining = 0;
  let dreamColor = "from-gray-400 to-gray-600"; // Default color for empty state
  let dreamIcon = "fas fa-question"; // Default icon for empty state

  if (dream) {
    progress = (dream.saved / dream.target) * 100;
    remaining = dream.target - dream.saved;
    dreamColor = dream.color;
    dreamIcon = dream.icon;
  }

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
          {dreams.length === 0 ? (
            <p className="text-white/60">Nenhum sonho adicionado ainda.</p>
          ) : (
            dreams.map((dreamItem, index) => (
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
            ))
          )}
        </div>

        {/* Selected Dream Details */}
        <div className="text-center">
          <div className={`w-20 h-20 mx-auto mb-3 rounded-full bg-gradient-to-r ${dreamColor} flex items-center justify-center logo-pulse shadow-2xl border-2 border-black/10`}>
            <i className={`${dreamIcon} text-white text-2xl`}></i>
          </div>

          <h3 className="font-semibold text-lg mb-2 text-white">{dream ? dream.title : "Seu Sonho"}</h3>

          <div className="glass-card rounded-2xl p-4 mb-4 border border-white/20">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-white/80">Economizado</span>
              <span className="font-medium text-white">{dream ? `R$ ${dream.saved.toLocaleString()}` : "R$ 0"}</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-3 mb-2 border border-black/10">
              <div 
                className={`h-3 rounded-full bg-gradient-to-r ${dreamColor} transition-all duration-500 shadow-lg`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-white/70">
              <span>{dream ? `${progress.toFixed(1)}% concluído` : "0.0% concluído"}</span>
              <span>Meta: {dream ? `R$ ${dream.target.toLocaleString()}` : "R$ 0"}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-3 mb-4 border border-white/20">
            <div className="text-sm text-white">
              <strong>Faltam {dream ? `R$ ${remaining.toLocaleString()}` : "R$ 0"}</strong>
            </div>
          </div>

          <div className="flex space-x-2">
            <Button
              className="flex-1 btn-primary shadow-lg border border-black/10"
              size="sm"
              disabled={dreams.length === 0}
              onClick={() => addToDream(100)}
            >
              <i className="fas fa-plus mr-2"></i>
              Adicionar R$ 100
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
                disabled={dreams.length === 0}
                onClick={() => addToDream(amount)}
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