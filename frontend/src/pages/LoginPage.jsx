import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMutation } from '@tanstack/react-query';
import PropTypes from 'prop-types';

import { login } from '@/api/auth.api';
import useAuthStore from '@/store/auth.store'; 
import { Button, Input } from '@/components/ui';
import { loginSchema } from '@/utils/validators';
import { USER_ROLES } from '@/utils/constants';

/**
 * Login page component - handles user authentication
 * @returns {JSX.Element} Login page
 */
export default function LoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const loginStore = useAuthStore((state) => state.login);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      loginStore(data.user, data.accessToken, data.refreshToken);
      toast.success(`Welcome ${data.user.firstName}!`);
      
      // Redirect based on user role
      if (data.user.role === USER_ROLES.ADMIN) {
        console.log('Admin login, redirecting to /admin');
        navigate('/admin');
      } else {
        console.log('User login, redirecting to /');
        navigate('/');
      }
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Login failed');
    },
  });

  const onSubmit = (data) => {
    mutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-mono font-bold text-brand-500 tracking-tight">
            NeoBank
          </h1>
          <p className="text-ink-secondary mt-2">Secure Digital Banking</p>
        </div>

        {/* Login Card */}
        <div className="bg-surface-card rounded-xl p-8 border border-surface-border">
          <h2 className="text-2xl font-semibold text-ink-primary mb-6">
            Sign In
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Email"
              type="email"
              placeholder="john@example.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                error={errors.password?.message}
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
                {...register('password')}
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <Link
                to="/forgot-password"
                className="text-brand-500 hover:text-brand-400 transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              loading={mutation.isPending}
              disabled={mutation.isPending}
            >
              Sign In
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-ink-secondary">Don't have an account? </span>
            <Link
              to="/register"
              className="text-brand-500 hover:text-brand-400 font-medium transition-colors"
            >
              Register
            </Link>
          </div>
        </div>

        {/* Demo Credentials */}
        <div className="mt-6 text-center space-y-1">
          <p className="text-xs text-ink-tertiary">
            Demo: demo@neobank.com / password123
          </p>
          <p className="text-xs text-ink-tertiary">
            Admin: admin@neobank.com / admin123
          </p>
        </div>
      </div>
    </div>
  );
}

LoginPage.propTypes = {
  // No props required
};