import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  NotificationCategory,
  NotificationItem,
  ReminderRule,
  ToastMessage,
} from '../types/notification.types';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { generateId } from '../lib/crypto';
import { playNotificationChime } from '../lib/sound';
import {
  getUserNotifications,
  getUserReminders,
  requestBrowserNotificationPermission,
  saveUserNotifications,
  saveUserReminders,
  sendBrowserNotification,
} from '../services/reminder.service';
import { formatMoney } from '../lib/formatters';

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  reminders: ReminderRule[];
  toasts: ToastMessage[];
  browserPermission: NotificationPermission | 'unsupported';
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  addNotification: (item: {
    category: NotificationCategory;
    title: string;
    message: string;
    actionTab?: string;
    alsoBrowser?: boolean;
  }) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  addReminder: (rule: Omit<ReminderRule, 'id' | 'userId'>) => void;
  updateReminder: (id: string, patch: Partial<ReminderRule>) => void;
  deleteReminder: (id: string) => void;
  enableBrowserNotifications: () => Promise<NotificationPermission | 'unsupported'>;
  sendTestNotification: () => void;
  scheduleDelayedTestNotification: (seconds?: number) => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { preferences } = useTheme();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reminders, setReminders] = useState<ReminderRule[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setReminders([]);
      return;
    }
    setNotifications(getUserNotifications(user.id));
    setReminders(getUserReminders(user.id));
  }, [user]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addNotification = useCallback(
    (item: {
      category: NotificationCategory;
      title: string;
      message: string;
      actionTab?: string;
      alsoBrowser?: boolean;
    }) => {
      if (!user) return;
      const newNotif: NotificationItem = {
        id: generateId(),
        userId: user.id,
        category: item.category,
        title: item.title,
        message: item.message,
        isRead: false,
        createdAt: new Date().toISOString(),
        actionTab: item.actionTab,
      };
      setNotifications((prev) => {
        const next = [newNotif, ...prev];
        saveUserNotifications(user.id, next);
        return next;
      });
      if (preferences.soundEnabled) {
        playNotificationChime();
      }
      if (item.alsoBrowser !== false) {
        sendBrowserNotification(item.title, item.message);
      }
      const toastType =
        item.category === 'budget_exceeded'
          ? 'error'
          : item.category === 'budget_warning' || item.category === 'bill_due' || item.category === 'debt_due'
          ? 'warning'
          : item.category === 'goal_completed'
          ? 'success'
          : 'info';
      pushToast({ type: toastType, title: item.title, message: item.message });
    },
    [user, pushToast, preferences.soundEnabled]
  );

  // Periodic reminder engine (checks every 30s)
  useEffect(() => {
    if (!user || reminders.length === 0) return;

    const checkReminders = () => {
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const todayDay = now.getDate();
      const dayOfWeek = now.getDay(); // 0 Sun .. 6 Sat
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      let changed = false;
      const updated = reminders.map((r) => {
        if (!r.isActive || r.lastTriggeredDate === todayKey) return r;

        if (r.type === 'daily_log') {
          const rep = r.repeat || 'daily';
          const matchesDay =
            rep === 'daily' ||
            (rep === 'weekdays' && !isWeekend) ||
            (rep === 'weekends' && isWeekend);
          if (matchesDay && currentHHMM >= r.timeOfDay) {
            addNotification({
              category: 'daily_reminder',
              title: `Nhắc nhở: ${r.title}`,
              message: `Đã đến ${r.timeOfDay} rồi! Hãy dành 1 phút ghi chép lại các khoản thu chi hôm nay nhé.`,
              actionTab: 'transactions',
            });
            changed = true;
            return { ...r, lastTriggeredDate: todayKey };
          }
        }

        if (r.type === 'recurring_bill' && r.dueDayOfMonth) {
          const daysBefore = r.remindDaysBefore ?? 3;
          const diff = r.dueDayOfMonth - todayDay;
          if (diff >= 0 && diff <= daysBefore && currentHHMM >= r.timeOfDay) {
            const amountText = r.amount ? ` (${formatMoney(r.amount)})` : '';
            addNotification({
              category: 'bill_due',
              title: `Hóa đơn sắp đến hạn: ${r.title}`,
              message:
                diff === 0
                  ? `Hôm nay là hạn thanh toán "${r.title}"${amountText}.`
                  : `Còn ${diff} ngày nữa đến hạn thanh toán "${r.title}"${amountText} (ngày ${r.dueDayOfMonth} hàng tháng).`,
              actionTab: 'reminders',
            });
            changed = true;
            return { ...r, lastTriggeredDate: todayKey };
          }
        }
        return r;
      });

      if (changed) {
        setReminders(updated);
        saveUserReminders(user.id, updated);
      }
    };

    checkReminders();
    const timer = setInterval(checkReminders, 30000);
    return () => clearInterval(timer);
  }, [user, reminders, addNotification]);

  const markAsRead = (id: string) => {
    if (!user) return;
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      saveUserNotifications(user.id, next);
      return next;
    });
  };

  const markAllAsRead = () => {
    if (!user) return;
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, isRead: true }));
      saveUserNotifications(user.id, next);
      return next;
    });
  };

  const deleteNotification = (id: string) => {
    if (!user) return;
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveUserNotifications(user.id, next);
      return next;
    });
  };

  const addReminder = (rule: Omit<ReminderRule, 'id' | 'userId'>) => {
    if (!user) return;
    const created: ReminderRule = { ...rule, id: generateId(), userId: user.id };
    setReminders((prev) => {
      const next = [created, ...prev];
      saveUserReminders(user.id, next);
      return next;
    });
    pushToast({ type: 'success', title: 'Đã thêm lịch nhắc nhở' });
  };

  const updateReminder = (id: string, patch: Partial<ReminderRule>) => {
    if (!user) return;
    setReminders((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, ...patch } : r));
      saveUserReminders(user.id, next);
      return next;
    });
  };

  const deleteReminder = (id: string) => {
    if (!user) return;
    setReminders((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveUserReminders(user.id, next);
      return next;
    });
    pushToast({ type: 'info', title: 'Đã xóa lịch nhắc nhở' });
  };

  const enableBrowserNotifications = async () => {
    const res = await requestBrowserNotificationPermission();
    setBrowserPermission(res);
    if (res === 'granted') {
      pushToast({ type: 'success', title: 'Đã bật thông báo trình duyệt!' });
      sendBrowserNotification('FinTrack Pro', 'Thông báo trình duyệt đã được kích hoạt thành công.');
    } else if (res === 'denied') {
      pushToast({
        type: 'warning',
        title: 'Trình duyệt đang chặn thông báo',
        message: 'Hãy mở cài đặt quyền trang web trên thanh địa chỉ để cho phép.',
      });
    }
    return res;
  };

  const sendTestNotification = () => {
    addNotification({
      category: 'daily_reminder',
      title: 'Kiểm tra hệ thống thông báo',
      message: 'Chuông thông báo, âm thanh và Web Notification đang hoạt động ổn định.',
      actionTab: 'reminders',
    });
  };

  const scheduleDelayedTestNotification = (seconds = 5) => {
    pushToast({
      type: 'info',
      title: `Đã hẹn nhắc thử sau ${seconds} giây`,
      message: 'Hãy chờ 5 giây để xem chuông báo + thông báo nổi hiển thị.',
    });
    setTimeout(() => {
      addNotification({
        category: 'daily_reminder',
        title: 'Nhắc ghi chép chi tiêu (Hẹn giờ thử)',
        message: 'Đừng quên ghi lại các khoản ăn uống, di chuyển hôm nay nhé!',
        actionTab: 'transactions',
      });
    }, seconds * 1000);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        reminders,
        toasts,
        browserPermission,
        pushToast,
        dismissToast,
        addNotification,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        addReminder,
        updateReminder,
        deleteReminder,
        enableBrowserNotifications,
        sendTestNotification,
        scheduleDelayedTestNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
