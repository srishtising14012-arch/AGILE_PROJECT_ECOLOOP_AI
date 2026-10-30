import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, User, Building2, CheckCircle2 } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';
import type { AccountType, UserRole, SignUpData } from '@/lib/types';

export default function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    city: '',
    account_type: '' as AccountType | '',
    role: '' as UserRole | '',
    organization_name: '',
    organization_type: '',
    address: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const isOrg = form.account_type === 'organization';

  const update = (field: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.full_name.trim()) e.full_name = 'Full name is required';
    else if (form.full_name.trim().length < 3) e.full_name = 'Name must be at least 3 characters';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    else if (!/(?=.*\d)(?=.*[^A-Za-z0-9])/.test(form.password)) e.password = 'Use at least one number and special character';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (!form.account_type) e.account_type = 'Select an account type';
    if (!form.role) e.role = 'Select a role';
    if (isOrg && !form.organization_name.trim()) e.organization_name = 'Organization name is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const data: SignUpData = {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        city: form.city.trim(),
        account_type: form.account_type as AccountType,
        roles: ['provider', 'receiver'],
        role: form.role as UserRole,
        organization_name: isOrg ? form.organization_name.trim() : undefined,
        organization_type: isOrg ? form.organization_type.trim() : undefined,
        address: form.address.trim(),
      };
      await signUp(data);
      navigate('/profile');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setServerError(
        msg.includes('already') || msg.toLowerCase().includes('registered')
          ? 'An account with this email already exists. Try logging in instead.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join the circular resource exchange in minutes.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {serverError && <Alert type="error" message={serverError} />}

        <Input
          label="Full name"
          name="full_name"
          placeholder="Jane Doe"
          icon={<User size={18} />}
          value={form.full_name}
          onChange={(e) => update('full_name', e.target.value)}
          error={errors.full_name}
          required
          autoComplete="name"
        />

        <Input
          label="Email"
          name="email"
          type="email"
          placeholder="you@example.com"
          icon={<Mail size={18} />}
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          error={errors.email}
          required
          autoComplete="email"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Min. 8 characters"
            icon={<Lock size={18} />}
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            error={errors.password}
            required
            autoComplete="new-password"
          />
          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            placeholder="Repeat password"
            icon={<Lock size={18} />}
            value={form.confirmPassword}
            onChange={(e) => update('confirmPassword', e.target.value)}
            error={errors.confirmPassword}
            required
            autoComplete="new-password"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Phone"
            name="phone"
            type="tel"
            placeholder="+1 555 000 0000"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            autoComplete="tel"
          />
          <Input
            label="City"
            name="city"
            placeholder="Your city"
            value={form.city}
            onChange={(e) => update('city', e.target.value)}
            autoComplete="address-level2"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Account type"
            name="account_type"
            placeholder="Choose type"
            value={form.account_type}
            onChange={(e) => update('account_type', e.target.value)}
            error={errors.account_type}
            required
            options={[
              { value: 'individual', label: 'Individual' },
              { value: 'organization', label: 'Organization' },
            ]}
          />
          <Select
            label="Starting dashboard"
            name="role"
            placeholder="Choose starting dashboard"
            value={form.role}
            onChange={(e) => update('role', e.target.value)}
            error={errors.role}
            required
            options={[
              { value: 'provider', label: 'Lister — I have surplus to share' },
              { value: 'receiver', label: 'Seeker — I need resources' },
            ]}
          />
        </div>
        <p className="text-xs text-stone-500 -mt-2">
          Your account can use both lister and seeker dashboards. This only chooses which one opens first.
        </p>

        {isOrg && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-sage-50 border border-sage-200 animate-fade-in">
            <div className="sm:col-span-2 flex items-center gap-2 text-sage-800 text-sm font-semibold">
              <Building2 size={16} /> Organization details
            </div>
            <Input
              label="Organization name"
              name="organization_name"
              placeholder="Acme Co."
              value={form.organization_name}
              onChange={(e) => update('organization_name', e.target.value)}
              error={errors.organization_name}
              required={isOrg}
            />
            <Select
              label="Organization type"
              name="organization_type"
              placeholder="Choose type"
              value={form.organization_type}
              onChange={(e) => update('organization_type', e.target.value)}
              options={[
                { value: 'manufacturer', label: 'Manufacturer' },
                { value: 'retailer', label: 'Retailer' },
                { value: 'nonprofit', label: 'Non-profit / NGO' },
                { value: 'agriculture', label: 'Agriculture / Farm' },
                { value: 'construction', label: 'Construction' },
                { value: 'education', label: 'Education / Research' },
                { value: 'government', label: 'Government / Municipal' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </div>
        )}

        <Input
          label="Address"
          name="address"
          placeholder="Street, number, postal code"
          value={form.address}
          onChange={(e) => update('address', e.target.value)}
          autoComplete="street-address"
        />

        <div className="pt-2">
          <Button type="submit" size="lg" loading={loading} className="w-full">
            Create EcoLoop-AI account <ArrowRight size={18} />
          </Button>
        </div>

        <p className="text-center text-sm text-stone-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:text-forest-800">
            Log in
          </Link>
        </p>

        <div className="flex items-center justify-center gap-2 pt-2 text-xs text-stone-400">
          <CheckCircle2 size={14} className="text-forest-500" />
          By signing up you agree to our Terms & Privacy Policy.
        </div>
      </form>
    </AuthLayout>
  );
}
