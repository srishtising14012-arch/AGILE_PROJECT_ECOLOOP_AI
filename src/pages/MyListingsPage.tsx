import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  RefreshCw,
  Plus,
  Search,
  Tag,
  ShieldCheck,
  MapPin,
  Calendar,
  Eye,
  Edit3,
  CheckCircle2,
  Clock,
  Package,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getProviderResources } from '@/lib/resourceService';
import { getVerificationStatusClasses, getVerificationStatusLabel } from '@/lib/aiAnalysis';
import type { Resource } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';

export default function MyListingsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const requestedStatus = searchParams.get('status') ?? 'ALL';

  const [listings, setListings] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>(requestedStatus);
  const [exchangeTypeFilter, setExchangeTypeFilter] = useState<string>('ALL');
  const [verificationFilter, setVerificationFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const allowedStatuses = [
      'ALL',
      'ACTIVE',
      'DRAFT',
      'AVAILABLE',
      'MATCHED',
      'PICKUP_REQUESTED',
      'COLLECTED',
      'COMPLETED',
      'CANCELLED',
      'EXPIRED',
    ];
    setFilterStatus(allowedStatuses.includes(requestedStatus) ? requestedStatus : 'ALL');
  }, [requestedStatus]);

  const fetchListings = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    setError(null);
    try {
      const resources = await getProviderResources(user.id);
      setListings(resources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load listings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'AVAILABLE':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'MATCHED':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'PICKUP_REQUESTED':
        return 'bg-violet-100 text-violet-800 border-violet-300';
      case 'COLLECTED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'CANCELLED':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'EXPIRED':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  // Metrics
  const activeCount = useMemo(
    () => listings.filter((l) => ['AVAILABLE', 'MATCHED', 'PICKUP_REQUESTED'].includes(l.status)).length,
    [listings]
  );
  const awaitingVerificationCount = useMemo(
    () => listings.filter((l) => l.verification?.status !== 'VERIFIED').length,
    [listings]
  );
  const completedCount = useMemo(
    () => listings.filter((l) => ['COLLECTED', 'COMPLETED'].includes(l.status)).length,
    [listings]
  );

  // Filtered listings
  const displayedListings = useMemo(() => {
    return listings.filter((listing) => {
      // 1. Status Filter
      if (filterStatus === 'ACTIVE') {
        if (!['AVAILABLE', 'MATCHED', 'PICKUP_REQUESTED'].includes(listing.status)) return false;
      } else if (filterStatus !== 'ALL') {
        if (listing.status !== filterStatus) return false;
      }

      // 2. Exchange Type Filter
      if (exchangeTypeFilter === 'GIVEAWAY') {
        if (listing.exchange_type && listing.exchange_type !== 'Giveaway') return false;
      } else if (exchangeTypeFilter === 'BORROW') {
        if (listing.exchange_type !== 'Borrow') return false;
      } else if (exchangeTypeFilter === 'SALE') {
        if (listing.exchange_type !== 'Sale') return false;
      } else if (exchangeTypeFilter === 'EXCHANGE') {
        if (listing.exchange_type !== 'Exchange') return false;
      }

      // 3. Verification Filter
      const isVerified = listing.verification?.status === 'VERIFIED';
      if (verificationFilter === 'VERIFIED' && !isVerified) return false;
      if (verificationFilter === 'UNVERIFIED' && isVerified) return false;

      // 4. Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = listing.title?.toLowerCase().includes(query);
        const categoryMatch = listing.category?.toLowerCase().includes(query);
        const descMatch = listing.description?.toLowerCase().includes(query);
        const cityMatch = listing.city?.toLowerCase().includes(query);
        const areaMatch = listing.area?.toLowerCase().includes(query);
        if (!titleMatch && !categoryMatch && !descMatch && !cityMatch && !areaMatch) return false;
      }

      return true;
    });
  }, [listings, filterStatus, exchangeTypeFilter, verificationFilter, searchQuery]);

  const hasActiveFilters =
    filterStatus !== 'ALL' ||
    exchangeTypeFilter !== 'ALL' ||
    verificationFilter !== 'ALL' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setFilterStatus('ALL');
    setExchangeTypeFilter('ALL');
    setVerificationFilter('ALL');
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Top Back Button */}
        <button
          onClick={() => navigate('/provider/dashboard')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        {/* Page Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-stone-900 mb-1 kinetic-word">
              My Listings
            </h1>
            <p className="text-stone-600 text-sm">
              Manage your campus resources, giveaways, borrow loans, and student sales
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => void fetchListings()}
              disabled={refreshing}
              className="bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold py-2 px-3 border border-stone-200"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </Button>
            <Button
              onClick={() => navigate('/provider/list-resource')}
              className="bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs py-2 px-4 shadow-md shadow-forest-600/20 flex items-center gap-1.5"
            >
              <Plus size={15} />
              List a Resource
            </Button>
          </div>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        {/* 4 Summary Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {/* Metric 1 */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700">
              <Package size={20} />
            </div>
            <div>
              <p className="text-xs text-stone-500 font-medium">Total Listings</p>
              <p className="text-xl font-black text-stone-900">{listings.length}</p>
            </div>
          </div>

          {/* Metric 2 */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 flex items-center justify-center text-sky-700">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-xs text-stone-500 font-medium">Active / Available</p>
              <p className="text-xl font-black text-stone-900">{activeCount}</p>
            </div>
          </div>

          {/* Metric 3 */}
          <div
            className={`p-4 rounded-2xl bg-white border shadow-xs flex items-center gap-3 ${
              awaitingVerificationCount > 0 ? 'border-amber-300 bg-amber-50/40' : 'border-stone-200'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                awaitingVerificationCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-500'
              }`}
            >
              <Clock size={20} />
            </div>
            <div>
              <p className="text-xs text-stone-500 font-medium">Needs Verification</p>
              <p
                className={`text-xl font-black ${
                  awaitingVerificationCount > 0 ? 'text-amber-900' : 'text-stone-900'
                }`}
              >
                {awaitingVerificationCount}
              </p>
            </div>
          </div>

          {/* Metric 4 */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
              <Sparkles size={20} />
            </div>
            <div>
              <p className="text-xs text-stone-500 font-medium">Completed Swaps</p>
              <p className="text-xl font-black text-stone-900">{completedCount}</p>
            </div>
          </div>
        </div>

        {/* Primary Filter Option Bar (Giveaway / Borrow / Sale / Exchanges) */}
        <div className="mb-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
          {[
            { key: 'ALL', label: 'All Items' },
            { key: 'GIVEAWAY', label: '🎁 Free Giveaways' },
            { key: 'BORROW', label: '🔄 For Borrow' },
            { key: 'SALE', label: '💰 For Sale' },
            { key: 'EXCHANGE', label: '🔁 Exchanges' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setExchangeTypeFilter(tab.key)}
              className={`rounded-full px-5 py-2 text-sm font-bold transition-all cursor-pointer shadow-xs ${
                exchangeTypeFilter === tab.key
                  ? 'bg-[#5B9FE6] text-white shadow-md shadow-[#5B9FE6]/30'
                  : 'bg-[#F8FAFC] text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-stone-200/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Secondary Filter & Search Card */}
        <Card className="p-4 sm:p-5 mb-8 panel-glow space-y-4">
          {/* Row 1: Search Input & Reset Button */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                placeholder="Search listings by title, material, condition, or hostel locality..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2 text-sm rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-forest-500 focus:border-forest-500 font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 rounded cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-forest-700 hover:text-forest-800 bg-forest-50 hover:bg-forest-100 border border-forest-200 px-3 py-2 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                Reset All Filters
              </button>
            )}
          </div>

          {/* Row 2: Status & Verification Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-xs">
            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-stone-400 font-bold uppercase tracking-wider text-[11px] mr-1 shrink-0">
                Status:
              </span>
              {[
                { key: 'ALL', label: 'All' },
                { key: 'ACTIVE', label: 'Active' },
                { key: 'AVAILABLE', label: 'Available' },
                { key: 'DRAFT', label: 'Draft' },
                { key: 'MATCHED', label: 'Matched' },
                { key: 'COMPLETED', label: 'Completed' },
                { key: 'CANCELLED', label: 'Cancelled' },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setFilterStatus(s.key)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
                    filterStatus === s.key
                      ? 'bg-forest-700 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Verification Tabs */}
            <div className="flex items-center gap-1.5">
              <span className="text-stone-400 font-bold uppercase tracking-wider text-[11px] mr-1">
                Verification:
              </span>
              {[
                { key: 'ALL', label: 'All' },
                { key: 'VERIFIED', label: '✓ Verified' },
                { key: 'UNVERIFIED', label: '⏳ Pending' },
              ].map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => setVerificationFilter(v.key)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    verificationFilter === v.key
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Listings Display Section */}
        {!loading && (
          <div>
            {displayedListings.length === 0 ? (
              <Card className="p-12 text-center panel-glow">
                <Package size={48} className="mx-auto text-stone-300 mb-3" />
                <h3 className="text-lg font-bold text-stone-800 mb-1">No listings found</h3>
                <p className="text-stone-500 text-sm max-w-md mx-auto mb-6">
                  {hasActiveFilters
                    ? 'No listings matched your active search and filter options. Try clearing the filters.'
                    : "You haven't listed any surplus resources or materials yet."}
                </p>
                {hasActiveFilters ? (
                  <Button onClick={resetFilters} variant="outline" className="mr-3">
                    Reset Filters
                  </Button>
                ) : (
                  <Button
                    onClick={() => navigate('/provider/list-resource')}
                    className="bg-forest-600 hover:bg-forest-700 text-white font-bold"
                  >
                    + Create Your First Listing
                  </Button>
                )}
              </Card>
            ) : (
              /* Balanced 3-Column Responsive Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {displayedListings.map((listing) => {
                  const isVerified = listing.verification?.status === 'VERIFIED';
                  return (
                    <Card
                      key={listing.id}
                      onClick={() => navigate(`/provider/listings/${listing.id}`)}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white hover:border-[#88BDF2] hover:shadow-lg transition-all duration-200 cursor-pointer"
                    >
                      {/* Top Image Banner */}
                      <div className="relative h-48 w-full bg-stone-100 flex items-center justify-center overflow-hidden border-b border-stone-100">
                        {listing.image_url ? (
                          <img
                            src={listing.image_url}
                            alt={listing.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-stone-400 gap-1">
                            <Package size={36} className="text-stone-300" />
                            <span className="text-xs font-semibold text-stone-400">No Photo</span>
                          </div>
                        )}

                        {/* Top Left: Exchange Mode Badge */}
                        <div className="absolute top-3 left-3">
                          {(!listing.exchange_type || listing.exchange_type === 'Giveaway') && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/95 backdrop-blur-xs px-2.5 py-0.5 text-xs font-bold text-emerald-800 shadow-xs border border-emerald-300">
                              🎁 Free Giveaway
                            </span>
                          )}
                          {listing.exchange_type === 'Borrow' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100/95 backdrop-blur-xs px-2.5 py-0.5 text-xs font-bold text-[#1E4E8C] shadow-xs border border-[#88BDF2]">
                              🔄 Borrow · {listing.borrow_days || 7}d
                            </span>
                          )}
                          {listing.exchange_type === 'Sale' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/95 backdrop-blur-xs px-2.5 py-0.5 text-xs font-bold text-amber-900 shadow-xs border border-amber-300">
                              💰 ₹{listing.price ?? 0}
                            </span>
                          )}
                          {listing.exchange_type === 'Exchange' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-100/95 backdrop-blur-xs px-2.5 py-0.5 text-xs font-bold text-purple-900 shadow-xs border border-purple-300">
                              🔁 Swap
                            </span>
                          )}
                        </div>

                        {/* Top Right: Status Badge */}
                        <div className="absolute top-3 right-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold shadow-xs border ${getStatusColor(
                              listing.status
                            )}`}
                          >
                            {listing.status}
                          </span>
                        </div>
                      </div>

                      {/* Card Middle Content */}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          {/* Title and Quantity */}
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h3 className="text-base font-bold text-stone-900 line-clamp-1 group-hover:text-forest-700 transition-colors">
                              {listing.title}
                            </h3>
                            <span className="text-xs font-black text-stone-900 bg-stone-100 px-2 py-0.5 rounded-lg shrink-0">
                              {listing.quantity} {listing.unit}
                            </span>
                          </div>

                          {/* 4-Tile Mini Specs */}
                          <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 mb-3 bg-stone-50/70 p-2.5 rounded-xl border border-stone-100">
                            <div className="flex items-center gap-1.5 truncate">
                              <Tag size={12} className="text-stone-400 shrink-0" />
                              <span className="truncate">{listing.category}</span>
                            </div>
                            <div className="flex items-center gap-1.5 truncate">
                              <ShieldCheck size={12} className="text-stone-400 shrink-0" />
                              <span className="truncate">{listing.condition}</span>
                            </div>
                            <div className="flex items-center gap-1.5 truncate">
                              <MapPin size={12} className="text-stone-400 shrink-0" />
                              <span className="truncate">{listing.area || listing.city || 'Campus'}</span>
                            </div>
                            <div className="flex items-center gap-1.5 truncate">
                              <Calendar size={12} className="text-stone-400 shrink-0" />
                              <span className="truncate">
                                {new Date(listing.available_until).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          {/* Description Snippet */}
                          <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                            {listing.description || 'No description provided.'}
                          </p>
                        </div>

                        {/* Verification & Action Bar */}
                        <div className="pt-3 border-t border-stone-100 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-stone-400 font-medium">Verification:</span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                isVerified
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {isVerified ? (
                                <>
                                  <CheckCircle2 size={12} />
                                  Verified
                                </>
                              ) : (
                                <>
                                  <Clock size={12} />
                                  Awaiting Review
                                </>
                              )}
                            </span>
                          </div>

                          {/* Buttons */}
                          <div className="flex gap-2">
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/provider/listings/${listing.id}`);
                              }}
                              className="flex-1 bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold py-2 rounded-xl shadow-xs flex items-center justify-center gap-1.5"
                            >
                              <Eye size={13} />
                              View
                            </Button>
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/provider/listings/${listing.id}`);
                              }}
                              disabled={listing.status !== 'DRAFT' && listing.status !== 'AVAILABLE'}
                              className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-xl shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                            >
                              <Edit3 size={13} />
                              Edit
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="text-center py-16">
            <RefreshCw size={24} className="mx-auto text-forest-600 animate-spin mb-2" />
            <p className="text-stone-500 text-sm font-medium">Loading your listings...</p>
          </div>
        )}

      </div>
    </div>
  );
}
