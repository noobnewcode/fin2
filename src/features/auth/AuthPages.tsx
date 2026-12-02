import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  getEmailJsConfig,
  isRealEmailConfigured,
  saveEmailJsConfig,
} from '../../services/emailOtp.service';
import { Modal } from '../../components/ui/Modal';

type Mode = 'login' | 'register' | 'forgot';

export const AuthPages: React.FC = () => {
  const { login, sendRegisterOtp, verifyRegister, sendResetOtp, verifyResetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [step, setStep] = useState<1 | 2>(1);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [cooldown, setCooldown] = useState(0);
  const [demoMailCode, setDemoMailCode] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'emailjs' | 'demo_inbox' | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // EmailJS Config Modal
  const [emailCfgOpen, setEmailCfgOpen] = useState(false);
  const [ejsService, setEjsService] = useState('');
  const [ejsTemplate, setEjsTemplate] = useState('');
  const [ejsPublicKey, setEjsPublicKey] = useState('');
  const [realMailReady, setRealMailReady] = useState(isRealEmailConfigured());

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const openEmailConfig = () => {
    const cfg = getEmailJsConfig();
    setEjsService(cfg.serviceId);
    setEjsTemplate(cfg.templateId);
    setEjsPublicKey(cfg.publicKey);
    setEmailCfgOpen(true);
  };

  const handleSaveEmailConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveEmailJsConfig({
      serviceId: ejsService,
      templateId: ejsTemplate,
      publicKey: ejsPublicKey,
    });
    setRealMailReady(isRealEmailConfigured());
    setEmailCfgOpen(false);
    setSuccessMsg(
      isRealEmailConfigured()
        ? 'Đã lưu cấu hình EmailJS! Từ giờ mã xác nhận sẽ được gửi trực tiếp về hộp thư Email thật.'
        : 'Đã chuyển về chế độ Hộp thư mô phỏng (Demo OTP).'
    );
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setStep(1);
    setOtpCode('');
    setDemoMailCode(null);
    setDeliveryMode(null);
    setError('');
    setSuccessMsg('');
  };

  const handleRequestOtp = async () => {
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Mật khẩu xác nhận không khớp.');
        }
        const res = await sendRegisterOtp({ email, password, displayName });
        setDeliveryMode(res.deliveryMode);
        setDemoMailCode(res.demoCode ?? null);
        setStep(2);
        setCooldown(60);
      } else if (mode === 'forgot') {
        const res = await sendResetOtp(email);
        setDeliveryMode(res.deliveryMode);
        setDemoMailCode(res.demoCode ?? null);
        setStep(2);
        setCooldown(60);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi mã xác nhận.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'login') {
      setSubmitting(true);
      try {
        await login(email, password);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (step === 1) {
      await handleRequestOtp();
      return;
    }

    // Step 2: Verify OTP
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await verifyRegister({ email, password, displayName }, otpCode);
      } else if (mode === 'forgot') {
        if (password !== confirmPassword) {
          throw new Error('Mật khẩu mới xác nhận không khớp.');
        }
        await verifyResetPassword(email, otpCode, password);
        setSuccessMsg('Xác thực Email thành công & đã đặt lại mật khẩu mới! Hãy đăng nhập lại.');
        setMode('login');
        setStep(1);
        setPassword('');
        setConfirmPassword('');
        setOtpCode('');
        setDemoMailCode(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực thất bại.');
    } finally {
      setSubmitting(false);
    }
  };


  const copyDemoOtp = () => {
    if (!demoMailCode) return;
    navigator.clipboard?.writeText(demoMailCode).catch(() => {});
    setOtpCode(demoMailCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Left Branding Panel */}
        <div className="hidden md:flex flex-col justify-between p-8 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center">
                <Wallet size={24} />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">FinTrack Pro</h1>
                <p className="text-xs text-blue-100">Quản lý chi tiêu chuẩn thực tế</p>
              </div>
            </div>
            <h2 className="text-2xl font-bold leading-snug mb-4">
              Kiểm soát dòng tiền, sổ nợ và mục tiêu theo phong cách của riêng bạn.
            </h2>
            <ul className="space-y-3 text-sm text-blue-100">
              <li className="flex items-center gap-2.5">
                <MailCheck size={17} className="text-emerald-300 shrink-0" />
                Đăng ký & Quên mật khẩu xác thực bằng mã OTP 6 số gửi về Email
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck size={17} className="text-sky-300 shrink-0" />
                Tách biệt dữ liệu theo tài khoản & mã hóa mật khẩu SHA-256
              </li>
              <li className="flex items-center gap-2.5">
                <Sparkles size={17} className="text-amber-300 shrink-0" />
                Cá nhân hóa Phông chữ, Ảnh đại diện, Ảnh nền & Nhắc nhở âm thanh
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={openEmailConfig}
              className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <Settings2 size={14} />
              {realMailReady ? 'Email thật (EmailJS): Đã kích hoạt ✓' : 'Cấu hình gửi mã OTP về Email thật'}
            </button>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 flex flex-col justify-center">
          <div className="md:hidden flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Wallet size={19} />
              </div>
              <span className="font-extrabold text-lg">FinTrack Pro</span>
            </div>
            <button
              type="button"
              onClick={openEmailConfig}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500"
              title="Cấu hình gửi Email thật"
            >
              <Settings2 size={16} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {mode === 'login'
                ? 'Đăng nhập'
                : mode === 'register'
                ? step === 1
                  ? 'Tạo tài khoản mới'
                  : 'Xác thực Email'
                : step === 1
                ? 'Quên mật khẩu'
                : 'Nhập mã & Đổi mật khẩu'}
            </h2>
            {step === 2 && (
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError('');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"
              >
                <ArrowLeft size={14} /> Quay lại
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
            {mode === 'login'
              ? 'Chào mừng trở lại! Đăng nhập để tiếp tục quản lý tài chính.'
              : step === 1
              ? 'Hệ thống sẽ gửi mã xác nhận gồm 6 chữ số đến hộp thư Email của bạn.'
              : `Nhập mã OTP 6 số vừa gửi tới ${email}.`}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {successMsg}
            </div>
          )}

          {/* OTP Delivery Notice */}
          {step === 2 && deliveryMode === 'emailjs' && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2.5">
              <MailCheck size={17} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Đã gửi mã OTP thật về hộp thư Email!</p>
                <p className="opacity-90 mt-0.5">
                  Kiểm tra hộp thư đến (hoặc mục Thư rác/Spam) của <strong>{email}</strong>. Mã có hiệu lực trong 5 phút.
                </p>
              </div>
            </div>
          )}

          {step === 2 && deliveryMode === 'demo_inbox' && demoMailCode && (
            <div className="mb-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Mail size={14} /> Hộp thư mô phỏng (chưa gắn EmailJS)
                </span>
                <button
                  type="button"
                  onClick={openEmailConfig}
                  className="text-[11px] font-bold text-blue-600 hover:underline"
                >
                  Bật gửi Gmail thật
                </button>
              </div>
              <p className="text-amber-900/80 dark:text-amber-200/80">
                Mã xác nhận gửi tới <strong>{email}</strong> là:
              </p>
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-800">
                <span className="font-mono text-lg font-extrabold tracking-[0.3em] text-blue-600">
                  {demoMailCode}
                </span>
                <button
                  type="button"
                  onClick={copyDemoOtp}
                  className="px-2.5 py-1 rounded bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-300 font-bold text-[11px] flex items-center gap-1"
                >
                  {copiedCode ? <CheckCircle2 size={13} /> : <Copy size={13} />}
                  {copiedCode ? 'Đã điền' : 'Điền nhanh'}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Step 1 fields */}
            {(mode === 'login' || step === 1) && (
              <>
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Tên hiển thị
                    </label>
                    <div className="relative">
                      <UserIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ban@gmail.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {(mode === 'login' || mode === 'register') && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Xác nhận mật khẩu
                    </label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}

                {mode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Step 2 fields: OTP + New Password (for forgot) */}
            {step === 2 && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Mã xác nhận OTP (6 chữ số)
                    </label>
                    <button
                      type="button"
                      disabled={cooldown > 0 || submitting}
                      onClick={handleRequestOtp}
                      className="text-[11px] font-semibold text-blue-600 disabled:text-slate-400 flex items-center gap-1"
                    >
                      <RefreshCw size={12} />
                      {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : 'Gửi lại mã'}
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Nhập 6 chữ số"
                      className="w-full pl-9 pr-3 py-2.5 text-center font-mono text-base font-bold tracking-[0.35em] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {mode === 'forgot' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Mật khẩu mới
                      </label>
                      <div className="relative">
                        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPass ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Tối thiểu 6 ký tự"
                          className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Xác nhận mật khẩu mới
                      </label>
                      <div className="relative">
                        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPass ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Nhập lại mật khẩu mới"
                          className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting
                ? 'Đang xử lý...'
                : mode === 'login'
                ? 'Đăng nhập'
                : step === 1
                ? 'Gửi mã xác nhận về Email'
                : mode === 'register'
                ? 'Xác nhận mã & Tạo tài khoản'
                : 'Xác nhận mã & Đặt lại mật khẩu'}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login' ? (
              <>
                Chưa có tài khoản?{' '}
                <button onClick={() => switchMode('register')} className="font-bold text-blue-600 hover:underline">
                  Đăng ký ngay
                </button>
              </>
            ) : (
              <>
                Đã có tài khoản?{' '}
                <button onClick={() => switchMode('login')} className="font-bold text-blue-600 hover:underline">
                  Quay lại đăng nhập
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* EmailJS Real Email Setup Modal */}
      <Modal
        open={emailCfgOpen}
        onClose={() => setEmailCfgOpen(false)}
        title="Cấu hình gửi mã OTP về Email thật (EmailJS)"
        subtitle="Miễn phí 200 email/tháng, không cần server backend"
      >
        <form onSubmit={handleSaveEmailConfig} className="space-y-4">
          <div className="p-3 rounded-app-sm bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
            <p className="font-bold text-slate-900 dark:text-white">Hướng dẫn kết nối nhanh (2 phút):</p>
            <p>1. Tạo tài khoản miễn phí tại <strong>emailjs.com</strong> → nối <strong>Gmail</strong> trong mục <em>Email Services</em> để lấy <strong>Service ID</strong>.</p>
            <p>2. Tạo mẫu thư trong <em>Email Templates</em> với nội dung chứa biến <code className="px-1 bg-slate-200 dark:bg-slate-700 rounded">{'{{otp_code}}'}</code> và trường To Email đặt là <code className="px-1 bg-slate-200 dark:bg-slate-700 rounded">{'{{to_email}}'}</code> để lấy <strong>Template ID</strong>.</p>
            <p>3. Vào mục <em>Account</em> để copy <strong>Public Key</strong> rồi dán vào 3 ô bên dưới (hoặc thêm vào Vercel Environment Variables).</p>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Service ID</label>
            <input
              type="text"
              value={ejsService}
              onChange={(e) => setEjsService(e.target.value)}
              placeholder="VD: service_xxxxxxx"
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Template ID</label>
            <input
              type="text"
              value={ejsTemplate}
              onChange={(e) => setEjsTemplate(e.target.value)}
              placeholder="VD: template_xxxxxxx"
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Public Key</label>
            <input
              type="text"
              value={ejsPublicKey}
              onChange={(e) => setEjsPublicKey(e.target.value)}
              placeholder="VD: xxxxxxxxxxxxxxxx"
              className="w-full px-3 py-2 text-sm rounded-app-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEjsService('');
                setEjsTemplate('');
                setEjsPublicKey('');
              }}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:underline"
            >
              Xóa (Dùng mô phỏng)
            </button>
            <button type="submit" className="app-btn-primary px-4 py-2 text-xs font-bold">
              Lưu cấu hình
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
