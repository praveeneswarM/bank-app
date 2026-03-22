import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ChevronRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import PropTypes from 'prop-types';

import { register } from '@/api/auth.api';
import { initiateKYC } from '@/api/kyc.api';
import useAuthStore from '@/store/auth.store'; 
import { Button, Input } from '@/components/ui';
import cn from '@/utils/cn';

// Step schemas
const step1Schema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Valid email required'),
  phone: z.string().optional(),
});

const step2Schema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Must contain at least one special character'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Password strength indicator component
 * @param {Object} props
 * @param {string} props.password
 */
function PasswordStrengthIndicator({ password }) {
  const checks = [
    { regex: /.{8,}/, label: '8+ characters' },
    { regex: /[A-Z]/, label: 'Uppercase' },
    { regex: /[0-9]/, label: 'Number' },
    { regex: /[^A-Za-z0-9]/, label: 'Special' },
  ];

  const strength = checks.filter((check) => check.regex.test(password)).length;
  const strengthColors = ['bg-status-error', 'bg-status-warning', 'bg-status-warning', 'bg-status-success', 'bg-status-success'];

  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-1 h-1">
        {checks.map((_, index) => (
          <div
            key={index}
            className={cn(
              'h-full flex-1 rounded-full transition-colors duration-300',
              index < strength ? strengthColors[strength] : 'bg-surface-border'
            )}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {checks.map((check, index) => (
          <div
            key={index}
            className={cn(
              'flex items-center gap-1',
              check.regex.test(password) ? 'text-status-success' : 'text-ink-tertiary'
            )}
          >
            <Check size={12} className={cn(check.regex.test(password) ? 'opacity-100' : 'opacity-0')} />
            <span>{check.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

PasswordStrengthIndicator.propTypes = {
  password: PropTypes.string.isRequired,
};

/**
 * Multi-step registration page
 * @returns {JSX.Element} Registration page
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const login = useAuthStore((state) => state.login);

  const step1Form = useForm({
    resolver: zodResolver(step1Schema),
    defaultValues: formData,
  });

  const step2Form = useForm({
    resolver: zodResolver(step2Schema),
    defaultValues: formData,
  });

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: async (data) => {
      login(data.user, data.accessToken, data.refreshToken);
      
      // Initiate KYC in background
      try {
        await initiateKYC();
      } catch (error) {
        // Non-blocking - KYC can be started later
        console.error('KYC initiation failed:', error);
      }

      toast.success('Registration successful!');
      navigate('/');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Registration failed');
    },
  });

  const onStep1Submit = (data) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep(2);
  };

  const onStep2Submit = (data) => {
    const finalData = {
  name: formData.fullName, // ✅ FIX
  email: formData.email,
  phone: formData.phone,
  password: data.password,
};
  console.log("Sending data:", finalData);
    registerMutation.mutate(finalData);
  };

  const password = step2Form.watch('password', '');

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-mono font-bold text-brand-500 tracking-tight">
            NeoBank
          </h1>
          <p className="text-ink-secondary mt-2">Create your account</p>
        </div>

        {/* Registration Card */}
        <div className="bg-surface-card rounded-xl p-8 border border-surface-border">
          {/* Progress Steps */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {[1, 2].map((stepNumber) => (
                <div key={stepNumber} className="flex items-center">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors',
                      step >= stepNumber
                        ? 'bg-brand-500 text-white'
                        : 'bg-surface-elevated text-ink-tertiary'
                    )}
                  >
                    {stepNumber}
                  </div>
                  {stepNumber < 2 && (
                    <div
                      className={cn(
                        'w-16 h-0.5 mx-2 transition-colors',
                        step > stepNumber ? 'bg-brand-500' : 'bg-surface-border'
                      )}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-ink-secondary">
              <span>Personal Info</span>
              <span>Security</span>
            </div>
          </div>

          {/* Step 1: Personal Information */}
          {step === 1 && (
            <form onSubmit={step1Form.handleSubmit(onStep1Submit)} className="space-y-5">
              <Input
                label="Full Name"
                placeholder="John Doe"
                error={step1Form.formState.errors.fullName?.message}
                {...step1Form.register('fullName')}
              />

              <Input
                label="Email"
                type="email"
                placeholder="john@example.com"
                error={step1Form.formState.errors.email?.message}
                {...step1Form.register('email')}
              />

              <Input
                label="Phone (Optional)"
                type="tel"
                placeholder="+1 234 567 8900"
                error={step1Form.formState.errors.phone?.message}
                {...step1Form.register('phone')}
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
              >
                Continue
                <ChevronRight size={18} className="ml-2" />
              </Button>
            </form>
          )}

          {/* Step 2: Password */}
          {step === 2 && (
            <form onSubmit={step2Form.handleSubmit(onStep2Submit)} className="space-y-5">
              <div>
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  error={step2Form.formState.errors.password?.message}
                  suffixIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="focus:outline-none text-ink-tertiary hover:text-ink-secondary transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  }
                  {...step2Form.register('password')}
                />
                <PasswordStrengthIndicator password={password} />
              </div>

              <Input
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                error={step2Form.formState.errors.confirmPassword?.message}
                suffixIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="focus:outline-none text-ink-tertiary hover:text-ink-secondary transition-colors"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                }
                {...step2Form.register('confirmPassword')}
              />

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  loading={registerMutation.isPending}
                  disabled={registerMutation.isPending}
                >
                  Create Account
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center text-sm">
            <span className="text-ink-secondary">Already have an account? </span>
            <Link
              to="/login"
              className="text-brand-500 hover:text-brand-400 font-medium transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

RegisterPage.propTypes = {
  // No props required
};