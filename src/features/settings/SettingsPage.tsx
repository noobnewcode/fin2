import React, { useRef, useState } from 'react';
import {
  Camera,
  Database,
  Download,
  Image as ImageIcon,
  Lock,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Palette,
  Sun,
  Trash2,
  Type,
  Upload,
  User as UserIcon,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useFinance } from '../../contexts/FinanceContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { daysSince } from '../../lib/dateUtils';
import { formatDateVN } from '../../lib/formatters';
import {
  compressImageFile,
  PRESET_AVATARS,
  PRESET_WALLPAPERS,
} from '../../lib/imageUtils';
import {
  getEmailJsConfig,
  isRealEmailConfigured,
  saveEmailJsConfig,
} from '../../services/emailOtp.service';
import {
  AccentColor,
  BorderRadiusMode,
  CurrencyCode,
  DensityMode,
  FontFamilyMode,
  FontScaleMode,
  ThemeMode,
} from '../../types/theme.types';

const ACCENTS: Array<{ id: AccentColor; label: string; swatch: string }> = [
  { id: 'blue', label: 'Xanh dương', swatch: '#2563eb' },
  { id: 'teal', label: 'Xanh ngọc', swatch: '#0d9488' },
  { id: 'purple', label: 'Tím hiện đại', swatch: '#9333ea' },
  { id: 'pink', label: 'Hồng pastel', swatch: '#db2777' },
  { id: 'orange', label: 'Cam năng động', swatch: '#ea580c' },
  { id: 'monochrome', label: 'Tối giản đen trắng', swatch: '#0f172a' },
];

