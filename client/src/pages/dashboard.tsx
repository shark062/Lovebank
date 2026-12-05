import { useState } from "react";
import Header from "../components/header";
import CoupleProfile from "../components/couple-profile";
import LoveQuotes from "../components/love-quotes";
import DreamJar from "../components/dream-jar";
import CoupleChallenge from "../components/couple-challenges";
import SharedExpenses from "../components/shared-expenses";
import FinancialHealth from "../components/financial-health";
import RecentTransactions from "../components/recent-transactions";
import MonthlyOverview from "../components/monthly-overview";
import Goals from "../components/goals";
import CoupleChat from "../components/couple-chat";
import AiAssistant from "../components/ai-assistant";
import RecurringTransactions from "../components/recurring-transactions";
import ExpenseApprovals from "../components/expense-approvals";
import BottomNavigation from "../components/bottom-navigation";

import TransactionModal from "../components/transaction-modal";
import SettingsPanel from "../components/settings-panel";
import RomanticNotifications from "../components/romantic-notifications";

export default function Dashboard() {
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<"income" | "expense" | "transfer">("expense");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentSection, setCurrentSection] = useState("coupleProfile");

  const openTransactionModal = (type: "income" | "expense" | "transfer") => {
    setTransactionType(type);
    setIsTransactionModalOpen(true);
  };

  const handleNavigate = (section: string) => {
    setCurrentSection(section);
  };

  const renderCurrentSection = () => {
    switch (currentSection) {
      case "dashboard":
        return <CoupleProfile />;
      case "transactions":
        return <RecentTransactions />;
      case "reports":
        return <MonthlyOverview />;
      case "profile":
        return <CoupleProfile />;
      case "coupleProfile":
        return <CoupleProfile />;
      case "quotes":
        return <LoveQuotes />;
      case "dreams":
        return <DreamJar />;
      case "challenges":
        return <CoupleChallenge />;
      case "expenses":
        return <SharedExpenses />;
      case "health":
        return <FinancialHealth />;
      case "overview":
        return <MonthlyOverview />;
      case "goals":
        return <Goals />;
      case "notifications":
        return <RomanticNotifications />;
      case "chat":
        return <CoupleChat />;
      case "assistant":
        return <AiAssistant />;
      case "recurring":
        return <RecurringTransactions />;
      default:
        return <CoupleProfile />;
    }
  };

  return (
    <div className="app-container max-w-md mx-auto bg-card min-h-screen shadow-2xl relative border-2 border-black/10">
      <Header
        onOpenSettings={() => setIsSettingsOpen(true)}
        onAddIncome={() => openTransactionModal("income")}
        onAddExpense={() => openTransactionModal("expense")}
        onTransfer={() => openTransactionModal("transfer")}
        onNavigate={handleNavigate}
      />

      <main className="p-6">
        <ExpenseApprovals />
        {renderCurrentSection()}
      </main>

      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        type={transactionType}
      />

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <BottomNavigation activeTab={currentSection} onNavigate={handleNavigate} />
    </div>
  );
}