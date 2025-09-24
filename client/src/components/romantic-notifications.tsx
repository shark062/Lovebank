
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";

export default function RomanticNotifications() {
  const [currentNotification, setCurrentNotification] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const notifications = [
    {
      id: 1,
      title: "💝 Parabéns!",
      message: "Vocês economizaram R$ 500 este mês! Que tal um jantar romântico?",
      type: "achievement"
    },
    {
      id: 2,
      title: "🎯 Meta Alcançada!",
      message: "50% da meta da lua de mel concluída! Continuem assim!",
      type: "goal"
    },
    {
      id: 3,
      title: "💡 Dica de Economia",
      message: "Que tal cozinharem juntos hoje? Economizam e fortalecem o relacionamento!",
      type: "tip"
    },
    {
      id: 4,
      title: "❤️ Momento Especial",
      message: "Hoje faz exatamente 1.247 dias que vocês estão construindo sonhos juntos!",
      type: "milestone"
    }
  ];

  useEffect(() => {
    const showNotification = () => {
      setIsVisible(true);
      setTimeout(() => setIsVisible(false), 5000);
      
      setTimeout(() => {
        setCurrentNotification((prev) => (prev + 1) % notifications.length);
      }, 6000);
    };

    const interval = setInterval(showNotification, 15000);
    showNotification(); // Show first notification immediately

    return () => clearInterval(interval);
  }, [notifications.length]);

  const notification = notifications[currentNotification];

  if (!isVisible) return null;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 w-full max-w-sm z-50 slide-up">
      <Card className="bg-gradient-to-r from-pink-500 to-purple-500 text-white border-none shadow-xl">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <span className="text-lg">
                  {notification.type === 'achievement' && '🏆'}
                  {notification.type === 'goal' && '🎯'}
                  {notification.type === 'tip' && '💡'}
                  {notification.type === 'milestone' && '❤️'}
                </span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-sm">{notification.title}</h4>
              <p className="text-xs opacity-90 mt-1">{notification.message}</p>
            </div>
            <button 
              className="flex-shrink-0 p-1 hover:bg-white/20 rounded"
              onClick={() => setIsVisible(false)}
            >
              <i className="fas fa-times text-xs"></i>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
