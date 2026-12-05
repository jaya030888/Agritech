import { expect, test } from 'vitest';
import {
  DEMO_ACCOUNTS,
  LoginSchema,
  SignupSchema,
  canPerformAction,
  getPasswordStrength,
  type AuthUser,
} from '../src/services/authService';

test('Demo accounts have valid emails and strong passwords', () => {
  expect(LoginSchema.safeParse(DEMO_ACCOUNTS.farmer).success).toBe(true);
  expect(LoginSchema.safeParse(DEMO_ACCOUNTS.buyer).success).toBe(true);
  expect(getPasswordStrength(DEMO_ACCOUNTS.farmer.password).label).toBe('Strong');
  expect(getPasswordStrength(DEMO_ACCOUNTS.buyer.password).label).toBe('Strong');
});

test('SignupSchema validates matching passwords and role selection', () => {
  const valid = SignupSchema.safeParse({
    fullName: 'Magadh Kisan FPO',
    email: 'fpo@example.com',
    password: 'Password1',
    confirmPassword: 'Password1',
    role: 'farmer',
  });
  expect(valid.success).toBe(true);

  const mismatch = SignupSchema.safeParse({
    fullName: 'Magadh Kisan FPO',
    email: 'fpo@example.com',
    password: 'Password1',
    confirmPassword: 'Password2',
    role: 'farmer',
  });
  expect(mismatch.success).toBe(false);
});

test('Role-based permissions separate Farmer and Buyer actions', () => {
  const farmer: AuthUser = {
    id: 'demo-farmer-1',
    fullName: 'Demo Farmer',
    email: DEMO_ACCOUNTS.farmer.email,
    role: 'farmer',
    isDemo: true,
  };
  const buyer: AuthUser = {
    id: 'demo-buyer-1',
    fullName: 'Demo Buyer',
    email: DEMO_ACCOUNTS.buyer.email,
    role: 'buyer',
    isDemo: true,
  };

  expect(canPerformAction(farmer, 'create_listing')).toBe(true);
  expect(canPerformAction(farmer, 'accept_or_dispute')).toBe(true);
  expect(canPerformAction(farmer, 'create_buyer_offer')).toBe(false);
  expect(canPerformAction(farmer, 'record_inspection')).toBe(false);

  expect(canPerformAction(buyer, 'create_buyer_offer')).toBe(true);
  expect(canPerformAction(buyer, 'record_inspection')).toBe(true);
  expect(canPerformAction(buyer, 'create_listing')).toBe(false);
  expect(canPerformAction(buyer, 'accept_or_dispute')).toBe(false);
  expect(canPerformAction(null, 'create_listing')).toBe(false);
});
