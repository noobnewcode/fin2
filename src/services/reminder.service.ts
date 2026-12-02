import { NotificationItem, ReminderRule } from '../types/notification.types';
import { STORAGE_KEYS, readUserRows, replaceUserRows } from '../lib/storage';

export function getUserReminders(userId: string): ReminderRule[] {
  return readUserRows<ReminderRule>(STORAGE_KEYS.REMINDERS, userId);
}

export function saveUserReminders(userId: string, reminders: ReminderRule[]): void {
  replaceUserRows(STORAGE_KEYS.REMINDERS, userId, reminders);
}

export function getUserNotifications(userId: string): NotificationItem[] {
  return readUserRows<NotificationItem>(STORAGE_KEYS.NOTIFICATIONS, userId).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export function saveUserNotifications(userId: string, items: NotificationItem[]): void {
  replaceUserRows(STORAGE_KEYS.NOTIFICATIONS, userId, items);
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return await Notification.requestPermission();
}

export function sendBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/icons/icon-192.svg',
      });
    } catch {
      // Ignore if environment restricts Notification constructor
    }
  }
}
