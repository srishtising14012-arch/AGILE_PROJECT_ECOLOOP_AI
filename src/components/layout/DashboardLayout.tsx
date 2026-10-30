import { useState, type ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, X, Building2, Recycle, type LucideIcon } from 'lucide-react';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { hasRole, type ParticipantRole } from '@/lib/roles';

interface DashboardLayoutProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  accent: string;
  children: ReactNode;
  quickActions: { label: string; icon: LucideIcon; soon?: boolean; onClick?: () => void }[];
}

export default function DashboardLayout({
  title,
  subtitle,
  icon: Icon,
  accent,
  children,
  quickActions,
}: DashboardLayoutProps) {
  const navigate = useNavigate();
  const { profile, enableRole } = useAuth();
  const [roleError, setRoleError] = useState('');
  const [roleBusy, setRoleBusy] = useState<ParticipantRole | null>(null);
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [actionInput, setActionInput] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const selectAction = (label: string) => {
    setSelectedAction(label);
    setActionInput('');
    setSubmitted(false);
  };

  const switchRole = async (role: ParticipantRole) => {
    setRoleError('');
    if (!hasRole(profile, role)) {
      setRoleBusy(role);
      try {
        await enableRole(role);
      } catch (error) {
        setRoleError(error instanceof Error ? error.message : 'Could not enable this dashboard.');
        setRoleBusy(null);
        return;
      }
      setRoleBusy(null);
    }
    localStorage.setItem('ecoloop-active-role', role);
    navigate(role === 'provider' ? '/provider/dashboard' : '/receiver/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900 mesh-pattern">
      <Navbar />
      <main className="flex-1">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-10">
          {/* Header */}
          <div className="glass-panel rounded-[28px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl ${accent} flex items-center justify-center shadow-lg`}>
                <Icon className="text-white" size={26} />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-2xl text-stone-900">{title}</h1>
                <p className="text-sm text-stone-500">{subtitle}</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/profile')}
              className="text-sm font-semibold text-forest-700 hover:text-forest-800 self-start sm:self-auto"
            >
              View profile →
            </button>
          </div>
          {profile?.role !== 'admin' && (
            <section className="mb-6 rounded-2xl border border-indigo-100 bg-white/70 p-4" aria-label="Dashboard mode">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-stone-800">Dashboard mode</p>
                  <p className="text-xs text-stone-500">Switch between lister and seeker work without signing out.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['provider', 'receiver'] as const).map((role) => {
                    const enabled = hasRole(profile, role);
                    const roleLabel = role === 'provider' ? 'Lister' : 'Seeker';
                    const active = title.toLowerCase().includes(roleLabel.toLowerCase()) || title.toLowerCase().startsWith(role);
                    const ModeIcon = role === 'provider' ? Building2 : Recycle;
                    return (
                      <Button
                        key={role}
                        type="button"
                        variant={active ? 'primary' : 'outline'}
                        size="sm"
                        loading={roleBusy === role}
                        onClick={() => void switchRole(role)}
                        aria-pressed={active}
                      >
                        <ModeIcon size={16} />
                        {enabled ? roleLabel : `Enable ${roleLabel}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
              {roleError && <p className="mt-2 text-sm text-red-700" role="alert">{roleError}</p>}
            </section>
          )}

          {/* Quick actions */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {quickActions.map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={() => action.onClick ? action.onClick() : selectAction(action.label)}
                className={`group text-left glass-panel rounded-2xl p-5 transition-all hover:shadow-lg hover:shadow-emerald-900/10 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-forest-500 focus:ring-offset-2 ${selectedAction === action.label ? 'border-forest-400 shadow-md shadow-forest-900/10' : ''}`}
                aria-pressed={selectedAction === action.label}
              >
                <div className="w-10 h-10 rounded-xl bg-white/60 group-hover:bg-forest-50 flex items-center justify-center mb-3 transition-colors">
                  <action.icon className="text-stone-500 group-hover:text-forest-600 transition-colors" size={20} />
                </div>
                <p className="text-sm font-semibold text-stone-800">{action.label}</p>
                {action.soon && (
                  <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                    Coming soon
                  </span>
                )}
              </button>
            ))}
          </div>

          {selectedAction && (
            <div className="mb-8 rounded-2xl border border-forest-200 bg-forest-50 p-5 sm:p-6 animate-fade-in" role="region" aria-label={`${selectedAction} workspace`}>
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-sm font-bold text-forest-800">{selectedAction}</p>
                  <p className="text-sm text-forest-700/80 mt-1">Try the preview below. Your input will be ready when this module goes live.</p>
                </div>
                <button type="button" onClick={() => setSelectedAction(null)} className="shrink-0 rounded-lg p-1 text-forest-700 hover:bg-forest-100 focus:outline-none focus:ring-2 focus:ring-forest-500" aria-label="Close action workspace">
                  <X size={18} />
                </button>
              </div>
              {submitted ? (
                <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm text-forest-800" role="status">
                  <CheckCircle2 size={18} className="text-forest-600" /> Preview saved. We will use this when the feature is available.
                </div>
              ) : (
                <form onSubmit={(event) => { event.preventDefault(); if (actionInput.trim()) setSubmitted(true); }} className="flex flex-col sm:flex-row gap-3 sm:items-end">
                  <Input
                    label="What would you like to explore?"
                    name="action_preview"
                    placeholder="e.g. textile, Vellore, 20 kg"
                    value={actionInput}
                    onChange={(event) => setActionInput(event.target.value)}
                    className="bg-white"
                  />
                  <Button type="submit" variant="secondary" disabled={!actionInput.trim()} className="shrink-0"><ArrowRight size={17} /> Continue</Button>
                </form>
              )}
            </div>
          )}

          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
