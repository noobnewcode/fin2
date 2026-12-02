export type NotificationCategory =
  | 'budget_warning'
  | 'budget_exceeded'
  | 'goal_completed'
  | 'daily_reminder'
  | 'bill_due'
  | 'debt_due';

export interface NotificationItem {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  actionTab?: string;
}

export type ReminderRepeat = 'daily' | 'weekdays' | 'weekends';

export interface ReminderRule {
  id: string;
  userId: string;
  type: 'daily_log' | 'recurring_bill';
  title: string;
  timeOfDay: string; // HH:mm
  repeat?: ReminderRepeat;
  dueDayOfMonth?: number;
  remindDaysBefore?: number;
  amount?: number;
  isActive: boolean;
  lastTriggeredDate?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message?: string;
}
