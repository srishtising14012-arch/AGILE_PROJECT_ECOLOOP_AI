import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send reset email.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your inbox" subtitle="We've sent you a password reset link.">
        <div className="space-y-6">
          <div className="flex flex-col items-center text-center py-6">
            <div className="w-16 h-16 rounded-2xl bg-forest-100 flex items-center justify-center mb-5">
              <CheckCircle2 className="text-forest-600" size={32} />
            </div>
            <p className="text-stone-600 leading-relaxed max-w-sm">
              If an account exists for <span className="font-semibold text-stone-800">{email}</span>,
              you'll receive an email with a link to reset your password. The link expires in one hour.
            </p>
          </div>
          <Link to="/login">
            <Button variant="outline" size="lg" className="w-full">
              <ArrowLeft size={18} /> Back to login
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a reset link.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert type="error" message={error} />}

        <Input
          label="Email"
          name="email"
          type="email"
          placeholder="you@example.com"
          icon={<Mail size={18} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Send reset link <ArrowRight size={18} />
        </Button>

        <p className="text-center text-sm text-stone-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:text-forest-800">
            Back to login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
