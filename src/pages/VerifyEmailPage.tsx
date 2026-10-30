import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Mail, RefreshCw, LogOut } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';

export default function VerifyEmailPage() {
  const { user, signOut, sendVerificationEmail, refreshAuthUser } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const checkVerification = async () => {
    setError('');
    setLoading(true);
    try {
      const verified = await refreshAuthUser();
      if (verified) navigate('/dashboard-choice', { replace: true });
      else setMessage('Your email is not verified yet. Open the link in your inbox and try again.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check verification status.');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError('');
    try {
      await sendVerificationEmail();
      setMessage('A fresh verification link is on its way.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification email.');
    }
  };

  if (!user) return <AuthLayout title="Verify your email" subtitle="Sign in to continue."><Link to="/login"><Button className="w-full">Go to login</Button></Link></AuthLayout>;

  return (
    <AuthLayout title="Verify your email" subtitle="One quick step before you enter EcoLoop AI.">
      <div className="space-y-5">
        {error && <Alert type="error" message={error} />}
        {message && <Alert type="success" message={message} />}
        <div className="rounded-2xl border border-forest-100 bg-forest-50 p-6 text-center">
          <CheckCircle2 className="mx-auto mb-4 text-forest-600" size={42} />
          <p className="text-stone-600 leading-relaxed">We sent a verification link to <strong className="text-stone-800">{user.email}</strong>.</p>
        </div>
        <Button type="button" size="lg" loading={loading} onClick={checkVerification} className="w-full"><RefreshCw size={18} /> I have verified</Button>
        <Button type="button" variant="outline" size="lg" onClick={resend} className="w-full"><Mail size={18} /> Resend email</Button>
        <Button type="button" variant="ghost" size="md" onClick={async () => { await signOut(); navigate('/login'); }} className="w-full"><LogOut size={16} /> Use a different account</Button>
      </div>
    </AuthLayout>
  );
}