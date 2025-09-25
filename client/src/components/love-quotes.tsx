import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";

export default function LoveQuotes() {
  const quotes = [
    "O amor não é apenas olhar um para o outro, é olhar juntos na mesma direção.",
    "Nas pequenas coisas do dia a dia, encontramos os maiores tesouros do amor.",
    "Juntos somos mais fortes, juntos nossos sonhos se tornam realidade.",
    "O dinheiro que guardamos hoje é o futuro que construímos juntos.",
    "Cada real economizado é um passo a mais rumo aos nossos sonhos.",
    "O verdadeiro amor se manifesta também no cuidado com nosso futuro financeiro."
  ];

  const [currentQuote, setCurrentQuote] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentQuote((prev) => (prev + 1) % quotes.length);
    }, 5000); // Reduzido para 5 segundos para transição mais dinâmica

    return () => clearInterval(interval);
  }, [quotes.length]);

  const nextQuote = () => {
    setCurrentQuote((prev) => (prev + 1) % quotes.length);
  };

  const prevQuote = () => {
    setCurrentQuote((prev) => (prev - 1 + quotes.length) % quotes.length);
  };

  return (
    <Card className="mb-6 glass-card border-white/20 shadow-2xl hover-lift relative overflow-hidden">
      <div className="floating-decoration" style={{ top: '20%', left: '10%', width: '15px', height: '15px', animationDelay: '1s' }} />
      <div className="floating-decoration" style={{ bottom: '20%', right: '15%', width: '12px', height: '12px', animationDelay: '3s' }} />

      <CardContent className="p-4 text-center relative z-10">
        <div className="flex items-center justify-center mb-3">
          <i className="fas fa-quote-left text-white/60 text-sm mr-2"></i>
          <i className="fas fa-heart text-white logo-pulse text-lg"></i>
          <i className="fas fa-quote-right text-white/60 text-sm ml-2"></i>
        </div>
        <p className="text-sm text-white italic font-medium leading-relaxed fade-in">
          {quotes[currentQuote]}
        </p>
        <div className="flex justify-between items-center mt-4">
          <button 
            onClick={prevQuote}
            className="p-2 hover:bg-white/10 rounded-full transition-all hover-lift border border-black/10"
            aria-label="Frase anterior"
          >
            <i className="fas fa-chevron-left text-white/80 text-xs"></i>
          </button>

          <div className="flex space-x-2">
            {quotes.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuote(index)}
                className={`w-2 h-2 rounded-full transition-all duration-300 hover:scale-125 border border-black/20 ${
                  index === currentQuote ? 'bg-white shadow-lg' : 'bg-white/30'
                }`}
                aria-label={`Ir para frase ${index + 1}`}
              />
            ))}
          </div>

          <button 
            onClick={nextQuote}
            className="p-2 hover:bg-white/10 rounded-full transition-all hover-lift border border-black/10"
            aria-label="Próxima frase"
          >
            <i className="fas fa-chevron-right text-white/80 text-xs"></i>
          </button>
        </div>
      </CardContent>
    </Card>
  );
}