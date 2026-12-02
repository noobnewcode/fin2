import { EmailJsConfig, OtpSendResult } from '../types/auth.types';
import { generateSalt, hashSecret } from '../lib/crypto';
import { STORAGE_KEYS, readTable, writeTable } from '../lib/storage';

type OtpPurpose = 'register' | 'reset_password';

interface StoredOtpRecord {
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
}

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;

export function getEmailJsConfig(): EmailJsConfig {
  const envService = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
  const envTemplate = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
  const envKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
  if (envService && envTemplate && envKey) {
    return { serviceId: envService, templateId: envTemplate, publicKey: envKey };
  }
  return readTable<EmailJsConfig>(STORAGE_KEYS.EMAILJS_CONFIG, {
    serviceId: '',
    templateId: '',
    publicKey: '',
  });
}

export function saveEmailJsConfig(cfg: EmailJsConfig): void {
  writeTable(STORAGE_KEYS.EMAILJS_CONFIG, {
    serviceId: cfg.serviceId.trim(),
    templateId: cfg.templateId.trim(),
    publicKey: cfg.publicKey.trim(),
  });
}

export function isRealEmailConfigured(): boolean {
  const cfg = getEmailJsConfig();
  return Boolean(cfg.serviceId && cfg.templateId && cfg.publicKey);
}

function generateSixDigitOtp(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function sendEmailOtp(
  emailRaw: string,
  purpose: OtpPurpose,
  displayName?: string
): Promise<OtpSendResult> {
  const email = emailRaw.trim().toLowerCase();
  const code = generateSixDigitOtp();
  const salt = generateSalt(8);
  const codeHash = await hashSecret(code, salt);
  const expiresAt = Date.now() + OTP_TTL_MS;

  const records = readTable<StoredOtpRecord[]>(STORAGE_KEYS.OTP_STORE, []).filter(
    (r) => !(r.email === email && r.purpose === purpose) && r.expiresAt > Date.now()
  );
  records.push({
    email,
    purpose,
    codeHash,
    salt,
    expiresAt,
    attempts: 0,
  });
  writeTable(STORAGE_KEYS.OTP_STORE, records);

  const cfg = getEmailJsConfig();
  if (cfg.serviceId && cfg.templateId && cfg.publicKey) {
    const subjectText =
      purpose === 'register'
        ? 'Mã xác nhận đăng ký FinTrack Pro'
        : 'Mã khôi phục mật khẩu FinTrack Pro';
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cfg.serviceId,
        template_id: cfg.templateId,
        user_id: cfg.publicKey,
        template_params: {
          to_email: email,
          email,
          to_name: displayName || email.split('@')[0],
          otp_code: code,
          passcode: code,
          code,
          subject: subjectText,
          app_name: 'FinTrack Pro',
          expires_minutes: '5',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `Không thể gửi email qua EmailJS (${response.status}). Hãy kiểm tra lại Service ID / Template ID / Public Key. ${errText}`
      );
    }

    return {
      deliveryMode: 'emailjs',
      expiresAt,
      email,
    };
  }

  // Fallback: Simulated Inbox Preview so user can still test OTP immediately without server setup
  return {
    deliveryMode: 'demo_inbox',
    expiresAt,
    demoCode: code,
    email,
  };
}

export async function verifyEmailOtp(
  emailRaw: string,
  purpose: OtpPurpose,
  inputCode: string
): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  const cleanCode = inputCode.replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    throw new Error('Vui lòng nhập đủ 6 chữ số mã xác nhận.');
  }

  const records = readTable<StoredOtpRecord[]>(STORAGE_KEYS.OTP_STORE, []);
  const idx = records.findIndex((r) => r.email === email && r.purpose === purpose);
  if (idx === -1) {
    throw new Error('Chưa có mã xác nhận hoặc mã đã hết hạn. Vui lòng gửi lại mã mới.');
  }

  const record = records[idx];
  if (Date.now() > record.expiresAt) {
    writeTable(
      STORAGE_KEYS.OTP_STORE,
      records.filter((_, i) => i !== idx)
    );
    throw new Error('Mã xác nhận đã hết hạn (quá 5 phút). Vui lòng bấm gửi lại mã.');
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    writeTable(
      STORAGE_KEYS.OTP_STORE,
      records.filter((_, i) => i !== idx)
    );
    throw new Error('Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu gửi mã xác nhận mới.');
  }

  const hash = await hashSecret(cleanCode, record.salt);
  if (hash !== record.codeHash) {
    records[idx] = { ...record, attempts: record.attempts + 1 };
    writeTable(STORAGE_KEYS.OTP_STORE, records);
    const left = MAX_ATTEMPTS - records[idx].attempts;
    throw new Error(`Mã xác nhận không đúng (còn ${left} lần thử).`);
  }

  // Verified -> consume OTP
  writeTable(
    STORAGE_KEYS.OTP_STORE,
    records.filter((_, i) => i !== idx)
  );
}
