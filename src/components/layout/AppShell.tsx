import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarDays,
  Download,
  Handshake,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Plus,
  Settings,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { PRESET_WALLPAPERS } from '../../lib/imageUtils';
import { NotificationDrawer } from './NotificationDrawer';

export type NavTab =
  | 'dashboard'
  | 'transactions'
  | 'calendar'
  | 'reports'
  | 'goals'
  | 'debts'
  | 'reminders'
  | 'settings';

interface AppShellProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  onQuickAdd: () => void;
  children: React.ReactNode;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; shortLabel: string; icon: LucideIcon }> = [
  { id: 'dashboard', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard },
  { id: 'transactions', label: 'Sổ thu chi', shortLabel: 'Thu chi', icon: ListOrdered },
  { id: 'calendar', label: 'Lịch tài chính', shortLabel: 'Lịch', icon: CalendarDays },
  { id: 'reports', label: 'Báo cáo & Biểu đồ', shortLabel: 'Báo cáo', icon: BarChart3 },
  { id: 'goals', label: 'Mục tiêu & Hạn mức', shortLabel: 'Mục tiêu', icon: Target },
  { id: 'debts', label: 'Sổ Nợ & Cho vay', shortLabel: 'Sổ nợ', icon: Handshake },
  { id: 'reminders', label: 'Nhắc nhở & Báo thức', shortLabel: 'Nhắc nhở', icon: Bell },
  { id: 'settings', label: 'Hồ sơ & Cá nhân hóa', shortLabel: 'Cài đặt', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onChangeTab,
  onQuickAdd,
  children,
}) => {
  const { user, logout } = useAuth();
  const { preferences, resolvedTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const currentMeta = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];
  const initials = (user?.displayName || 'U')
    .split(' ')
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase();

  // Compute Wallpaper layer
  const hasWallpaper = preferences.wallpaperType !== 'none' && Boolean(preferences.wallpaperValue);
  const presetWp =
    preferences.wallpaperType === 'preset'
      ? PRESET_WALLPAPERS.find((w) => w.id === preferences.wallpaperValue)
      : null;

  return (
    <div
      className={`min-h-screen flex relative text-slate-900 dark:text-slate-100 ${
        hasWallpaper ? 'bg-transparent' : 'bg-slate-50 dark:bg-slate-950'
      }`}
    >
      {/* Fixed Wallpaper Backdrop */}
      {hasWallpaper && (
        <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          {preferences.wallpaperType === 'custom' ? (
            <div
              className="w-full h-full bg-cover bg-center scale-105"
              style={{
                backgroundImage: `url(${preferences.wallpaperValue})`,
                filter: `blur(${preferences.wallpaperBlur}px)`,
              }}
            />
          ) : presetWp ? (
            <div
              className="w-full h-full scale-105"
              style={{
                background: presetWp.css,
                filter: `blur(${preferences.wallpaperBlur}px)`,
              }}
            />
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              backgroundColor:
                resolvedTheme === 'dark' ? 'rgba(2, 6, 23, 0.45)' : 'rgba(255, 255, 255, 0.18)',
            }}
          />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-app bg-accent-600 text-white flex items-center justify-center shadow-md">
            <Wallet size={21} />
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
              FinTrack Pro
            </h1>
            <p className="text-[11px] text-slate-400">Quản lý tài chính cá nhân</p>
          </div>
        </div>

        <div className="p-3">
          <button
            onClick={onQuickAdd}
            className="w-full app-btn-primary py-2.5 px-4 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Plus size={18} /> Ghi chép giao dịch
          </button>
        </div>

        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold rounded-app-sm transition ${
                  active
                    ? 'bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={18} />
                <span className="flex-1 text-left">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {installPrompt && (
            <button
              onClick={handleInstallPWA}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-app-sm bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 transition"
            >
              <Download size={15} /> Cài đặt App (PWA)
            </button>
          )}
          <div className="flex items-center gap-2.5 p-2 rounded-app-sm bg-slate-50 dark:bg-slate-800/70">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-accent-600 text-white font-bold text-xs flex items-center justify-center">
                {initials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-slate-900 dark:text-white">
                {user?.displayName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              title="Đăng xuất"
              className="p-1.5 text-slate-400 hover:text-rose-500 transition"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-app-sm bg-accent-600 text-white flex items-center justify-center">
              <Wallet size={17} />
            </div>
            <h2 className="text-base sm:text-lg font-bold truncate">{currentMeta.label}</h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {installPrompt && (
              <button
                onClick={handleInstallPWA}
                className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-app-sm bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400"
              >
                <Download size={14} /> Cài App
              </button>
            )}
            <button
              onClick={() => onChangeTab('debts')}
              className={`lg:hidden p-2 rounded-app-sm transition ${
                activeTab === 'debts'
                  ? 'bg-accent-50 dark:bg-accent-500/15 text-accent-600'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Sổ Nợ & Cho vay"
            >
              <Handshake size={19} />
            </button>
            <button
              onClick={onQuickAdd}
              className="hidden sm:inline-flex lg:hidden app-btn-primary px-3 py-2 text-xs font-semibold items-center gap-1.5"
            >
              <Plus size={15} /> Thêm mới
            </button>
            <button
              onClick={() => setDrawerOpen(true)}
              className="relative p-2 rounded-app-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Thông báo"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => onChangeTab('settings')}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-accent-600 text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
              )}
              <span className="hidden md:inline text-xs font-semibold max-w-[120px] truncate">
                {user?.displayName}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Floating Add Button on Mobile */}
      <button
        onClick={onQuickAdd}
        className="lg:hidden fixed right-4 bottom-20 z-30 w-14 h-14 rounded-full app-btn-primary shadow-xl flex items-center justify-center"
        aria-label="Thêm giao dịch"
      >
        <Plus size={24} />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 py-1.5">
        {NAV_ITEMS.filter((i) => i.id !== 'debts' && i.id !== 'reminders').map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-app-sm text-[10px] font-semibold transition ${
                active ? 'text-accent-600' : 'text-slate-400'
              }`}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <NotificationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={(tab) => onChangeTab(tab as NavTab)}
      />
    </div>
  );
};
