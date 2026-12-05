import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";

export default function LoveQuotes() {
  const quotes = [
    {
      text: "O amor é a única riqueza que cresce quando é dividida.",
      author: "Antoine de Saint-Exupéry",
      category: "inspiração"
    },
    {
      text: "Não é sobre ter dinheiro, é sobre construir uma vida juntos.",
      author: "Lovebank",
      category: "inspiração"
    },
    {
      text: "Um casal que planeja junto, realiza junto.",
      author: "Lovebank",
      category: "finanças"
    },
    {
      text: "Pequenas economias de hoje são os grandes sonhos de amanhã.",
      author: "Lovebank",
      category: "finanças"
    },
    {
      text: "O melhor investimento é o que vocês fazem um no outro.",
      author: "Lovebank",
      category: "inspiração"
    },
    {
      text: "Amar é cuidar — inclusive das finanças um do outro.",
      author: "Lovebank",
      category: "inspiração"
    },
    {
      text: "A felicidade não está no que se tem, mas no que se constrói a dois.",
      author: "Lovebank",
      category: "inspiração"
    }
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
          {quotes[currentQuote].text}
        </p>
        <p className="text-xs text-white/70 mt-2">— {quotes[currentQuote].author}</p>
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