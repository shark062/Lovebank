import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/api";
import { EmojiText } from "@/lib/emoji";

type Challenge = {
  id: number;
  icon: string;
  title: string;
  description: string;
  reward: string;
};

const CHALLENGES: Challenge[] = [
  {
    id: 1,
    icon: "fas fa-piggy-bank",
    title: "Semana sem delivery",
    description: "Cozinhem juntos por 7 dias e guardem o valor economizado.",
    reward: "Jantar romântico com o valor economizado",
  },
  {
    id: 2,
    icon: "fas fa-wallet",
    title: "Economize R$ 100 juntos",
    description: "Guardem R$ 100 nesta semana, cada um com a sua parte.",
    reward: "R$ 100 a mais no pote dos sonhos",
  },
  {
    id: 3,
    icon: "fas fa-receipt",
    title: "Registrem tudo por 3 dias",
    description: "Anotem cada gasto do casal por 3 dias seguidos.",
    reward: "Visão clara de para onde vai o dinheiro",
  },
  {
    id: 4,
    icon: "fas fa-bullseye",
    title: "Definam uma meta juntos",
    description: "Criem uma meta do casal com valor e prazo no app.",
    reward: "Primeiro passo para um sonho realizado",
  },
  {
    id: 5,
    icon: "fas fa-heart",
    title: "Dia sem gastar nada",
    description: "Passem um dia inteiro sem nenhum gasto — só o que já têm em casa.",
    reward: "Um dia de descanso sem culpa",
  },
];

export default function CoupleChallenge() {
  const [currentChallenge, setCurrentChallenge] = useState(0);
  const storageKey = (() => {
    try {
      return `lovebank:completed-challenges:${getCurrentUserId()}`;
    } catch {
      return "lovebank:completed-challenges:anon";
    }
  })();

  const [completedChallenges, setCompletedChallenges] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const challenges = CHALLENGES;

  const handleCompleteChallenge = (challengeId: number) => {
    if (!completedChallenges.includes(challengeId)) {
      const next = [...completedChallenges, challengeId];
      setCompletedChallenges(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // localStorage indisponível: mantém só em memória
      }
    }
  };

  const nextChallenge = () => {
    if (challenges.length === 0) return;
    setCurrentChallenge((prev) => (prev + 1) % challenges.length);
  };

  // Guarda contra lista vazia: sem desafio, mostra estado vazio em vez de crashar.
  if (challenges.length === 0) {
    return (
      <Card className="mb-6 glass-card border-white/20 shadow-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center text-white">
            <i className="fas fa-trophy text-yellow-300 mr-2"></i>
            Desafio do Casal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-white/80 text-center">Nenhum desafio disponível no momento.</p>
        </CardContent>
      </Card>
    );
  }

  const challenge = challenges[currentChallenge];
  const isCompleted = completedChallenges.includes(challenge.id);

  return (
    <Card className="mb-6 glass-card border-white/20 shadow-2xl hover-lift relative overflow-hidden">
      <div className="floating-decoration" style={{ top: '10%', left: '15%', width: '25px', height: '25px', animationDelay: '1.5s' }} />
      <div className="floating-decoration" style={{ bottom: '15%', right: '12%', width: '18px', height: '18px', animationDelay: '3.5s' }} />

      <CardHeader className="pb-3 relative z-10">
        <CardTitle className="text-lg flex items-center text-white">
          <i className="fas fa-trophy text-yellow-300 mr-2 logo-pulse"></i>
          Desafio do Casal
        </CardTitle>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-center">
          <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center border-2 border-black/10 shadow-2xl ${
            isCompleted ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-pink-500 to-purple-600'
          }`}>
            <i className={`${challenge.icon} text-2xl text-white`}></i>
          </div>

          <h3 className="font-semibold text-white mb-2">{challenge.title}</h3>
          <p className="text-sm text-white/80 mb-3">{challenge.description}</p>

          <div className="glass-card rounded-xl p-3 mb-4 border border-white/20">
            <span className="text-sm font-medium text-white">
              <EmojiText text={`🎁 ${challenge.reward}`} />
            </span>
          </div>

          <div className="flex space-x-2">
            {!isCompleted ? (
              <Button
                onClick={() => handleCompleteChallenge(challenge.id)}
                className="flex-1 btn-primary shadow-lg border border-black/10"
                size="sm"
              >
                <i className="fas fa-check mr-2"></i>
                Completar
              </Button>
            ) : (
              <div className="flex-1 bg-gradient-to-r from-green-400 to-green-600 text-white rounded-xl py-2 px-3 text-sm font-medium shadow-lg border border-black/10">
                <i className="fas fa-check-circle mr-2"></i>
                Concluído!
              </div>
            )}

            <Button
              onClick={nextChallenge}
              className="glass-card text-white hover:bg-white/10 border border-white/20"
              size="sm"
            >
              <i className="fas fa-arrow-right"></i>
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/20">
          <div className="text-center">
            <span className="text-xs text-white/70">
              Desafios concluídos: {completedChallenges.length}/{challenges.length}
            </span>
            <div className="w-full bg-white/20 rounded-full h-2 mt-1 border border-black/10">
              <div
                className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300 shadow-lg"
                style={{ width: `${(completedChallenges.length / challenges.length) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
