import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getProviderResources, getProviderStats } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import { hasRole } from '@/lib/roles';
import { CalendarDays, PackageCheck, Trophy, Filter } from 'lucide-react';

interface Stats {
  total_listings: number;
  active_listings: number;
  resources_collected: number;
}

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const { user, profile, enableRole } = useAuth();
  const [modeError, setModeError] = useState('');
  
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentListings, setRecentListings] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [listingExchangeFilter, setListingExchangeFilter] = useState<string>('all');

  const loadDashboard = useCallback(async () => {
    if (!user?.id) return;
    setError(null);
    try {
      const [statsData, resources] = await Promise.all([
        getProviderStats(user.id),
        getProviderResources(user.id),
      ]);
      setStats(statsData);
      setRecentListings(resources.slice(0, 5));
    } catch (err) {
      console.error('Dashboard error:', err);
      const message = err instanceof Error ? err.message : 'Failed to load dashboard';
      setError(`${message}. Please ensure Firestore rules are deployed and accessible.`);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-blue-100 text-blue-800';
      case 'MATCHED':
        return 'bg-yellow-100 text-yellow-800';
      case 'COLLECTED':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const switchToReceiver = async () => {
    setModeError('');
    try {
      if (!hasRole(profile, 'receiver')) await enableRole('receiver');
      localStorage.setItem('ecoloop-active-role', 'receiver');
      navigate('/receiver/dashboard');
    } catch (reason) {
      setModeError(reason instanceof Error ? reason.message : 'Could not enable Seeker mode.');
    }
  };

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full">
        {/* Header */}
        <div className="glass-panel rounded-[28px] p-7 sm:p-9 mb-8 text-center">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-stone-900 kinetic-word">
              Welcome, {profile?.full_name?.split(' ')[0]} 👋
            </h1>
            <p className="text-stone-600 mt-2">
              {profile?.organization_name || 'Manage your shared resources and exchanges'}
            </p>
          </div>
          <Button
            onClick={() => navigate('/provider/list-resource')}
            className="mt-6 mx-auto w-full sm:w-auto bg-forest-600 px-8 hover:bg-forest-700 text-white shadow-lg shadow-forest-900/20"
          >
            + List a Resource
          </Button>
          <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              variant="outline"
              onClick={() => navigate('/provider/requests')}
              className="w-full sm:w-auto"
            >
              Resource Requests
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/provider/collected-resources')}
              className="w-full sm:w-auto"
            >
              <PackageCheck size={16} /> Collected Resources
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/activity-calendar', { state: { from: '/provider/dashboard' } })}
              className="w-full sm:w-auto"
            >
              <CalendarDays size={16} /> Activity Calendar
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/impact')}
              className="w-full sm:w-auto"
            >
              <Trophy size={16} className="text-primaryPink" /> Eco Impact
            </Button>
            <Button
              variant="outline"
              onClick={() => void switchToReceiver()}
              className="w-full sm:w-auto"
            >
              {hasRole(profile, 'receiver') ? 'Switch to Seeker' : 'Enable Seeker mode'}
            </Button>
          </div>
        </div>

        {modeError && <Alert type="error" message={modeError} className="mb-6" />}
        {error && <Alert type="error" message={error} className="mb-6" />}
        {!loading && stats && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              <button
                type="button"
                onClick={() => navigate('/provider/listings')}
                className="rounded-2xl text-left transition-transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                aria-label={`View all ${stats.total_listings} listings`}
              >
              <Card className="h-full p-6 transition-shadow hover:shadow-lg">
                <div className="text-gray-600 text-sm font-medium mb-2">My Listings</div>
                <div className="text-3xl font-bold text-gray-900">
                  {stats.total_listings}
                </div>
              </Card>
              </button>

              <button
                type="button"
                onClick={() => navigate('/provider/listings?status=ACTIVE')}
                className="rounded-2xl text-left transition-transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                aria-label={`View ${stats.active_listings} active listings`}
              >
              <Card className="h-full p-6 transition-shadow hover:shadow-lg">
                <div className="text-gray-600 text-sm font-medium mb-2">Active</div>
                <div className="text-3xl font-bold text-blue-600">
                  {stats.active_listings}
                </div>
              </Card>
              </button>

              <button
                type="button"
                onClick={() => navigate('/provider/listings?status=COLLECTED')}
                className="rounded-2xl text-left transition-transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                aria-label={`View ${stats.resources_collected} kilograms of collected resources`}
              >
              <Card className="h-full p-6 transition-shadow hover:shadow-lg">
                <div className="text-gray-600 text-sm font-medium mb-2">Collected</div>
                <div className="text-3xl font-bold text-green-600">
                  {stats.resources_collected} kg
                </div>
              </Card>
              </button>
            </div>

            {/* Recent Listings */}
            <Card className="p-6">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Recent Listings</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Manage your shared surplus, borrow, sale, and exchange items.</p>
                </div>

                <div className="flex items-center gap-3">
                  {/* Filter Dropdown */}
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-stone-400">
                      <Filter size={14} />
                    </div>
                    <select
                      id="listing-filter-dropdown"
                      aria-label="Filter recent listings"
                      value={listingExchangeFilter}
                      onChange={(e) => setListingExchangeFilter(e.target.value)}
                      className="rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-8 text-xs sm:text-sm font-bold text-stone-800 shadow-xs focus:border-[#5B9FE6] focus:outline-none focus:ring-2 focus:ring-[#5B9FE6]/30 cursor-pointer appearance-none"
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
                    onClick={() => navigate('/provider/listings')}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-900 text-xs sm:text-sm font-semibold py-2 px-3.5"
                  >
                    View All
                  </Button>
                </div>
              </div>

              {recentListings.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No listings yet</p>
                  <Button
                    onClick={() => navigate('/provider/list-resource')}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    Create Your First Listing
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                        <tr className="border-b border-stone-200/70">
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Resource
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Listing Type
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Quantity
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Status
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Created
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentListings
                        .filter((r) => {
                          if (listingExchangeFilter === 'giveaway') return !r.exchange_type || r.exchange_type === 'Giveaway';
                          if (listingExchangeFilter === 'borrow') return r.exchange_type === 'Borrow';
                          if (listingExchangeFilter === 'sale') return r.exchange_type === 'Sale';
                          if (listingExchangeFilter === 'exchange') return r.exchange_type === 'Exchange';
                          return true;
                        })
                        .map((resource) => (
                        <tr
                          key={resource.id}
                          className="border-b border-stone-100/70 hover:bg-white/45 transition-colors"
                        >
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div className="font-medium">{resource.title}</div>
                            <div className="text-xs text-gray-500">{resource.category}</div>
                          </td>
                          <td className="py-3 px-4 text-sm">
                            {(!resource.exchange_type || resource.exchange_type === 'Giveaway') && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                                🎁 Giveaway
                              </span>
                            )}
                            {resource.exchange_type === 'Borrow' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700 border border-sky-200">
                                🔄 Borrow ({resource.borrow_days || 7}d)
                              </span>
                            )}
                            {resource.exchange_type === 'Sale' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200">
                                💰 Sale (₹{resource.price ?? 0})
                              </span>
                            )}
                            {resource.exchange_type === 'Exchange' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
                                🔁 Exchange
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            {resource.quantity} {resource.unit}
                          </td>
                          <td className="py-3 px-4 text-sm">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                resource.status
                              )}`}
                            >
                              {resource.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-500">
                            {new Date(resource.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 text-sm">
                            <Button
                              onClick={() =>
                                navigate(`/provider/listings/${resource.id}`)
                              }
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                            >
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}

        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading dashboard...</p>
          </div>
        )}
      </div>
    </div>
  );
}
