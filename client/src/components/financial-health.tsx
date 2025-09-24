import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function FinancialHealth() {
  const { data: summary } = useQuery({
    queryKey: ["/api/financial-summary"],
    queryFn: () => api.getFinancialSummary(),
  });

  const healthScore = summary?.healthScore || 75;
  const healthStatus = summary?.healthStatus || "Muito Boa";

  return (
    <section className="mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Saúde Financeira</h2>
        <button className="text-sm text-primary font-medium hover:underline" data-testid="button-health-details">
          Ver detalhes
        </button>
      </div>
      
      <div className="bg-card rounded-lg p-4 shadow-lg border border-border gradient-bg text-primary-foreground">
        <div className="flex items-center">
          <div className="text-4xl mr-4">
            <i className="fas fa-heart-pulse"></i>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold mb-1" data-testid="text-health-status">
              {healthStatus}
            </h3>
            <p className="text-sm opacity-90 mb-3" data-testid="text-health-description">
              Vocês estão no caminho certo!
            </p>
            <div className="w-full bg-white/30 rounded-full h-2">
              <div 
                className="bg-white h-2 rounded-full transition-all duration-500" 
                style={{ width: `${healthScore}%` }}
                data-testid="progress-health"
              ></div>
            </div>
            <p className="text-xs mt-2 opacity-80" data-testid="text-health-score">
              {healthScore}% - Baseado nos últimos 30 dias
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
