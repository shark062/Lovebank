
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function CoupleChallenge() {
  const [currentChallenge, setCurrentChallenge] = useState(0);
  const [completedChallenges, setCompletedChallenges] = useState<number[]>([]);

  const challenges = [
    {
      id: 1,
      title: "Desafio da Semana Sem Delivery",
      description: "Cozinhem juntos em casa por 7 dias seguidos",
      reward: "R$ 200 economizados",
      icon: "fas fa-utensils"
    },
    {
      id: 2,
      title: "Mês do Cafezinho em Casa",
      description: "Façam café em casa ao invés de comprar na rua",
      reward: "R$ 150 economizados",
      icon: "fas fa-coffee"
    },
    {
      id: 3,
      title: "Date Night Econômico",
      description: "Organizem um encontro romântico gastando menos de R$ 50",
      reward: "Diversão + economia",
      icon: "fas fa-heart"
    },
    {
      id: 4,
      title: "Desafio Cinema em Casa",
      description: "Assistam filmes em casa por um mês ao invés do cinema",
      reward: "R$ 120 economizados",
      icon: "fas fa-film"
    }
  ];

  const handleCompleteChallenge = (challengeId: number) => {
    if (!completedChallenges.includes(challengeId)) {
      setCompletedChallenges([...completedChallenges, challengeId]);
    }
  };

  const nextChallenge = () => {
    setCurrentChallenge((prev) => (prev + 1) % challenges.length);
  };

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
              🎁 {challenge.reward}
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
