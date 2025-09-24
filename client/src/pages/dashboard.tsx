import { useState } from "react";
import Header from "../components/header";
import FinancialHealth from "../components/financial-health";
import RecentTransactions from "../components/recent-transactions";
import MonthlyOverview from "../components/monthly-overview";
import Goals from "../components/goals";
import BottomNavigation from "../components/bottom-navigation";
import TransactionModal from "../components/transaction-modal";
import SettingsPanel from "../components/settings-panel";

export default function Dashboard() {
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<"income" | "expense" | "transfer">("expense");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const openTransactionModal = (type: "income" | "expense" | "transfer") => {
    setTransactionType(type);
    setIsTransactionModalOpen(true);
  };

  return (
    <div className="app-container max-w-md mx-auto bg-card min-h-screen shadow-2xl relative">
      <Header 
        onOpenSettings={() => setIsSettingsOpen(true)}
        onAddIncome={() => openTransactionModal("income")}
        onAddExpense={() => openTransactionModal("expense")}
        onTransfer={() => openTransactionModal("transfer")}
      />
      
      <main className="p-6 pb-24">
        <FinancialHealth />
        <RecentTransactions />
        <MonthlyOverview />
        <Goals />
      </main>
      
      <BottomNavigation />
      
      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        type={transactionType}
      />
      
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
