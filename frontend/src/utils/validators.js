import { z } from 'zod';

/**
 * Login form validation schema
 */
export const loginSchema = z.object({
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  password: z.string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
});

/**
 * Registration form validation schema
 */
export const registerSchema = z.object({
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  password: z.string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  confirmPassword: z.string()
    .min(1, 'Please confirm your password'),
  firstName: z.string()
    .min(1, 'First name is required')
    .max(50, 'First name must be less than 50 characters'),
  lastName: z.string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be less than 50 characters'),
  phone: z.string()
    .min(1, 'Phone number is required')
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
  dateOfBirth: z.string()
    .min(1, 'Date of birth is required')
    .refine((date) => {
      const age = new Date().getFullYear() - new Date(date).getFullYear();
      return age >= 18;
    }, 'You must be at least 18 years old'),
  agreeToTerms: z.boolean()
    .refine((val) => val === true, 'You must agree to the terms and conditions'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

/**
 * Account creation validation schema
 */
export const accountSchema = z.object({
  type: z.enum(['savings', 'current', 'fixed deposit']),
  amount: z.number()
    .min(100, 'Minimum deposit is $100')
    .max(1000000, 'Maximum deposit is $1,000,000')
    .optional(),
  tenure: z.string()
    .optional(),
}).refine((data) => {
  // Fixed deposit requires amount and tenure
  if (data.type === 'fixed deposit') {
    return data.amount && data.amount >= 100 && data.tenure;
  }
  return true;
}, {
  message: 'Fixed deposit requires initial deposit and tenure selection',
});

/**
 * Transfer form validation schema
 */
export const transferSchema = z.object({
  fromAccount: z.string()
    .min(1, 'Please select a source account'),
  toAccountNo: z.string()
    .min(1, 'Account number is required')
    .regex(/^\d{16}$/, 'Account number must be 16 digits'),
  toIfsc: z.string()
    .min(1, 'IFSC code is required')
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code format'),
  amount: z.number()
    .min(0.01, 'Amount must be greater than 0')
    .max(1000000, 'Amount cannot exceed $1,000,000'),
  remarks: z.string()
    .max(100, 'Remarks must be less than 100 characters')
    .optional(),
});

/**
 * Bill payment form validation schema
 */
export const billPaySchema = z.object({
  fromAccount: z.string()
    .min(1, 'Please select a source account'),
  biller: z.string()
    .min(1, 'Please select a biller'),
  consumerNumber: z.string()
    .min(1, 'Consumer number is required')
    .max(50, 'Consumer number must be less than 50 characters'),
  amount: z.number()
    .min(0.01, 'Amount must be greater than 0')
    .max(50000, 'Amount cannot exceed $50,000'),
  remarks: z.string()
    .max(100, 'Remarks must be less than 100 characters')
    .optional(),
});

/**
 * Loan application validation schema
 */
export const loanSchema = z.object({
  type: z.enum(['personal', 'home', 'auto', 'education']),
  amount: z.number()
    .min(1000, 'Minimum loan amount is $1,000')
    .max(1000000, 'Maximum loan amount is $1,000,000'),
  tenureMonths: z.enum(['12', '24', '36', '48', '60']),
  purpose: z.string()
    .min(10, 'Please provide more details about the loan purpose')
    .max(500, 'Purpose must be less than 500 characters'),
  accountId: z.string()
    .min(1, 'Please select a disbursement account'),
});

/**
 * Card issuance validation schema
 */
export const cardSchema = z.object({
  type: z.enum(['debit', 'credit']),
  accountId: z.string()
    .min(1, 'Please select an account'),
  creditLimit: z.number()
    .min(500, 'Minimum credit limit is $500')
    .max(50000, 'Maximum credit limit is $50,000')
    .optional(),
});

/**
 * Profile update validation schema
 */
export const profileSchema = z.object({
  fullName: z.string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be less than 100 characters'),
  email: z.string()
    .email('Invalid email address'),
  phone: z.string()
    .optional()
    .refine((phone) => !phone || /^\+?[1-9]\d{1,14}$/.test(phone), 'Invalid phone number format'),
  address: z.string()
    .optional(),
});

/**
 * Password change validation schema
 */
export const passwordSchema = z.object({
  currentPassword: z.string()
    .min(1, 'Current password is required'),
  newPassword: z.string()
    .min(1, 'New password is required')
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  confirmPassword: z.string()
    .min(1, 'Please confirm your new password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});