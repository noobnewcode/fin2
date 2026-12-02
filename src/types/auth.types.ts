export interface User {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  displayName: string;
  avatarUrl?: string;
  emailVerified?: boolean;
  recoveryPinHash?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  userId: string;
  email: string;
  loggedInAt: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
}

export interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export interface OtpSendResult {
  deliveryMode: 'emailjs' | 'demo_inbox';
  expiresAt: number;
  demoCode?: string;
  email: string;
}
