import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  Clock,
  Handshake,
  Settings2,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { formatDateTimeVN } from '../../lib/formatters';
import { NotificationCategory } from '../../types/notification.types';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } =
    useNotifications();
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');

  if (!open) return null;

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'read') return n.isRead;
    return true;
  });

  const renderIcon = (cat: NotificationCategory) => {
    switch (cat) {
      case 'budget_exceeded':
        return <AlertOctagon size={18} className="text-rose-500 shrink-0" />;
      case 'budget_warning':
        return <AlertTriangle size={18} className="text-amber-500 shrink-0" />;
      case 'goal_completed':
        return <Trophy size={18} className="text-emerald-500 shrink-0" />;
      case 'bill_due':
        return <CalendarClock size={18} className="text-orange-500 shrink-0" />;
      case 'debt_due':
        return <Handshake size={18} className="text-purple-500 shrink-0" />;
      default:
        return <Clock size={18} className="text-accent-500 shrink-0" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell size={19} className="text-accent-600" />
            <h3 className="font-bold text-slate-900 dark:text-white">Trung tâm thông báo</h3>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
                {unreadCount} mới
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-app-sm text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-app-sm text-xs font-semibold">
            {(['all', 'unread', 'read'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-app-sm transition ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab === 'all' ? 'Tất cả' : tab === 'unread' ? 'Chưa đọc' : 'Đã đọc'}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 text-xs font-semibold text-accent-600 hover:underline"
            >
              <CheckCheck size={14} /> Đọc tất cả
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-6">
              <Bell size={36} className="text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                Không có thông báo nào
              </p>
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.isRead) markAsRead(n.id);
                  if (n.actionTab) {
                    onNavigate(n.actionTab);
                    onClose();
                  }
                }}
                className={`p-4 flex items-start gap-3 cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  !n.isRead ? 'bg-accent-50/40 dark:bg-accent-500/5' : ''
                }`}
              >
                <div className="mt-0.5">{renderIcon(n.category)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {n.title}
                    </p>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-accent-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {n.message}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {formatDateTimeVN(n.createdAt.slice(0, 16))}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNotification(n.id);
                  }}
                  className="p-1 text-slate-400 hover:text-rose-500 transition"
                  title="Xóa thông báo"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => {
              onNavigate('reminders');
              onClose();
            }}
            className="w-full py-2.5 px-3 rounded-app-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <Settings2 size={15} /> Cài đặt lịch nhắc nhở & âm thanh
          </button>
        </div>
      </div>
    </div>
  );
};
