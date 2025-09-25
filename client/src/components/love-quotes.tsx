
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
    <Card className="mb-6 bg-white border-2 border-black/10 shadow-md">
      <CardContent className="p-4 text-center">
        <div className="flex items-center justify-center mb-2">
          <i className="fas fa-quote-left text-rose-400 text-sm mr-2 drop-shadow-sm"></i>
          <i className="fas fa-heart text-rose-500 text-xs pulse-gentle drop-shadow-sm"></i>
          <i className="fas fa-quote-right text-rose-400 text-sm ml-2 drop-shadow-sm"></i>
        </div>
        <p className="text-sm text-black italic font-medium leading-relaxed">
          {quotes[currentQuote]}
        </p>
        <div className="flex justify-between items-center mt-3">
          <button 
            onClick={prevQuote}
            className="p-1 hover:bg-rose-100 rounded-full transition-colors"
            aria-label="Frase anterior"
          >
            <i className="fas fa-chevron-left text-rose-400 text-xs"></i>
          </button>
          
          <div className="flex space-x-1">
            {quotes.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuote(index)}
                className={`w-2 h-2 rounded-full transition-colors duration-300 hover:scale-110 ${
                  index === currentQuote ? 'bg-rose-500' : 'bg-rose-200'
                }`}
                aria-label={`Ir para frase ${index + 1}`}
              />
            ))}
          </div>
          
          <button 
            onClick={nextQuote}
            className="p-1 hover:bg-rose-100 rounded-full transition-colors"
            aria-label="Próxima frase"
          >
            <i className="fas fa-chevron-right text-rose-400 text-xs"></i>
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
