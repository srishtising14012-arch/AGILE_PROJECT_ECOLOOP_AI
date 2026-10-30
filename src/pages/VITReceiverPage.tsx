import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Package, Search, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import {
  activateVITCampusMembership,
  createVITCampusInterestRequest,
  getMyVITCampusInterestRequests,
  getVITCampusItems,
  type VITCampusInterestRequest,
  type VITCampusItem,
} from '@/lib/vitCampusService';
import VITReceiverDashboard from '@/components/vit/VITReceiverDashboard';

export default function VITReceiverPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<VITCampusItem[]>([]);
  const [interestRequests, setInterestRequests] = useState<VITCampusInterestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [memberReady, setMemberReady] = useState(false);
  const [error, setError] = useState('');

  const refreshItems = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [all, requests] = await Promise.all([
        getVITCampusItems(),
        getMyVITCampusInterestRequests(user.id),
      ]);
      setItems(all);
      setInterestRequests(requests);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load campus listings.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const handleExpressInterest = async (item: VITCampusItem) => {
    if (!user) throw new Error('Sign in with your VIT student account to express interest.');
    const request = await createVITCampusInterestRequest(item, user.id);
    setInterestRequests((current) => [
      request,
      ...current.filter((savedRequest) => savedRequest.listingId !== request.listingId),
    ]);
  };

  useEffect(() => {
    let active = true;
    const prepareCampus = async () => {
      try {
        await activateVITCampusMembership();
        if (active) {
          setMemberReady(true);
          await refreshItems();
        }
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Unable to verify campus access.');
          setLoading(false);
        }
      }
    };
    void prepareCampus();
    return () => {
      active = false;
    };
  }, [refreshItems]);

  return (
    <div className="min-h-screen bg-white mesh-pattern text-stone-900">
      <Navbar />

      <main className="w-full px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Top Header: Back link at top-left, Hanging switcher badges at top-right */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/vit/dashboard"
            className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-stone-900 transition group py-1"
          >
            <ArrowLeft size={16} className="text-[#2D72C4] transition-transform group-hover:-translate-x-1" />
            <span>Back to Campus Choice</span>
          </Link>

          {/* Hanging Mode Badges */}
          <div className="flex items-center gap-2">
            <Link
              to="/vit/provider"
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 shadow-md hover:bg-[#F0F7FD] hover:border-[#88BDF2] hover:text-stone-900 transition"
              title="Switch to Lister workspace"
            >
              <Package size={14} className="text-[#2D72C4]" />
              <span>Switch to Lister</span>
            </Link>
            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#88BDF2] border border-[#88BDF2] px-3.5 py-1.5 text-xs font-extrabold text-[#0F172A] shadow-md">
              <Search size={14} />
              <span>Campus Seeker</span>
            </div>
          </div>
        </div>

        {/* Global Alerts */}
        {error && <Alert type="error" message={error} />}

        {/* Loading state */}
        {!memberReady && loading && (
          <div className="glass-panel flex min-h-[320px] flex-col items-center justify-center rounded-3xl border border-[#88BDF2]/30 bg-white p-8 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#88BDF2] mb-3" />
            <p className="text-sm font-semibold text-stone-900">Verifying VIT campus access…</p>
            <p className="text-xs text-stone-500 mt-1">Connecting student credentials</p>
          </div>
        )}

        {/* Not activated state */}
        {!memberReady && !loading && (
          <div className="glass-panel flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-[#88BDF2]/40 bg-white p-8 text-center">
            <ShieldCheck size={44} className="text-[#2D72C4] mb-3" />
            <h2 className="font-display text-2xl font-bold text-stone-900">Campus access not activated</h2>
            <p className="mt-2 max-w-lg text-sm text-stone-600">
              {error || 'Sign in with a verified @vitstudent.ac.in account to enter the campus community.'}
            </p>
            <div className="mt-5 flex gap-3">
              <Link to="/vit/access">
                <Button size="sm">Go to student sign in</Button>
              </Link>
              <Link to="/vit/dashboard">
                <Button variant="outline" size="sm">Return to Campus Choice</Button>
              </Link>
            </div>
          </div>
        )}

        {/* Receiver Workspace View */}
        {memberReady && (
          <VITReceiverDashboard
            items={items}
            userId={user?.id || ''}
            requesterEmail={user?.email ?? ''}
            interestRequests={interestRequests}
            loading={loading}
            onRefresh={refreshItems}
            onExpressInterest={handleExpressInterest}
            onSwitchToProvider={() => navigate('/vit/provider')}
          />
        )}
      </main>
    </div>
  );
}
