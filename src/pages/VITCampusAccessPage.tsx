import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Lock, Mail, User, Eye, EyeOff, UserCheck, LogOut, ArrowRight } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { activateVITCampusMembership } from '@/lib/vitCampusService';
import { isVITStudentEmail, VIT_STUDENT_EMAIL_DOMAIN } from '@/lib/vitCampus';
import type { SignUpData } from '@/lib/types';

function formatCampusAuthError(reason: unknown): string {
  if (!(reason instanceof Error)) return 'Could not complete authentication.';
  const msg = reason.message || '';
  if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
    return 'Campus access requires an official @vitstudent.ac.in account.';
  }
  if (msg.toLowerCase().includes('user-not-found') || msg.toLowerCase().includes('wrong-password') || msg.toLowerCase().includes('invalid-credential')) {
    return 'Invalid email or password. If you have not registered your student account yet, click "Sign Up" above.';
  }
  if (msg.toLowerCase().includes('email-already-in-use')) {
    return 'An account with this student email already exists. Please log in instead.';
  }
  return msg;
}

export default function VITCampusAccessPage() {
  const { user, signIn, signUp, signOut } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Signup form state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // If already authenticated as a genuine VIT student, auto-activate and enter dashboard
  useEffect(() => {
    if (user && isVITStudentEmail(user.email)) {
      setLoading(true);
      activateVITCampusMembership()
        .then(() => {
          navigate('/vit/dashboard', { replace: true });
        })
        .catch((err) => {
          setError(formatCampusAuthError(err));
          setLoading(false);
        });
    }
  }, [user, navigate]);

  // LOGIN HANDLER
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your VIT student email.');
      return;
    }

    if (!cleanEmail.endsWith(`@${VIT_STUDENT_EMAIL_DOMAIN}`)) {
      setError(`Access denied: Email must end with @${VIT_STUDENT_EMAIL_DOMAIN}`);
      return;
    }

    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      if (user && !isVITStudentEmail(user.email)) {
        await signOut();
      }
      await signIn(cleanEmail, loginPassword);
      await activateVITCampusMembership();
      navigate('/vit/dashboard', { replace: true });
    } catch (err) {
      setError(formatCampusAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  // SIGNUP HANDLER
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }

    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your VIT student email.');
      return;
    }

    if (!cleanEmail.endsWith(`@${VIT_STUDENT_EMAIL_DOMAIN}`)) {
      setError(`Access denied: Email must end with @${VIT_STUDENT_EMAIL_DOMAIN}`);
      return;
    }

    if (!signupPassword) {
      setError('Please create a password.');
      return;
    }

    if (signupPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (signupPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (user && !isVITStudentEmail(user.email)) {
        await signOut();
      }
      const data: SignUpData = {
        full_name: cleanName,
        email: cleanEmail,
        password: signupPassword,
        phone: '',
        city: 'Vellore',
        account_type: 'individual',
        roles: ['provider', 'receiver'],
        role: 'receiver',
      };
      await signUp(data);
      await activateVITCampusMembership();
      navigate('/vit/dashboard', { replace: true });
    } catch (err) {
      setError(formatCampusAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="VIT Vellore Campus"
      subtitle={`Official circular exchange portal for students and faculty (@${VIT_STUDENT_EMAIL_DOMAIN}).`}
      brandText="EVIT"
    >
      <div className="mb-5">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#2D72C4] hover:text-[#1E4E8C] transition-colors">
          <ArrowLeft size={16} /> Back to EcoLoop
        </Link>
      </div>

      {error && <Alert type="error" message={error} className="mb-4" />}

      {/* CASE 1: Authenticated with genuine VIT Student Email */}
      {user && isVITStudentEmail(user.email) ? (
        <div className="space-y-4 animate-fade-in-up">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/80 p-5 text-center shadow-sm">
            <UserCheck className="mx-auto mb-2 text-emerald-600" size={32} />
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Authenticated VIT Student</p>
            <p className="text-base font-bold text-stone-900 mt-1">{user.email}</p>
          </div>

          <Button
            type="button"
            size="lg"
            loading={loading}
            onClick={async () => {
              setLoading(true);
              try {
                await activateVITCampusMembership();
                navigate('/vit/dashboard', { replace: true });
              } catch (reason) {
                setError(formatCampusAuthError(reason));
              } finally {
                setLoading(false);
              }
            }}
            className="w-full py-3.5 text-base"
          >
            Entering VIT Campus Dashboard...
          </Button>

          <div className="pt-2 text-center">
            <button
              type="button"
              className="text-xs text-stone-500 hover:text-red-500 transition-colors inline-flex items-center gap-1.5"
              onClick={async () => { await signOut(); setError(''); }}
            >
              <LogOut size={13} /> Sign out / Switch student account
            </button>
          </div>
        </div>
      ) : (
        /* EMAIL & PASSWORD LOGIN / SIGNUP TABS */
        <div className="space-y-5 animate-fade-in-up">
          {/* Styled Tabs */}
          <div className="flex rounded-xl border border-[#88BDF2]/40 bg-[#F0F7FD] p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-extrabold uppercase tracking-wider transition-all ${
                mode === 'login'
                  ? 'bg-[#88BDF2] text-[#0F172A] shadow-[0_2px_10px_rgba(136,189,242,0.4)]'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-extrabold uppercase tracking-wider transition-all ${
                mode === 'signup'
                  ? 'bg-[#88BDF2] text-[#0F172A] shadow-[0_2px_10px_rgba(136,189,242,0.4)]'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Student Sign Up
            </button>
          </div>

          {mode === 'login' ? (
            /* TAB 1: STUDENT LOGIN */
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="VIT Student Email"
                name="student-login-email"
                type="email"
                placeholder={`srishti.singh2024@${VIT_STUDENT_EMAIL_DOMAIN}`}
                icon={<Mail size={18} />}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                autoComplete="email"
              />
              <p className="text-[11px] text-stone-500 -mt-2">
                Must be your official email ending in <strong className="text-[#2D72C4]">@{VIT_STUDENT_EMAIL_DOMAIN}</strong>
              </p>

              <div className="relative">
                <Input
                  label="Password"
                  name="student-login-password"
                  type={showLoginPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  icon={<Lock size={18} />}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((s) => !s)}
                  className="absolute right-3.5 top-[38px] text-stone-400 transition-colors hover:text-stone-700"
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-stone-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[#88BDF2]/50 accent-[#88BDF2]"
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
                className="w-full flex items-center justify-center gap-2 py-3.5 mt-2"
              >
                <span>Login to VIT Campus</span>
                <ArrowRight size={18} />
              </Button>

              <p className="text-center text-xs text-stone-500 pt-2">
                Don't have a student account yet?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(''); }}
                  className="font-bold text-[#2D72C4] hover:underline"
                >
                  Sign Up Here
                </button>
              </p>
            </form>
          ) : (
            /* TAB 2: STUDENT SIGN UP */
            <form onSubmit={handleSignup} className="space-y-4">
              <Input
                label="Full Name"
                name="student-name"
                type="text"
                placeholder="e.g. Srishti Singh"
                icon={<User size={18} />}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />

              <div>
                <Input
                  label="Official VIT Student Email"
                  name="student-signup-email"
                  type="email"
                  placeholder={`srishti.singh2024@${VIT_STUDENT_EMAIL_DOMAIN}`}
                  icon={<Mail size={18} />}
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Constraint: Must end with <strong className="text-[#2D72C4]">@{VIT_STUDENT_EMAIL_DOMAIN}</strong>
                </p>
              </div>

              <div className="relative">
                <Input
                  label="Create Password"
                  name="student-signup-password"
                  type={showSignupPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  icon={<Lock size={18} />}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword((s) => !s)}
                  className="absolute right-3.5 top-[38px] text-stone-400 transition-colors hover:text-stone-700"
                  aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                >
                  {showSignupPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <Input
                label="Confirm Password"
                name="student-confirm-password"
                type="password"
                placeholder="Re-type your password"
                icon={<Lock size={18} />}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />

              <Button
                type="submit"
                size="lg"
                loading={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 mt-2"
              >
                <GraduationCap size={20} />
                <span>Create Student Account</span>
              </Button>

              <p className="text-center text-xs text-stone-500 pt-2">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  className="font-bold text-[#2D72C4] hover:underline"
                >
                  Sign In Here
                </button>
              </p>
            </form>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
