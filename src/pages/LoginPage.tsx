import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';
import { isVITStudentEmail } from '@/lib/vitCampus';
import { activateVITCampusMembership } from '@/lib/vitCampusService';

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.93c4.47-4.13 7.13-10.21 7.13-17.58Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.98 23.98 0 0 0 0 21.56l7.98-6.19Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.87l-7.65-5.93c-2.13 1.43-4.86 2.28-8.25 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  );
}

export default function LoginPage() {
  const { signIn, signInWithGoogle, signInWithGoogleRedirect } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'email' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    const savedEmail = localStorage.getItem('ecoloop-login-email');
    if (savedEmail) {
      setEmail(savedEmail);
    }
  }, []);

  const handleEmailSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (rememberMe) {
      localStorage.setItem('ecoloop-login-email', cleanEmail);
    } else {
      localStorage.removeItem('ecoloop-login-email');
    }
    setStep('password');
  };

  const handlePasswordSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      const accountRole = await signIn(cleanEmail, password);
      if (isVITStudentEmail(cleanEmail)) {
        await activateVITCampusMembership().catch(() => {});
        navigate('/vit/dashboard', { replace: true });
      } else {
        navigate(accountRole === 'admin' ? '/admin/dashboard' : '/dashboard-choice', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed.';
      if (msg.toLowerCase().includes('verify your email')) {
        navigate('/verify-email', { replace: true });
        return;
      }
      setError(
        msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('credentials')
          ? 'Invalid email or password. Please try again, or reset your password.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard-choice');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome to EcoLoop AI"
      subtitle={step === 'email' ? 'Enter your email to continue' : 'Enter your password to sign in'}
      variant="login"
      showBack={false}
      contentClassName="border-[#88BDF2]/50 shadow-[0_8px_30px_rgba(136,189,242,0.25)] bg-white"
    >
      <div className="space-y-5 animate-fade-in-up">
        {error && <Alert type="error" message={error} />}

        {step === 'email' ? (
          /* STEP 1: EMAIL FIRST */
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <Input
              label="Email Address"
              name="email"
              type="email"
              placeholder="you@example.com"
              icon={<Mail size={18} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              autoComplete="email"
              className="!border-[#88BDF2]/50 !bg-white !text-[#0F172A] !placeholder-stone-400 focus:!border-[#88BDF2] focus:!ring-[#88BDF2]/30"
            />

            <Button
              type="submit"
              size="lg"
              className="w-full !border-[#88BDF2] !bg-[#88BDF2] !text-[#0F172A] font-extrabold shadow-[0_4px_16px_rgba(136,189,242,0.4)] hover:!bg-[#6BAAEB] hover:shadow-[0_6px_22px_rgba(136,189,242,0.6)] flex items-center justify-center gap-2 py-3.5"
            >
              <span>Next</span>
              <ArrowRight size={18} />
            </Button>

            <div className="relative my-4 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#88BDF2]/30" />
              </div>
              <span className="relative bg-white px-3 text-xs font-semibold uppercase tracking-wider text-stone-500">
                Or continue with
              </span>
            </div>

            <Button
              type="button"
              size="md"
              variant="outline"
              loading={googleLoading}
              onClick={handleGoogleSignIn}
              className="w-full !border-[#88BDF2]/50 !bg-white !text-stone-800 hover:!bg-[#88BDF2]/15 flex items-center justify-center gap-2.5 py-3 shadow-sm"
            >
              <GoogleMark />
              <span className="text-sm font-semibold">Continue with Google</span>
            </Button>

            <p className="text-center text-sm text-stone-600 pt-2">
              Don't have an account?{' '}
              <Link to="/register" className="font-bold text-[#2D72C4] hover:text-[#1E4E8C]">
                Sign Up
              </Link>
            </p>
          </form>
        ) : (
          /* STEP 2: PASSWORD NEXT */
          <form onSubmit={handlePasswordSubmit} className="space-y-4 animate-fade-in-up">
            {/* Selected Email Pill with Change Action */}
            <div className="flex items-center justify-between rounded-xl border border-[#88BDF2]/40 bg-[#88BDF2]/10 px-4 py-2.5">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="rounded-full bg-[#88BDF2]/30 p-1 text-[#1E4E8C]">
                  <Mail size={14} />
                </div>
                <span className="truncate text-sm font-semibold text-[#0F172A]">{email}</span>
              </div>
              <button
                type="button"
                onClick={() => { setStep('email'); setError(''); }}
                className="text-xs font-bold text-[#2D72C4] hover:underline hover:text-[#1E4E8C] transition-colors ml-2 shrink-0"
              >
                Change
              </button>
            </div>

            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                icon={<Lock size={18} />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
                autoComplete="current-password"
                className="!border-[#88BDF2]/50 !bg-white !text-[#0F172A] !placeholder-stone-400 focus:!border-[#88BDF2] focus:!ring-[#88BDF2]/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3.5 top-[38px] text-stone-400 transition-colors hover:text-[#2D72C4]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-stone-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#88BDF2]/50 bg-white accent-[#88BDF2]"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="font-semibold text-[#2D72C4] transition-colors hover:text-[#1E4E8C]">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="w-full !border-[#88BDF2] !bg-[#88BDF2] !text-[#0F172A] font-extrabold shadow-[0_4px_16px_rgba(136,189,242,0.4)] hover:!bg-[#6BAAEB] hover:shadow-[0_6px_22px_rgba(136,189,242,0.6)] flex items-center justify-center gap-2 py-3.5"
            >
              <span>Sign In</span>
              <ArrowRight size={18} />
            </Button>

            <button
              type="button"
              onClick={() => { setStep('email'); setError(''); }}
              className="w-full text-center text-xs font-semibold text-stone-500 hover:text-stone-900 transition-colors pt-1"
            >
              ← Back to enter different email
            </button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
