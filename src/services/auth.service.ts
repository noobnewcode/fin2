import { OtpSendResult, RegisterPayload, Session, User } from '../types/auth.types';
import { DEFAULT_PREFERENCES, UserPreferences } from '../types/theme.types';
import { generateId, generateSalt, hashSecret } from '../lib/crypto';
import { STORAGE_KEYS, readTable, writeTable } from '../lib/storage';
import { initDefaultsForUser } from './category.service';
import { sendEmailOtp, verifyEmailOtp } from './emailOtp.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getAllUsers(): User[] {
  return readTable<User[]>(STORAGE_KEYS.USERS, []);
}

export function getCurrentSession(): Session | null {
  return readTable<Session | null>(STORAGE_KEYS.SESSION, null);
}

export function getCurrentUser(): User | null {
  const session = getCurrentSession();
  if (!session) return null;
  const users = getAllUsers();
  return users.find((u) => u.id === session.userId) ?? null;
}

export function getUserPreferences(userId: string): UserPreferences {
  const all = readTable<UserPreferences[]>(STORAGE_KEYS.PREFERENCES, []);
  const found = all.find((p) => p.userId === userId);
  return found ? { ...DEFAULT_PREFERENCES(userId), ...found } : DEFAULT_PREFERENCES(userId);
}

export function saveUserPreferences(prefs: UserPreferences): void {
  const all = readTable<UserPreferences[]>(STORAGE_KEYS.PREFERENCES, []);
  const others = all.filter((p) => p.userId !== prefs.userId);
  writeTable(STORAGE_KEYS.PREFERENCES, [...others, prefs]);
}

export async function requestRegisterOtp(payload: RegisterPayload): Promise<OtpSendResult> {
  const email = payload.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Định dạng email không hợp lệ.');
  }
  if (payload.password.length < 6) {
    throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
  }
  if (!payload.displayName.trim()) {
    throw new Error('Vui lòng nhập tên hiển thị.');
  }

  const users = getAllUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error('Email này đã được đăng ký. Hãy đăng nhập hoặc chọn Quên mật khẩu.');
  }

  return await sendEmailOtp(email, 'register', payload.displayName.trim());
}

export async function completeRegistrationWithOtp(
  payload: RegisterPayload,
  otpCode: string
): Promise<User> {
  const email = payload.email.trim().toLowerCase();
  await verifyEmailOtp(email, 'register', otpCode);

  const users = getAllUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error('Email này đã được đăng ký.');
  }

  const salt = generateSalt();
  const passwordHash = await hashSecret(payload.password, salt);
  const now = new Date().toISOString();

  const newUser: User = {
    id: generateId(),
    email,
    passwordHash,
    salt,
    displayName: payload.displayName.trim(),
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };

  writeTable(STORAGE_KEYS.USERS, [...users, newUser]);
  saveUserPreferences(DEFAULT_PREFERENCES(newUser.id));
  initDefaultsForUser(newUser.id);

  const session: Session = {
    userId: newUser.id,
    email: newUser.email,
    loggedInAt: now,
  };
  writeTable(STORAGE_KEYS.SESSION, session);
  return newUser;
}

export async function loginUser(emailRaw: string, password: string): Promise<User> {
  const email = emailRaw.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Định dạng email không hợp lệ.');
  }
  const users = getAllUsers();
  const user = users.find((u) => u.email === email);
  if (!user) {
    throw new Error('Email hoặc mật khẩu không chính xác.');
  }
  const hash = await hashSecret(password, user.salt);
  if (hash !== user.passwordHash) {
    throw new Error('Email hoặc mật khẩu không chính xác.');
  }

  const session: Session = {
    userId: user.id,
    email: user.email,
    loggedInAt: new Date().toISOString(),
  };
  writeTable(STORAGE_KEYS.SESSION, session);
  return user;
}

export function logoutUser(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

export async function requestPasswordResetOtp(emailRaw: string): Promise<OtpSendResult> {
  const email = emailRaw.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Định dạng email không hợp lệ.');
  }
  const users = getAllUsers();
  const user = users.find((u) => u.email === email);
  if (!user) {
    throw new Error('Không tìm thấy tài khoản nào gắn với email này.');
  }
  return await sendEmailOtp(email, 'reset_password', user.displayName);
}

export async function resetPasswordWithOtp(
  emailRaw: string,
  otpCode: string,
  newPassword: string
): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  if (newPassword.length < 6) {
    throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
  }
  await verifyEmailOtp(email, 'reset_password', otpCode);

  const users = getAllUsers();
  const idx = users.findIndex((u) => u.email === email);
  if (idx === -1) {
    throw new Error('Không tìm thấy tài khoản với email này.');
  }

  const newSalt = generateSalt();
  const newPasswordHash = await hashSecret(newPassword, newSalt);

  users[idx] = {
    ...users[idx],
    salt: newSalt,
    passwordHash: newPasswordHash,
    updatedAt: new Date().toISOString(),
  };
  writeTable(STORAGE_KEYS.USERS, users);
}

export async function updateProfile(
  userId: string,
  updates: { displayName?: string; avatarUrl?: string | null }
): Promise<User> {
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Không tìm thấy người dùng.');
  const nextUser = { ...users[idx] };
  if (updates.displayName !== undefined) nextUser.displayName = updates.displayName.trim();
  if (updates.avatarUrl === null) {
    delete nextUser.avatarUrl;
  } else if (updates.avatarUrl !== undefined) {
    nextUser.avatarUrl = updates.avatarUrl;
  }
  nextUser.updatedAt = new Date().toISOString();
  users[idx] = nextUser;
  writeTable(STORAGE_KEYS.USERS, users);
  return users[idx];
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (newPassword.length < 6) {
    throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
  }
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Không tìm thấy người dùng.');
  const user = users[idx];
  const oldHash = await hashSecret(currentPassword, user.salt);
  if (oldHash !== user.passwordHash) {
    throw new Error('Mật khẩu hiện tại không đúng.');
  }
  const newPasswordHash = await hashSecret(newPassword, user.salt);
  users[idx] = {
    ...user,
    passwordHash: newPasswordHash,
    updatedAt: new Date().toISOString(),
  };
  writeTable(STORAGE_KEYS.USERS, users);
}
