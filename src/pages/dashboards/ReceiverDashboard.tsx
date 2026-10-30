import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Leaf, Package, Heart, Truck, ArrowUpRight, CalendarDays, Trophy, RefreshCw, Filter } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { getPickupTripSummary, type PickupTripSummary } from '@/lib/pickupTripService';
import { getAvailableResources } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { getResourceInterestRequestsForReceiver } from '@/lib/requestService';
import type { ResourceInterestRequest } from '@/lib/types';

export default function ReceiverDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tripSummary, setTripSummary] = useState<PickupTripSummary | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(true);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [myRequests, setMyRequests] = useState<ResourceInterestRequest[]>([]);
  const [myRequestsLoading, setMyRequestsLoading] = useState(true);
  const [myRequestsError, setMyRequestsError] = useState<string | null>(null);
  const [exchangeFilter, setExchangeFilter] = useState<string>('all');

  const loadResources = useCallback(async () => {
    setResourcesLoading(true);
    setResourceError(null);
    try {
      const availableResources = await getAvailableResources();
      setResources(availableResources.filter((resource) => resource.provider_id !== user?.id).slice(0, 3));
    } catch (reason) {
      setResourceError(reason instanceof Error ? reason.message : 'Could not load available resources.');
    } finally {
      setResourcesLoading(false);
    }
  }, [user?.id]);

  const loadMyRequests = useCallback(async () => {
    if (!user?.id) {
      setMyRequests([]);
      setMyRequestsLoading(false);
      return;
    }

    setMyRequestsLoading(true);
    setMyRequestsError(null);
    try {
      setMyRequests(await getResourceInterestRequestsForReceiver(user.id));
    } catch (reason) {
      setMyRequestsError(reason instanceof Error ? reason.message : 'Could not load your resource requests.');
    } finally {
      setMyRequestsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    getPickupTripSummary()
      .then(setTripSummary)
      .catch((reason: unknown) => {
        console.warn('Could not load pickup analytics:', reason);
        setTripSummary({
          tripsTotal: 0,
          tripsActive: 0,
          tripsCompleted: 0,
          stopsCollected: 0,
          completedDistanceMeters: 0,
        });
      });
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  useEffect(() => {
    void loadMyRequests();
  }, [loadMyRequests]);

  return (
    <DashboardLayout
      title="Seeker Dashboard"
      subtitle="Discover available resources and manage your requests."
      icon={Leaf}
      accent="bg-gradient-to-br from-sage-500 to-sage-700"
      quickActions={[
        { label: 'Browse resources', icon: Search, soon: false, onClick: () => navigate('/receiver/discover') },
        { label: 'Saved items', icon: Heart, soon: false, onClick: () => navigate('/receiver/saved') },
        { label: 'My requests', icon: Package, soon: false, onClick: () => navigate('/receiver/requests') },
        { label: 'Pickup trips', icon: Truck, soon: false, onClick: () => navigate('/receiver/pickup-trips') },
        { label: 'Eco Impact', icon: Trophy, soon: false, onClick: () => navigate('/impact') },
        { label: 'Activity calendar', icon: CalendarDays, soon: false, onClick: () => navigate('/activity-calendar', { state: { from: '/receiver/dashboard' } }) },
        { label: 'Suppliers', icon: Leaf, soon: false, onClick: () => navigate('/receiver/suppliers') },
      ]}
    >
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-stone-800">My Requests</h3>
              <p className="mt-1 text-sm text-stone-500">
                Resources you have requested and their current status.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadMyRequests()}
                disabled={myRequestsLoading}
              >
                <RefreshCw size={15} className={myRequestsLoading ? 'animate-spin' : ''} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/receiver/requests')}>
                View all requests
              </Button>
            </div>
          </div>

          {myRequestsError ? (
            <p role="alert" className="text-sm text-red-400">{myRequestsError}</p>
          ) : myRequestsLoading ? (
            <p className="py-6 text-center text-sm text-stone-500">Loading your requests...</p>
          ) : myRequests.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              You have not requested any resources yet. Browse available resources and send a request to see it here.
            </p>
          ) : (
            <div className="space-y-3">
              {myRequests.slice(0, 5).map((request) => (
                <button
                  key={request.id}
                  type="button"
                  onClick={() => navigate(`/receiver/resource/${request.resourceId}`)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-primaryPink/25 bg-surfaceRaised p-4 text-left transition hover:border-primaryPink/60"
                >
                  <span>
                    <span className="block font-semibold text-white">{request.resourceTitle}</span>
                    <span className="mt-1 block text-xs text-textSecondary">
                      Requested {new Date(request.createdAt).toLocaleString()}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      request.status === 'PENDING'
                        ? 'bg-amber-500/20 text-amber-300'
                        : request.status === 'ACCEPTED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : request.status === 'REJECTED'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-white/10 text-textSecondary'
                    }`}
                  >
                    {request.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card
          onClick={() => navigate('/receiver/pickup-trips')}
          className="p-6 lg:col-span-1 cursor-pointer transition hover:border-sage-400 group"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500 group-hover:text-stone-700 transition">Pickup stops collected</p>
            <ArrowUpRight size={16} className="text-sage-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">{tripSummary?.stopsCollected ?? 0}</p>
          <p className="mt-1 text-xs text-stone-500">
            {tripSummary && (tripSummary.tripsCompleted > 0 || tripSummary.tripsActive > 0)
              ? `${tripSummary.tripsCompleted} trips completed · ${tripSummary.tripsActive} active · ${(tripSummary.completedDistanceMeters / 1000).toFixed(1)} planned km on completed trips`
              : 'No completed pickup stops yet · Plan routes in Pickup trips'}
          </p>
        </Card>

        <Card className="p-8 lg:col-span-2 flex flex-col items-center justify-center text-center min-h-[280px]">
          <div className="w-14 h-14 rounded-2xl bg-sage-50 flex items-center justify-center mb-4">
            <Search className="text-sage-600" size={26} />
          </div>
          <h3 className="font-display font-bold text-lg text-stone-800 mb-1">Browse Available Resources</h3>
          <p className="text-sm text-stone-500 max-w-md mb-4">
            Discover surplus materials and waste resources from listers in your region. Find exactly what you need.
          </p>
          <Button
            onClick={() => navigate('/receiver/discover')}
            className="bg-sage-600 hover:bg-sage-700 text-white"
          >
            Start Browsing
          </Button>
        </Card>

        <Card className="p-6 lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-stone-800">Recently Listed Resources</h3>
              <p className="mt-1 text-sm text-stone-500">Available listings from other listers.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filter Dropdown */}
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-stone-400">
                  <Filter size={14} />
                </div>
                <select
                  id="receiver-filter-dropdown"
                  aria-label="Filter matching resources"
                  value={exchangeFilter}
                  onChange={(e) => setExchangeFilter(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white py-1.5 pl-9 pr-8 text-xs sm:text-sm font-bold text-stone-800 shadow-xs focus:border-[#5B9FE6] focus:outline-none focus:ring-2 focus:ring-[#5B9FE6]/30 cursor-pointer appearance-none"
                >
                  <option value="all">All Items</option>
                  <option value="giveaway">🎁 Free Giveaways</option>
                  <option value="borrow">🔄 For Borrow</option>
                  <option value="sale">💰 For Sale</option>
                  <option value="exchange">🔁 Exchanges</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-stone-400">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadResources()}
                disabled={resourcesLoading}
              >
                <RefreshCw size={15} className={resourcesLoading ? 'animate-spin' : ''} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/receiver/discover')}>
                Browse all
              </Button>
            </div>
          </div>

          {resourceError ? (
            <p role="alert" className="text-sm text-red-400">{resourceError}</p>
          ) : resourcesLoading ? (
            <p className="py-6 text-center text-sm text-stone-500">Loading available resources...</p>
          ) : resources.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No available resources yet. Check back soon or browse all listings.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {resources
                .filter((r) => {
                  if (exchangeFilter === 'giveaway') return !r.exchange_type || r.exchange_type === 'Giveaway';
                  if (exchangeFilter === 'borrow') return r.exchange_type === 'Borrow';
                  if (exchangeFilter === 'sale') return r.exchange_type === 'Sale';
                  if (exchangeFilter === 'exchange') return r.exchange_type === 'Exchange';
                  return true;
                })
                .map((resource) => (
                <button
                  key={resource.id}
                  type="button"
                  onClick={() => navigate(`/receiver/resource/${resource.id}`)}
                  className="overflow-hidden rounded-2xl border border-primaryPink/30 bg-surfaceRaised text-left transition hover:border-primaryPink/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-glowPink"
                >
                  {resource.image_url ? (
                    <img src={resource.image_url} alt="" className="h-36 w-full object-cover" />
                  ) : (
                    <div className="flex h-36 items-center justify-center bg-pinkDark/40 text-primaryPink">
                      <Package size={30} />
                    </div>
                  )}
                  <div className="p-4">
                    <div className="mb-2">
                      {(!resource.exchange_type || resource.exchange_type === 'Giveaway') && (
                        <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                          🎁 Free Giveaway
                        </span>
                      )}
                      {resource.exchange_type === 'Borrow' && (
                        <span className="inline-block rounded-full bg-sky-500/20 px-2.5 py-0.5 text-xs font-bold text-sky-300">
                          🔄 Borrow · {resource.borrow_days || 7}d
                        </span>
                      )}
                      {resource.exchange_type === 'Sale' && (
                        <span className="inline-block rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                          💰 Sale · ₹{resource.price ?? 0}
                        </span>
                      )}
                      {resource.exchange_type === 'Exchange' && (
                        <span className="inline-block rounded-full bg-purple-500/20 px-2.5 py-0.5 text-xs font-bold text-purple-300">
                          🔁 Exchange
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-white">{resource.title}</h4>
                    <p className="mt-1 text-sm text-textSecondary">
                      {resource.category} · {resource.quantity} {resource.unit}
                    </p>
                    <p className="mt-1 text-xs text-textSecondary">
                      {[resource.area, resource.city].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-3">
          <h3 className="font-display font-bold text-stone-800 mb-4">Recommended for you</h3>
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm text-stone-400">No recommendations yet. Start browsing to find resources tailored to your needs.</p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
