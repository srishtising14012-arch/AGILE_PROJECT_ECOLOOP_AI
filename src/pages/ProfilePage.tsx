import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Building2,
  Briefcase,
  Save,
  LogOut,
  LayoutDashboard,
  Calendar,
  Shield,
  Scale,
  ArrowLeftRight,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import { useAuth, updateProfileDoc } from '@/context/AuthContext';
import ReceiverMatchingSettings from '@/components/ReceiverMatchingSettings';
import { hasRole } from '@/lib/roles';

export default function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    city: profile?.city ?? '',
    address: profile?.address ?? '',
    organization_name: profile?.organization_name ?? '',
    organization_type: profile?.organization_type ?? '',
  });

  const update = (field: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSave = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    setSuccess('');
    if (!form.full_name.trim()) {
      setError('Full name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateProfileDoc(user!.id, {
        full_name: form.full_name.trim(),
        phone: form.phone.trim() || null,
        city: form.city.trim() || null,
        address: form.address.trim() || null,
        organization_name: form.organization_name.trim() || null,
        organization_type: form.organization_type.trim() || null,
      });
      await refreshProfile();
      setEditing(false);
      setSuccess('Profile updated successfully.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-stone-900 mesh-pattern">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-stone-500">Loading profile…</p>
        </div>
      </div>
    );
  }

  const dashboardPath =
    profile.role === 'admin'
      ? '/admin/dashboard'
      : hasRole(profile, 'provider')
        ? '/provider/dashboard'
        : '/receiver/dashboard';

  const roleBadge = profile.role === 'admin'
    ? { label: 'Admin', classes: 'bg-amber-100 text-amber-700' }
    : hasRole(profile, 'provider') && hasRole(profile, 'receiver')
      ? { label: 'Lister & Seeker', classes: 'bg-indigo-100 text-indigo-700' }
      : hasRole(profile, 'provider')
        ? { label: 'Lister', classes: 'bg-forest-100 text-forest-700' }
        : { label: 'Seeker', classes: 'bg-sage-100 text-sage-700' };

  const initials = profile.full_name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900 mesh-pattern">
      <Navbar />
      <main className="flex-1">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-10">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-forest-900/20">
                {initials}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display font-extrabold text-2xl text-stone-900">{profile.full_name}</h1>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${roleBadge.classes}`}>
                    {roleBadge.label}
                  </span>
                </div>
                <p className="text-sm text-stone-500 flex items-center gap-1.5 mt-0.5">
                  <Mail size={14} /> {profile.email}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate(dashboardPath)}>
                <LayoutDashboard size={16} /> Dashboard
              </Button>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut size={16} /> Sign out
              </Button>
            </div>
          </div>

          {error && <Alert type="error" message={error} className="mb-6" />}
          {success && <Alert type="success" message={success} className="mb-6" />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <Card className="p-5"><p className="text-sm text-stone-500 flex items-center gap-2"><Scale size={16} className="text-forest-600" /> Resources recovered</p><p className="font-display font-extrabold text-2xl text-stone-900 mt-2">{profile.resources_recovered} kg</p></Card>
            <Card className="p-5"><p className="text-sm text-stone-500 flex items-center gap-2"><ArrowLeftRight size={16} className="text-forest-600" /> Successful exchanges</p><p className="font-display font-extrabold text-2xl text-stone-900 mt-2">{profile.successful_exchanges}</p></Card>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            {/* Personal info */}
            <Card className="p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display font-bold text-lg text-stone-900 flex items-center gap-2">
                  <UserIcon size={20} className="text-forest-600" /> Personal information
                </h2>
                {!editing && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
                    Edit
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Input
                  label="Full name"
                  name="full_name"
                  value={editing ? form.full_name : profile.full_name}
                  onChange={(e) => update('full_name', e.target.value)}
                  disabled={!editing}
                  icon={<UserIcon size={18} />}
                />
                <Input
                  label="Email"
                  name="email"
                  value={profile.email}
                  disabled
                  icon={<Mail size={18} />}
                />
                <Input
                  label="Phone"
                  name="phone"
                  value={editing ? form.phone : (profile.phone ?? '')}
                  onChange={(e) => update('phone', e.target.value)}
                  disabled={!editing}
                  icon={<Phone size={18} />}
                />
                <Input
                  label="City"
                  name="city"
                  value={editing ? form.city : (profile.city ?? '')}
                  onChange={(e) => update('city', e.target.value)}
                  disabled={!editing}
                  icon={<MapPin size={18} />}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Address"
                    name="address"
                    value={editing ? form.address : (profile.address ?? '')}
                    onChange={(e) => update('address', e.target.value)}
                    disabled={!editing}
                    icon={<MapPin size={18} />}
                  />
                </div>
              </div>
            </Card>

            {/* Account & role */}
            <Card className="p-6 sm:p-8">
              <h2 className="font-display font-bold text-lg text-stone-900 flex items-center gap-2 mb-6">
                <Shield size={20} className="text-forest-600" /> Account & role
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">Account type</label>
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-700">
                    <Building2 size={18} className="text-stone-400" />
                    {profile.account_type === 'organization' ? 'Organization' : 'Individual'}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">Role</label>
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-700">
                    <Briefcase size={18} className="text-stone-400" />
                    <span>{roleBadge.label}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Organization info */}
            {profile.account_type === 'organization' && (
              <Card className="p-6 sm:p-8">
                <h2 className="font-display font-bold text-lg text-stone-900 flex items-center gap-2 mb-6">
                  <Building2 size={20} className="text-forest-600" /> Organization details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <Input
                    label="Organization name"
                    name="organization_name"
                    value={editing ? form.organization_name : (profile.organization_name ?? '')}
                    onChange={(e) => update('organization_name', e.target.value)}
                    disabled={!editing}
                    icon={<Building2 size={18} />}
                  />
                  {editing ? (
                    <Select
                      label="Organization type"
                      name="organization_type"
                      value={form.organization_type}
                      onChange={(e) => update('organization_type', e.target.value)}
                      placeholder="Select type"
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
                  ) : (
                    <Input
                      label="Organization type"
                      name="organization_type"
                      value={profile.organization_type ?? '—'}
                      disabled
                    />
                  )}
                </div>
              </Card>
            )}

            {/* Meta */}
            <Card className="p-6">
              <div className="flex items-center gap-2 text-sm text-stone-500">
                <Calendar size={16} />
                Member since {new Date(profile.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </Card>

            {editing && (
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setEditing(false);
                    setError('');
                    setForm({
                      full_name: profile.full_name,
                      phone: profile.phone ?? '',
                      city: profile.city ?? '',
                      address: profile.address ?? '',
                      organization_name: profile.organization_name ?? '',
                      organization_type: profile.organization_type ?? '',
                    });
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="md" loading={saving}>
                  <Save size={16} /> Save changes
                </Button>
              </div>
            )}
          </form>
          {hasRole(profile, 'receiver') && <ReceiverMatchingSettings />}
        </div>
      </main>
      <Footer />
    </div>
  );
}
