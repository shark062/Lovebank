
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
    }, 10000);

    return () => clearInterval(interval);
  }, [quotes.length]);

  return (
    <Card className="mb-6 bg-gradient-to-r from-rose-50 to-pink-50 border-rose-200">
      <CardContent className="p-4 text-center">
        <div className="flex items-center justify-center mb-2">
          <i className="fas fa-quote-left text-rose-400 text-sm mr-2"></i>
          <i className="fas fa-heart text-rose-500 text-xs pulse-gentle"></i>
          <i className="fas fa-quote-right text-rose-400 text-sm ml-2"></i>
        </div>
        <p className="text-sm text-rose-700 italic font-medium leading-relaxed">
          {quotes[currentQuote]}
        </p>
        <div className="flex justify-center mt-3 space-x-1">
          {quotes.map((_, index) => (
            <div
              key={index}
              className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                index === currentQuote ? 'bg-rose-500' : 'bg-rose-200'
              }`}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