const FONTS: Array<{ id: FontFamilyMode; label: string; sample: string; css: string }> = [
  { id: 'be-vietnam', label: 'Be Vietnam Pro', sample: 'Hiện đại, chuẩn tiếng Việt', css: "'Be Vietnam Pro', sans-serif" },
  { id: 'inter', label: 'Inter', sample: 'Gọn gàng, sắc nét', css: "'Inter', sans-serif" },
  { id: 'nunito', label: 'Nunito', sample: 'Tròn trịa, thân thiện', css: "'Nunito', sans-serif" },
  { id: 'quicksand', label: 'Quicksand', sample: 'Mềm mại, trẻ trung', css: "'Quicksand', sans-serif" },
  { id: 'merriweather', label: 'Merriweather', sample: 'Cổ điển, trang trọng', css: "'Merriweather', serif" },
  { id: 'mono', label: 'JetBrains Mono', sample: 'Số liệu cân đối', css: "'JetBrains Mono', monospace" },
];

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { preferences, updatePreferences } = useTheme();
  const { transactions, goals, debts, exportFullBackupJSON, importFullBackupJSON } = useFinance();
  const { pushToast } = useNotifications();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const initEjs = getEmailJsConfig();
  const [ejsService, setEjsService] = useState(initEjs.serviceId);
  const [ejsTemplate, setEjsTemplate] = useState(initEjs.templateId);
  const [ejsKey, setEjsKey] = useState(initEjs.publicKey);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  if (!user) return null;

  const initials = user.displayName
    .split(' ')
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase();

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    await updateProfile({ displayName });
    pushToast({ type: 'success', title: 'Đã cập nhật tên hiển thị' });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 256, 256, 0.82);
      await updateProfile({ avatarUrl: compressed });
      pushToast({ type: 'success', title: 'Đã cập nhật ảnh đại diện' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Không thể tải ảnh đại diện',
        message: err instanceof Error ? err.message : undefined,
      });
    }
    e.target.value = '';
  };

  const handleWallpaperUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1440, 1440, 0.72);
      updatePreferences({ wallpaperType: 'custom', wallpaperValue: compressed });
      pushToast({ type: 'success', title: 'Đã áp dụng ảnh nền tùy chỉnh!' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Không thể tải ảnh nền',
        message: err instanceof Error ? err.message : undefined,
      });
    }
    e.target.value = '';
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      pushToast({ type: 'error', title: 'Mật khẩu xác nhận không khớp' });
      return;
    }
    try {
      await changePassword(curPass, newPass);
      setCurPass('');
      setNewPass('');
      setConfirmPass('');
      pushToast({ type: 'success', title: 'Đổi mật khẩu thành công!' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Đổi mật khẩu thất bại',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleSaveEmailJs = (e: React.FormEvent) => {
    e.preventDefault();
    saveEmailJsConfig({ serviceId: ejsService, templateId: ejsTemplate, publicKey: ejsKey });
    pushToast({
      type: 'success',
      title: isRealEmailConfigured()
        ? 'Đã lưu cấu hình gửi Email OTP thật!'
        : 'Đã chuyển về chế độ OTP mô phỏng',
    });
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importFullBackupJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Profile, Avatars, Password, EmailJS */}
      <div className="lg:col-span-6 space-y-6">
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-2">
            <UserIcon size={18} className="text-accent-600" />
            <h3 className="font-bold text-base">Hồ sơ & Ảnh đại diện</h3>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="w-[72px] h-[72px] rounded-full object-cover border-2 border-accent-500"
                />
              ) : (
                <div className="w-[72px] h-[72px] rounded-full bg-accent-600 text-white text-xl font-extrabold flex items-center justify-center">
                  {initials}
                </div>
              )}
              <button
                onClick={() => avatarInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shadow"
                title="Tải ảnh đại diện từ máy"
              >
                <Camera size={13} />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <h4 className="font-extrabold text-base truncate">{user.displayName}</h4>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
              <div className="flex flex-wrap gap-1.5 mt-2 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  Tham gia: {formatDateVN(user.createdAt)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-accent-50 dark:bg-accent-500/15 text-accent-600">
                  {daysSince(user.createdAt)} ngày
                </span>
              </div>
            </div>
          </div>

          {/* Preset Avatars Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Chọn nhanh ảnh đại diện hoặc tải ảnh từ máy
              </p>
              {user.avatarUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    await updateProfile({ avatarUrl: null });
                    pushToast({ type: 'info', title: 'Đã gỡ ảnh đại diện' });
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline flex items-center gap-1"
                >
                  <Trash2 size={11} /> Gỡ ảnh
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={async () => {
                    await updateProfile({ avatarUrl: av.url });
                    pushToast({ type: 'success', title: `Đã đổi ảnh đại diện: ${av.label}` });
                  }}
                  className={`w-10 h-10 rounded-full overflow-hidden border-2 transition hover:scale-105 ${
                    user.avatarUrl === av.url ? 'border-accent-600 ring-2 ring-accent-500/40' : 'border-transparent'
                  }`}
                  title={av.label}
                >
                  <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="h-10 px-3 rounded-full border border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-500 hover:border-accent-500 hover:text-accent-600 flex items-center gap-1.5"
              >
                <Upload size={13} /> Tải ảnh lên
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-app-sm bg-slate-50 dark:bg-slate-800/60 text-center">
            <div>
              <p className="text-base font-extrabold">{transactions.length}</p>
              <p className="text-[11px] text-slate-400">Giao dịch</p>
            </div>
            <div>
              <p className="text-base font-extrabold">{goals.length}</p>
              <p className="text-[11px] text-slate-400">Mục tiêu</p>
            </div>
            <div>
              <p className="text-base font-extrabold">{debts.length}</p>
              <p className="text-[11px] text-slate-400">Sổ nợ</p>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Tên hiển thị
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button type="submit" className="app-btn-primary px-4 py-2 text-xs font-bold">
                Lưu hồ sơ
              </button>
              <button
                type="button"
                onClick={logout}
                className="px-3.5 py-2 rounded-app-sm bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-100"
              >
                <LogOut size={14} /> Đăng xuất
              </button>
            </div>
          </form>
        </div>

        {/* Change Password */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-accent-600" />
            <h3 className="font-bold text-base">Đổi mật khẩu</h3>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              required
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
              placeholder="Mật khẩu hiện tại"
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <input
              type="password"
              required
              minLength={6}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="Xác nhận mật khẩu mới"
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <button type="submit" className="app-btn-primary px-4 py-2 text-xs font-bold">
              Cập nhật mật khẩu
            </button>
          </form>
        </div>

        {/* Email OTP Config */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <Mail size={18} className="text-accent-600" />
            <div>
              <h3 className="font-bold text-base">Cấu hình gửi mã OTP về Email thật</h3>
              <p className="text-xs text-slate-400">
                Dùng EmailJS miễn phí cho Đăng ký & Quên mật khẩu
              </p>
            </div>
          </div>
          <form onSubmit={handleSaveEmailJs} className="space-y-2.5">
            <input
              type="text"
              value={ejsService}
              onChange={(e) => setEjsService(e.target.value)}
              placeholder="EmailJS Service ID (VD: service_xxxx)"
              className="w-full px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <input
              type="text"
              value={ejsTemplate}
              onChange={(e) => setEjsTemplate(e.target.value)}
              placeholder="EmailJS Template ID (VD: template_xxxx)"
              className="w-full px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <input
              type="text"
              value={ejsKey}
              onChange={(e) => setEjsKey(e.target.value)}
              placeholder="EmailJS Public Key"
              className="w-full px-3 py-2 text-xs rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <button type="submit" className="app-btn-primary px-4 py-2 text-xs font-bold">
              Lưu cấu hình EmailJS
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: Appearance Personalization (Theme, Fonts, Wallpaper, Backup) */}
      <div className="lg:col-span-6 space-y-6">
        {/* Theme & Colors */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-2">
            <Palette size={18} className="text-accent-600" />
            <div>
              <h3 className="font-bold text-base">Giao diện & Màu sắc</h3>
              <p className="text-xs text-slate-400">Lưu riêng theo tài khoản của bạn</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Chế độ Sáng / Tối</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: 'Sáng', icon: Sun },
                  { id: 'dark', label: 'Tối', icon: Moon },
                  { id: 'system', label: 'Hệ thống', icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; icon: LucideIcon }>
              ).map((m) => {
                const Icon = m.icon;
                const active = preferences.themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => updatePreferences({ themeMode: m.id })}
                    className={`py-2.5 px-3 rounded-app-sm border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      active
                        ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon size={15} /> {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Bảng màu chủ đạo</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ACCENTS.map((a) => {
                const active = preferences.accentColor === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => updatePreferences({ accentColor: a.id })}
                    className={`p-2.5 rounded-app-sm border flex items-center gap-2 text-xs font-semibold transition ${
                      active
                        ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 ring-1 ring-accent-500'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-white/40 shadow-sm"
                      style={{ backgroundColor: a.swatch }}
                    />
                    <span className="truncate">{a.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Density, Radius, Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Mật độ hiển thị</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['compact', 'comfortable'] as DensityMode[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => updatePreferences({ density: d })}
                    className={`py-2 text-xs font-bold rounded-app-sm border ${
                      preferences.density === d
                        ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {d === 'compact' ? 'Gọn gàng' : 'Thoải mái'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Độ bo góc</p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'sharp', label: 'Vuông' },
                    { id: 'medium', label: 'Vừa' },
                    { id: 'rounded', label: 'Tròn' },
                  ] as Array<{ id: BorderRadiusMode; label: string }>
                ).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => updatePreferences({ borderRadius: r.id })}
                    className={`py-2 text-xs font-bold rounded-app-sm border ${
                      preferences.borderRadius === r.id
                        ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Đơn vị tiền tệ hiển thị</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'VND', label: 'VNĐ (1.250.000 ₫)' },
                  { id: 'USD', label: 'USD ($49.21)' },
                ] as Array<{ id: CurrencyCode; label: string }>
              ).map((c) => (
                <button
                  key={c.id}
                  onClick={() => updatePreferences({ currency: c.id })}
                  className={`py-2 px-3 text-xs font-bold rounded-app-sm border ${
                    preferences.currency === c.id
                      ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {preferences.currency === 'USD' && (
              <div className="mt-2.5 flex items-center gap-2 text-xs">
                <span className="text-slate-500">Tỷ giá quy đổi (1 USD =):</span>
                <input
                  type="number"
                  value={preferences.usdExchangeRate}
                  onChange={(e) =>
                    updatePreferences({ usdExchangeRate: Math.max(1000, Number(e.target.value)) })
                  }
                  className="w-28 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
                <span className="text-slate-500">₫</span>
              </div>
            )}
          </div>
        </div>

        {/* Font Family & Size Personalization */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <Type size={18} className="text-accent-600" />
            <div>
              <h3 className="font-bold text-base">Phông chữ & Cỡ chữ</h3>
              <p className="text-xs text-slate-400">Tất cả phông đều tối ưu đầy đủ dấu tiếng Việt</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FONTS.map((f) => {
              const active = preferences.fontFamily === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updatePreferences({ fontFamily: f.id })}
                  className={`p-3 rounded-app-sm border text-left transition ${
                    active
                      ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 ring-1 ring-accent-500'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                  style={{ fontFamily: f.css }}
                >
                  <p className="text-sm font-bold">{f.label}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{f.sample}</p>
                </button>
              );
            })}
          </div>

          <div>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Kích thước chữ</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'sm', label: 'Nhỏ' },
                  { id: 'md', label: 'Tiêu chuẩn' },
                  { id: 'lg', label: 'Lớn dễ đọc' },
                ] as Array<{ id: FontScaleMode; label: string }>
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updatePreferences({ fontScale: s.id })}
                  className={`py-2 text-xs font-bold rounded-app-sm border ${
                    preferences.fontScale === s.id
                      ? 'border-accent-600 bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-500'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Background Wallpaper Personalization */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon size={18} className="text-accent-600" />
              <div>
                <h3 className="font-bold text-base">Ảnh nền ứng dụng (Wallpaper)</h3>
                <p className="text-xs text-slate-400">Chọn hình nền nghệ thuật hoặc tải ảnh yêu thích của bạn</p>
              </div>
            </div>
            {preferences.wallpaperType !== 'none' && (
              <button
                type="button"
                onClick={() => updatePreferences({ wallpaperType: 'none', wallpaperValue: '' })}
                className="text-xs font-semibold text-rose-500 hover:underline"
              >
                Tắt ảnh nền
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => updatePreferences({ wallpaperType: 'none', wallpaperValue: '' })}
              className={`h-16 rounded-app-sm border text-xs font-bold flex items-center justify-center bg-slate-100 dark:bg-slate-800 ${
                preferences.wallpaperType === 'none'
                  ? 'border-accent-600 ring-2 ring-accent-500/40'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              Mặc định
            </button>

            {PRESET_WALLPAPERS.map((wp) => {
              const active = preferences.wallpaperType === 'preset' && preferences.wallpaperValue === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => updatePreferences({ wallpaperType: 'preset', wallpaperValue: wp.id })}
                  className={`h-16 rounded-app-sm border overflow-hidden relative flex items-end p-1.5 transition ${
                    active ? 'border-accent-600 ring-2 ring-accent-500/50 scale-[1.02]' : 'border-transparent'
                  }`}
                  style={{ background: wp.preview }}
                >
                  <span className="text-[10px] font-bold text-white drop-shadow truncate w-full text-left">
                    {wp.name}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => wallpaperInputRef.current?.click()}
              className={`h-16 rounded-app-sm border-2 border-dashed flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                preferences.wallpaperType === 'custom'
                  ? 'border-accent-600 text-accent-600 bg-accent-50/40 dark:bg-accent-500/10'
                  : 'border-slate-300 dark:border-slate-700 text-slate-500 hover:border-accent-500'
              }`}
            >
              <Upload size={15} />
              <span>Tải ảnh lên</span>
            </button>
            <input
              ref={wallpaperInputRef}
              type="file"
              accept="image/*"
              onChange={handleWallpaperUpload}
              className="hidden"
            />
          </div>

          {preferences.wallpaperType !== 'none' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Độ mờ ảnh nền</span>
                  <span>{preferences.wallpaperBlur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  value={preferences.wallpaperBlur}
                  onChange={(e) => updatePreferences({ wallpaperBlur: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Độ đậm thẻ nội dung</span>
                  <span>{preferences.cardOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={68}
                  max={100}
                  value={preferences.cardOpacity}
                  onChange={(e) => updatePreferences({ cardOpacity: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          )}
        </div>

        {/* Backup & Restore */}
        <div className="app-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-accent-600" />
            <h3 className="font-bold text-base">Sao lưu & Khôi phục dữ liệu</h3>
          </div>
          <p className="text-xs text-slate-400">
            Xuất toàn bộ giao dịch, ví, danh mục, mục tiêu, sổ nợ và hạn mức ra file JSON để chuyển sang máy khác.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportFullBackupJSON}
              className="px-3.5 py-2 text-xs font-bold rounded-app-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Download size={14} /> Tải bản sao lưu (.JSON)
            </button>
            <button
              onClick={() => importInputRef.current?.click()}
              className="px-3.5 py-2 text-xs font-bold rounded-app-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Upload size={14} /> Khôi phục từ JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
