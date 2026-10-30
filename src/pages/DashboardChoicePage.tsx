import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Recycle } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { hasRole } from '@/lib/roles';

type ParticipantRole = 'provider' | 'receiver';

const roleOptions: {
  role: ParticipantRole;
  title: string;
  description: string;
  dashboard: string;
  icon: typeof Building2;
  iconClasses: string;
  cardClasses: string;
}[] = [
  {
    role: 'provider',
    title: 'Lister',
    description: 'Share surplus resources with people and organizations that need them.',
    dashboard: '/provider/dashboard',
    icon: Building2,
    iconClasses: 'bg-[#F0F7FD] text-[#2D72C4] border border-[#88BDF2]/40',
    cardClasses: 'border-[#88BDF2]/40 bg-[#F8FAFC] hover:border-[#88BDF2] hover:bg-white shadow-sm hover:shadow-[0_4px_20px_rgba(136,189,242,0.25)] transition-all',
  },
  {
    role: 'receiver',
    title: 'Seeker',
    description: 'Discover available resources and request what you need.',
    dashboard: '/receiver/dashboard',
    icon: Recycle,
    iconClasses: 'bg-[#F0F7FD] text-[#2D72C4] border border-[#88BDF2]/40',
    cardClasses: 'border-[#88BDF2]/40 bg-[#F8FAFC] hover:border-[#88BDF2] hover:bg-white shadow-sm hover:shadow-[0_4px_20px_rgba(136,189,242,0.25)] transition-all',
  },
];

export default function DashboardChoicePage() {
  const { profile, enableRole } = useAuth();
  const navigate = useNavigate();
  const [enablingRole, setEnablingRole] = useState<ParticipantRole | null>(null);
  const [enableError, setEnableError] = useState('');

  const chooseRole = async (role: ParticipantRole, dashboard: string) => {
    setEnableError('');
    setEnablingRole(role);
    try {
      if (!hasRole(profile, role)) {
        await enableRole(role);
      }
      navigate(dashboard);
    } catch (error) {
      setEnableError(error instanceof Error ? error.message : 'Could not open this workspace.');
    } finally {
      setEnablingRole(null);
    }
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col overflow-hidden bg-white text-stone-900">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#88BDF2]/15 blur-3xl" />
        <div className="absolute -right-40 top-1/4 h-[32rem] w-[32rem] rounded-full bg-[#88BDF2]/10 blur-3xl" />
        <div className="absolute bottom-[-12rem] left-1/3 h-[28rem] w-[28rem] rounded-full bg-[#88BDF2]/10 blur-3xl" />
      </div>
      <Navbar />
      <main className="flex flex-1 items-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-4xl mx-auto rounded-[2rem] border border-[#88BDF2]/40 bg-white p-6 shadow-[0_10px_35px_rgba(136,189,242,0.2)] backdrop-blur-xl sm:p-10">
          <div className="mb-10 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#2D72C4]">
              Welcome{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-stone-900 sm:text-4xl">
              Choose how you want to use EcoLoop
            </h1>
            <p className="mt-3 text-stone-600">Select a workspace to continue.</p>
            {enableError && (
              <p className="mt-3 text-sm text-red-600 font-medium">{enableError}</p>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {roleOptions.map(({ role, title, description, dashboard, icon: Icon, iconClasses, cardClasses }) => (
              <Card key={role} className={`flex flex-col border p-6 sm:p-8 ${cardClasses}`}>
                <div className="flex items-center gap-4">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${iconClasses}`}>
                    <Icon size={28} />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-stone-900">{title}</h2>
                </div>
                <p className="mt-5 min-h-12 text-stone-600 leading-relaxed">{description}</p>
                <Button
                  className="mt-6 w-full"
                  size="lg"
                  loading={enablingRole === role}
                  disabled={enablingRole !== null}
                  onClick={() => void chooseRole(role, dashboard)}
                >
                  Continue as {title}
                  <ArrowRight size={18} />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
