import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { FinanceProvider } from './contexts/FinanceContext';
import { AuthPages } from './features/auth/AuthPages';
import { AppShell, NavTab } from './components/layout/AppShell';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { TransactionsPage } from './features/transactions/TransactionsPage';
import { CalendarPage } from './features/calendar/CalendarPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { GoalsPage } from './features/goals/GoalsPage';
import { DebtsPage } from './features/debts/DebtsPage';
import { RemindersPage } from './features/notifications/RemindersPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TransactionFormModal } from './features/transactions/TransactionFormModal';
import { CategoryManagerModal } from './features/transactions/CategoryManagerModal';
import { WalletsModal } from './features/wallets/WalletsModal';
import { ToastContainer } from './components/ui/ToastContainer';
import { Transaction } from './types/finance.types';

const AuthenticatedApp: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [defaultDateStr, setDefaultDateStr] = useState<string | undefined>(undefined);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [walletsModalOpen, setWalletsModalOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto border-4 border-accent-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-400">Đang tải FinTrack Pro...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPages />;
  }

  const openQuickAdd = (dateStr?: string) => {
    setEditingTx(null);
    setDefaultDateStr(dateStr);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setDefaultDateStr(undefined);
    setTxModalOpen(true);
  };

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onQuickAdd={() => openQuickAdd()}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            onNavigate={setActiveTab}
            onQuickAdd={() => openQuickAdd()}
            onEditTx={openEditTx}
            onOpenWallets={() => setWalletsModalOpen(true)}
          />
        )}
        {activeTab === 'transactions' && (
          <TransactionsPage
            onQuickAdd={() => openQuickAdd()}
            onEditTx={openEditTx}
            onOpenCategoryManager={() => setCatModalOpen(true)}
          />
        )}
        {activeTab === 'calendar' && (
          <CalendarPage onAddForDate={(dateStr) => openQuickAdd(dateStr)} onEditTx={openEditTx} />
        )}
        {activeTab === 'reports' && <ReportsPage onEditTx={openEditTx} />}
        {activeTab === 'goals' && <GoalsPage />}
        {activeTab === 'debts' && <DebtsPage />}
        {activeTab === 'reminders' && <RemindersPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </AppShell>

      <TransactionFormModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        editingTx={editingTx}
        defaultDateStr={defaultDateStr}
        onOpenCategoryManager={() => setCatModalOpen(true)}
      />

      <CategoryManagerModal open={catModalOpen} onClose={() => setCatModalOpen(false)} />
      <WalletsModal open={walletsModalOpen} onClose={() => setWalletsModalOpen(false)} />
      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <NotificationProvider>
          <FinanceProvider>
            <AuthenticatedApp />
          </FinanceProvider>
        </NotificationProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
