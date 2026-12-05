
import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { Emoji, EmojiText } from "@/lib/emoji";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: "achievement" | "goal" | "tip" | "milestone";
};

const GENERIC_TIPS: NotificationItem[] = [
  {
    id: 3,
    title: "💡 Dica de Economia",
    message: "Que tal cozinharem juntos hoje? Economizam e fortalecem o relacionamento!",
    type: "tip",
  },
  {
    id: 4,
    title: "❤️ Momento Especial",
    message: "Tirem um momento hoje para celebrar o que já construíram juntos!",
    type: "milestone",
  },
];

function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export default function RomanticNotifications() {
  const [currentNotification, setCurrentNotification] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(GENERIC_TIPS);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Monta as notificações a partir de dados reais (resumo e metas).
  // Sem dados reais, mostra só dicas genéricas — sem números inventados.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [summary, goals] = await Promise.all([api.getFinancialSummary(), api.getGoals()]);
        if (cancelled) return;
        const items: NotificationItem[] = [];
        if (summary.monthlyIncome > 0 || summary.monthlyExpenses > 0) {
          items.push({
            id: 1,
            title: "💝 Seu resumo do mês",
            message: `Saldo do casal nos últimos 30 dias: ${formatBRL(summary.totalBalance)}. Receitas: ${formatBRL(summary.monthlyIncome)} · Despesas: ${formatBRL(summary.monthlyExpenses)}.`,
            type: "achievement",
          });
        }
        const firstGoal = goals[0];
        if (firstGoal) {
          const target = parseFloat(firstGoal.targetAmount);
          const current = parseFloat(firstGoal.currentAmount ?? "0");
          const pct = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;
          items.push({
            id: 2,
            title: "🎯 Meta do casal",
            message: `A meta "${firstGoal.name}" está em ${pct}% — ${formatBRL(current)} de ${formatBRL(target)}. Continuem assim!`,
            type: "goal",
          });
        }
        setNotifications([...items, ...GENERIC_TIPS]);
      } catch {
        // Sem acesso aos dados: mantém só as dicas genéricas
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const showNotification = () => {
      setIsVisible(true);
      timeoutsRef.current.push(setTimeout(() => setIsVisible(false), 5000));
      timeoutsRef.current.push(
        setTimeout(() => {
          setCurrentNotification((prev) => (prev + 1) % notifications.length);
        }, 6000),
      );
    };

    const interval = setInterval(showNotification, 15000);
    showNotification(); // Show first notification immediately

    return () => {
      clearInterval(interval);
      timeoutsRef.current.forEach(clearTimeout);
      timeoutsRef.current = [];
    };
  }, [notifications.length]);

  const notification = notifications[currentNotification];
  if (!notification) return null;

  if (!isVisible) return null;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 w-full max-w-sm z-50 slide-up">
      <Card className="bg-gradient-to-r from-pink-500 to-purple-500 text-white border-none shadow-xl">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Emoji
                  emoji={
                    notification.type === 'achievement'
                      ? '🏆'
                      : notification.type === 'goal'
                        ? '🎯'
                        : notification.type === 'tip'
                          ? '💡'
                          : '❤️'
                  }
                  size={18}
                />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-sm">
                <EmojiText text={notification.title} />
              </h4>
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
