import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  CalendarClock,
  Clock,
  Plus,
  Send,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Modal } from '../../components/ui/Modal';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { ReminderRepeat } from '../../types/notification.types';

const REPEAT_LABELS: Record<ReminderRepeat, string> = {
  daily: 'Mỗi ngày',
  weekdays: 'Thứ 2 – Thứ 6',
  weekends: 'Cuối tuần (T7, CN)',
};

export const RemindersPage: React.FC = () => {
  const {
    reminders,
    browserPermission,
    addReminder,
    updateReminder,
    deleteReminder,
    enableBrowserNotifications,
    sendTestNotification,
    scheduleDelayedTestNotification,
  } = useNotifications();
  const { preferences, updatePreferences, formatCurrency } = useTheme();

  const [modalOpen, setModalOpen] = useState(false);
  const [rType, setRType] = useState<'daily_log' | 'recurring_bill'>('daily_log');
  const [title, setTitle] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('21:00');
  const [repeat, setRepeat] = useState<ReminderRepeat>('daily');
  const [dueDay, setDueDay] = useState(15);
  const [remindBefore, setRemindBefore] = useState(3);
  const [amount, setAmount] = useState(0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addReminder({
      type: rType,
      title: title.trim(),
      timeOfDay,
      ...(rType === 'daily_log'
        ? { repeat }
        : { dueDayOfMonth: dueDay, remindDaysBefore: remindBefore, amount }),
      isActive: true,
    });
    setModalOpen(false);
    setTitle('');
    setAmount(0);
  };

  const dailyList = reminders.filter((r) => r.type === 'daily_log');
  const billList = reminders.filter((r) => r.type === 'recurring_bill');

  return (
    <div className="space-y-6">
      {/* Browser Notification & Sound Controls */}
      <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-app-sm bg-accent-50 dark:bg-accent-500/15 text-accent-600 flex items-center justify-center shrink-0">
              <BellRing size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">Thông báo đẩy & Chuông nhắc nhở</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Trạng thái trình duyệt:{' '}
                <strong
                  className={
                    browserPermission === 'granted'
                      ? 'text-emerald-600'
                      : browserPermission === 'denied'
                      ? 'text-rose-500'
                      : 'text-amber-600'
                  }
                >
                  {browserPermission === 'granted'
                    ? 'Đã kích hoạt'
                    : browserPermission === 'denied'
                    ? 'Đang bị chặn'
                    : browserPermission === 'unsupported'
                    ? 'Trình duyệt không hỗ trợ'
                    : 'Chưa cấp quyền'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
              className={`px-3 py-2 text-xs font-bold rounded-app-sm border flex items-center gap-1.5 transition ${
                preferences.soundEnabled
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              {preferences.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              Âm thanh: {preferences.soundEnabled ? 'Bật' : 'Tắt'}
            </button>

            {browserPermission !== 'granted' && browserPermission !== 'unsupported' && (
              <button
                onClick={enableBrowserNotifications}
                className="app-btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
              >
                <Bell size={14} /> Bật thông báo trình duyệt
              </button>
            )}
            <button
              onClick={sendTestNotification}
              className="px-3.5 py-2 text-xs font-bold rounded-app-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Send size={14} /> Báo thử ngay
            </button>
            <button
              onClick={() => scheduleDelayedTestNotification(5)}
              className="px-3.5 py-2 text-xs font-bold rounded-app-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Timer size={14} /> Hẹn thử sau 5s
            </button>
          </div>
        </div>
      </div>

      {/* Header Action */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-base">Lịch nhắc nhở của bạn</h3>
          <p className="text-xs text-slate-400">
            Hệ thống tự động kiểm tra và phát chuông + thông báo khi đến khung giờ hẹn
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="app-btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
        >
          <Plus size={15} /> Thêm nhắc nhở
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily log reminders */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-accent-600" />
            <h4 className="font-bold text-sm">Nhắc ghi chép chi tiêu</h4>
          </div>

          {dailyList.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Chưa có nhắc nhở ghi chép.</p>
          ) : (
            <div className="space-y-2.5">
              {dailyList.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-app-sm border border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold">{r.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {REPEAT_LABELS[r.repeat || 'daily']} lúc {r.timeOfDay}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={r.timeOfDay}
                      onChange={(e) => updateReminder(r.id, { timeOfDay: e.target.value })}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <button
                      onClick={() => updateReminder(r.id, { isActive: !r.isActive })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                        r.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {r.isActive ? 'Bật' : 'Tắt'}
                    </button>
                    <button
                      onClick={() => deleteReminder(r.id)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recurring bill reminders */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock size={18} className="text-orange-500" />
            <h4 className="font-bold text-sm">Nhắc thanh toán khoản định kỳ</h4>
          </div>

          {billList.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Chưa có khoản thanh toán định kỳ.</p>
          ) : (
            <div className="space-y-2.5">
              {billList.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-app-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold">{r.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Hạn ngày {r.dueDayOfMonth} hàng tháng · Nhắc trước {r.remindDaysBefore ?? 3} ngày (lúc{' '}
                      {r.timeOfDay})
                    </p>
                    {r.amount ? (
                      <p className="text-xs font-semibold text-orange-600 mt-0.5">
                        Dự kiến: {formatCurrency(r.amount)}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => updateReminder(r.id, { isActive: !r.isActive })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                        r.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {r.isActive ? 'Bật' : 'Tắt'}
                    </button>
                    <button
                      onClick={() => deleteReminder(r.id)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Reminder Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Thêm lịch nhắc nhở mới">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-app-sm bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setRType('daily_log')}
              className={`py-2 text-xs font-bold rounded-app-sm ${
                rType === 'daily_log' ? 'bg-white dark:bg-slate-700 text-accent-600 shadow-sm' : 'text-slate-500'
              }`}
            >
              Nhắc ghi chép định kỳ
            </button>
            <button
              type="button"
              onClick={() => setRType('recurring_bill')}
              className={`py-2 text-xs font-bold rounded-app-sm ${
                rType === 'recurring_bill' ? 'bg-white dark:bg-slate-700 text-accent-600 shadow-sm' : 'text-slate-500'
              }`}
            >
              Hóa đơn định kỳ
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Tiêu đề nhắc nhở *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                rType === 'daily_log'
                  ? 'VD: Ghi chép thu chi trước khi ngủ'
                  : 'VD: Đóng tiền nhà, Internet, Học phí...'
              }
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Khung giờ nhắc
              </label>
              <input
                type="time"
                required
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>

            {rType === 'daily_log' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tần suất lặp
                </label>
                <select
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value as ReminderRepeat)}
                  className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="daily">Mỗi ngày</option>
                  <option value="weekdays">Ngày làm việc (T2 – T6)</option>
                  <option value="weekends">Cuối tuần (T7, CN)</option>
                </select>
              </div>
            )}
          </div>

          {rType === 'recurring_bill' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Ngày đến hạn hàng tháng
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={dueDay}
                    onChange={(e) => setDueDay(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Nhắc trước (ngày)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={remindBefore}
                    onChange={(e) => setRemindBefore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>
              <CurrencyInput label="Số tiền dự kiến (tùy chọn)" value={amount} onChange={setAmount} />
            </>
          )}

          <button type="submit" className="w-full app-btn-primary py-2.5 text-sm font-bold">
            Lưu lịch nhắc nhở
          </button>
        </form>
      </Modal>
    </div>
  );
};
