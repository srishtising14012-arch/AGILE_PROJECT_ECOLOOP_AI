import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Package, Search, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import {
  activateVITCampusMembership,
  createVITCampusItem,
  getMyVITCampusItems,
  getProviderVITCampusInterestRequests,
  updateVITCampusItem,
  type CreateVITCampusItem,
  type VITCampusInterestRequest,
  type VITCampusItem,
} from '@/lib/vitCampusService';
import VITProviderDashboard from '@/components/vit/VITProviderDashboard';

export default function VITProviderPage() {
  const { user } = useAuth();

  const [myItems, setMyItems] = useState<VITCampusItem[]>([]);
  const [interestRequests, setInterestRequests] = useState<VITCampusInterestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [memberReady, setMemberReady] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();
  const [notice, setNotice] = useState(
    (location.state as { notice?: string } | undefined)?.notice || ''
  );

  const refreshItems = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [mine, requests] = await Promise.all([
        getMyVITCampusItems(user.id),
        getProviderVITCampusInterestRequests(user.id),
      ]);
      setMyItems(mine);
      setInterestRequests(requests);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load your listings.');
    } finally {
      setLoading(false);
    }
  }, [user]);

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

  const handleCreateItem = async (input: CreateVITCampusItem) => {
    if (!user || !memberReady) return;
    setError('');
    setNotice('');
    try {
      await createVITCampusItem(user.id, input);
      setNotice('Your campus listing is now live in discovery!');
      await refreshItems();
    } catch (reason) {
      const msg = reason instanceof Error ? reason.message : 'Could not create your listing.';
      setError(msg);
      throw reason;
    }
  };

  const handleStatusChange = async (item: VITCampusItem, status: 'ACTIVE' | 'REMOVED') => {
    setError('');
    setNotice('');
    try {
      await updateVITCampusItem(item.id, { status });
      setNotice(
        status === 'REMOVED'
          ? `"${item.title}" removed from campus discovery.`
          : `"${item.title}" is active again in campus discovery.`
      );
      await refreshItems();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update listing status.');
    }
  };

  const handleExtendExpiry = async (item: VITCampusItem) => {
    setError('');
    setNotice('');
    try {
      const availableUntil = new Date(item.availableUntil).getTime();
      const nextExpiry = new Date(Math.min(Date.now() + 7 * 86400_000, availableUntil));
      if (nextExpiry.getTime() <= Date.now()) {
        throw new Error('This listing cannot be extended because its availability period has ended.');
      }
      await updateVITCampusItem(item.id, { expiresAt: nextExpiry });
      setNotice(`Listing expiry extended for "${item.title}".`);
      await refreshItems();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not extend listing expiry.');
    }
  };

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
            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#88BDF2] border border-[#88BDF2] px-3.5 py-1.5 text-xs font-extrabold text-[#0F172A] shadow-md">
              <Package size={14} />
              <span>Campus Lister</span>
            </div>
            <Link
              to="/vit/receiver"
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 shadow-md hover:bg-[#F0F7FD] hover:border-[#88BDF2] hover:text-stone-900 transition"
              title="Switch to Seeker workspace"
            >
              <Search size={14} className="text-[#2D72C4]" />
              <span>Switch to Seeker</span>
            </Link>
          </div>
        </div>

        {/* Global Alerts */}
        {error && <Alert type="error" message={error} />}
        {notice && <Alert type="success" message={notice} />}

        {/* Loading state */}
        {!memberReady && loading && (
          <div className="glass-panel flex min-h-[320px] flex-col items-center justify-center rounded-3xl border border-[#88BDF2]/30 bg-white p-8 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#88BDF2] mb-3" />
            <p className="text-sm font-semibold text-stone-900">Verifying VIT campus access…</p>
            <p className="text-xs text-stone-500 mt-1">Connecting lister credentials</p>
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

        {/* Provider Workspace View */}
        {memberReady && (
          <VITProviderDashboard
            myItems={myItems}
            interestRequests={interestRequests}
            userId={user?.id || ''}
            loading={loading}
            onRefresh={refreshItems}
            onCreateItem={handleCreateItem}
            onStatusChange={handleStatusChange}
            onExtendExpiry={handleExtendExpiry}
          />
        )}
      </main>
    </div>
  );
}
