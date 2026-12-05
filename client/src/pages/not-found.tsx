import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4"
      style={{ background: "var(--gradient-background)" }}
    >
      <Card className="w-full max-w-md mx-4 glass-card border-white/20">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <AlertCircle className="h-8 w-8 text-red-400 shrink-0" />
            <h1 className="text-2xl font-bold text-white">Página não encontrada</h1>
          </div>

          <p className="mt-4 text-sm text-white/80">
            Essa página não existe. Volte para o início do app.
          </p>
          <a href="/" className="inline-block mt-4 text-sm font-medium text-white underline">
            Voltar para o início
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
