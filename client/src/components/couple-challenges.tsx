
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
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <i className="fas fa-trophy text-yellow-500 mr-2"></i>
          Desafio do Casal
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-center">
          <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${
            isCompleted ? 'bg-green-100' : 'bg-primary/10'
          }`}>
            <i className={`${challenge.icon} text-2xl ${
              isCompleted ? 'text-green-600' : 'text-primary'
            }`}></i>
          </div>
          
          <h3 className="font-semibold text-foreground mb-2">{challenge.title}</h3>
          <p className="text-sm text-muted-foreground mb-3">{challenge.description}</p>
          
          <div className="bg-accent rounded-lg p-2 mb-4">
            <span className="text-sm font-medium text-accent-foreground">
              🎁 {challenge.reward}
            </span>
          </div>

          <div className="flex space-x-2">
            {!isCompleted ? (
              <Button 
                onClick={() => handleCompleteChallenge(challenge.id)}
                className="flex-1"
                size="sm"
              >
                <i className="fas fa-check mr-2"></i>
                Completar
              </Button>
            ) : (
              <div className="flex-1 bg-green-100 text-green-700 rounded-md py-2 px-3 text-sm font-medium">
                <i className="fas fa-check-circle mr-2"></i>
                Concluído!
              </div>
            )}
            
            <Button 
              onClick={nextChallenge}
              variant="outline"
              size="sm"
            >
              <i className="fas fa-arrow-right"></i>
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border">
          <div className="text-center">
            <span className="text-xs text-muted-foreground">
              Desafios concluídos: {completedChallenges.length}/{challenges.length}
            </span>
            <div className="w-full bg-muted rounded-full h-2 mt-1">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${(completedChallenges.length / challenges.length) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
