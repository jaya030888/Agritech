import { z } from 'zod';

export type UserRole = 'farmer' | 'buyer';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isDemo: boolean;
}

interface StoredAccount extends AuthUser {
  passwordHash: string;
}

export const DEMO_ACCOUNTS = {
  farmer: {
    fullName: 'Magadh Kisan FPO (Demo Farmer)',
    email: 'farmer.demo@mandifair.in',
    password: 'FarmerDemo#2026',
    role: 'farmer' as const,
  },
  buyer: {
    fullName: 'Nalanda Agro Rice Mill (Demo Buyer)',
    email: 'buyer.demo@mandifair.in',
    password: 'BuyerDemo#2026',
    role: 'buyer' as const,
  },
};

export const LoginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const SignupSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
    role: z.enum(['farmer', 'buyer']),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const ACCOUNTS_KEY = 'mandifair_auth_accounts_v1';
const SESSION_KEY = 'mandifair_auth_session_v1';

async function hashPassword(password: string): Promise<string> {
  const encoded = new TextEncoder().encode(`mandifair-salt:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function ensureSeededAccounts(): Promise<StoredAccount[]> {
  let existing: StoredAccount[] = [];
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) existing = JSON.parse(raw) as StoredAccount[];
  } catch {
    existing = [];
  }

  const hasFarmerDemo = existing.some((a) => a.email === DEMO_ACCOUNTS.farmer.email);
  const hasBuyerDemo = existing.some((a) => a.email === DEMO_ACCOUNTS.buyer.email);

  if (!hasFarmerDemo || !hasBuyerDemo) {
    const [farmerHash, buyerHash] = await Promise.all([
      hashPassword(DEMO_ACCOUNTS.farmer.password),
      hashPassword(DEMO_ACCOUNTS.buyer.password),
    ]);
    if (!hasFarmerDemo) {
      existing.push({
        id: 'demo-farmer-1',
        fullName: DEMO_ACCOUNTS.farmer.fullName,
        email: DEMO_ACCOUNTS.farmer.email,
        role: 'farmer',
        isDemo: true,
        passwordHash: farmerHash,
      });
    }
    if (!hasBuyerDemo) {
      existing.push({
        id: 'demo-buyer-1',
        fullName: DEMO_ACCOUNTS.buyer.fullName,
        email: DEMO_ACCOUNTS.buyer.email,
        role: 'buyer',
        isDemo: true,
        passwordHash: buyerHash,
      });
    }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(existing));
  }

  return existing;
}

export function getPasswordStrength(password: string): {
  label: 'Weak' | 'Fair' | 'Strong';
  score: number;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { label: 'Weak', score };
  if (score <= 3) return { label: 'Fair', score };
  return { label: 'Strong', score };
}

export function canPerformAction(
  user: AuthUser | null,
  action: 'create_listing' | 'create_buyer_offer' | 'record_inspection' | 'accept_or_dispute',
): boolean {
  if (!user) return false;
  switch (action) {
    case 'create_listing':
    case 'accept_or_dispute':
      return user.role === 'farmer';
    case 'create_buyer_offer':
    case 'record_inspection':
      return user.role === 'buyer';
  }
}

export const authService = {
  getSession(): AuthUser | null {
    try {
      const raw =
        localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  },

  async login(params: {
    email: string;
    password: string;
    rememberMe: boolean;
  }): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
    const parsed = LoginSchema.safeParse({
      email: params.email.trim().toLowerCase(),
      password: params.password,
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid credentials' };
    }

    const accounts = await ensureSeededAccounts();
    const match = accounts.find((a) => a.email === parsed.data.email);
    if (!match) {
      return { ok: false, error: 'Invalid email or password' };
    }

    const candidateHash = await hashPassword(parsed.data.password);
    if (candidateHash !== match.passwordHash) {
      return { ok: false, error: 'Invalid email or password' };
    }

    const user: AuthUser = {
      id: match.id,
      fullName: match.fullName,
      email: match.email,
      role: match.role,
      isDemo: match.isDemo,
    };

    const storage = params.rememberMe ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, JSON.stringify(user));
    return { ok: true, user };
  },

  async signup(params: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  }): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
    const parsed = SignupSchema.safeParse({
      ...params,
      email: params.email.trim().toLowerCase(),
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const accounts = await ensureSeededAccounts();
    if (accounts.some((a) => a.email === parsed.data.email)) {
      return { ok: false, error: 'An account with this email already exists' };
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const newAccount: StoredAccount = {
      id: `usr-${Date.now()}`,
      fullName: parsed.data.fullName.trim(),
      email: parsed.data.email,
      role: parsed.data.role,
      isDemo: false,
      passwordHash,
    };
    accounts.push(newAccount);
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));

    const user: AuthUser = {
      id: newAccount.id,
      fullName: newAccount.fullName,
      email: newAccount.email,
      role: newAccount.role,
      isDemo: false,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return { ok: true, user };
  },
};
