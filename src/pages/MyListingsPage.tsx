import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getProviderResources } from '@/lib/resourceService';
import { getVerificationStatusClasses, getVerificationStatusLabel } from '@/lib/aiAnalysis';
import type { Resource } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';

export default function MyListingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [listings, setListings] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  useEffect(() => {
    if (!user) return;

    const fetchListings = async () => {
      try {
        const resources = await getProviderResources(user.id);
        setListings(resources);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load listings');
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      case 'AVAILABLE':
        return 'bg-blue-100 text-blue-800';
      case 'MATCHED':
        return 'bg-yellow-100 text-yellow-800';
      case 'PICKUP_REQUESTED':
        return 'bg-purple-100 text-purple-800';
      case 'COLLECTED':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'EXPIRED':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredListings =
    filterStatus === 'ALL'
      ? listings
      : listings.filter((l) => l.status === filterStatus);

  const verificationFilters = ['ALL', 'VERIFIED', 'UNVERIFIED'];
  const [verificationFilter, setVerificationFilter] = useState<string>('ALL');

  const filteredByVerification =
    verificationFilter === 'ALL'
      ? filteredListings
      : filteredListings.filter((listing) => {
          const isVerified = listing.verification?.status === 'VERIFIED';
          return verificationFilter === 'VERIFIED' ? isVerified : !isVerified;
        });

  const statuses = [
    'ALL',
    'DRAFT',
    'AVAILABLE',
    'MATCHED',
    'COLLECTED',
    'COMPLETED',
  ];

  const awaitingVerificationCount = listings.filter(
    (listing) => listing.verification?.status !== 'VERIFIED'
  ).length;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate('/provider')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Listings</h1>
            <p className="text-gray-600 mt-2">
              {listings.length} total listing{listings.length !== 1 ? 's' : ''}
            </p>
            {awaitingVerificationCount > 0 && (
              <p className="text-amber-700 mt-2 font-medium">
                ⚠️ {awaitingVerificationCount} resource{awaitingVerificationCount !== 1 ? 's' : ''} awaiting verification
              </p>
            )}
          </div>
          <Button
            onClick={() => navigate('/provider/list-resource')}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            + List a Resource
          </Button>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        {!loading && (
          <>
            {/* Filter Tabs */}
            <div className="mb-6 flex flex-wrap gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    filterStatus === status
                      ? 'bg-green-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="mb-6 flex flex-wrap gap-2">
              {verificationFilters.map((option) => (
                <button
                  key={option}
                  onClick={() => setVerificationFilter(option)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    verificationFilter === option
                      ? 'bg-amber-500 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {option === 'UNVERIFIED' ? 'Unverified' : option}
                </button>
              ))}
            </div>

            {/* Listings */}
            {filteredByVerification.length === 0 ? (
              <Card className="p-12 text-center">
                <p className="text-gray-500 mb-4">
                  {filterStatus === 'ALL'
                    ? 'No listings yet'
                    : `No ${filterStatus.toLowerCase()} listings`}
                </p>
                <Button
                  onClick={() => navigate('/provider/list-resource')}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  Create Your First Listing
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredByVerification.map((listing) => (
                  <Card
                    key={listing.id}
                    className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => navigate(`/provider/listings/${listing.id}`)}
                  >
                    {listing.image_url && (
                      <img
                        src={listing.image_url}
                        alt={listing.title}
                        className="w-full h-40 object-cover rounded-md mb-4"
                      />
                    )}

                    <div className="mb-4">
                      <h3 className="text-lg font-bold text-gray-900 mb-2">
                        {listing.title}
                      </h3>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-2xl font-bold text-gray-900">
                          {listing.quantity}
                          <span className="text-sm text-gray-600 ml-1">
                            {listing.unit}
                          </span>
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            listing.status
                          )}`}
                        >
                          {listing.status}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div>
                        <span className="font-medium">Category:</span> {listing.category}
                      </div>
                      <div>
                        <span className="font-medium">Condition:</span>{' '}
                        {listing.condition}
                      </div>
                      <div>
                        <span className="font-medium">Location:</span> {listing.city}
                        {listing.area && `, ${listing.area}`}
                      </div>
                      <div>
                        <span className="font-medium">Available:</span>{' '}
                        {new Date(listing.available_from).toLocaleDateString()} -{' '}
                        {new Date(listing.available_until).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Verification</span>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getVerificationStatusClasses(listing.verification?.status ?? null)}`}
                        >
                          {getVerificationStatusLabel(listing.verification?.status ?? null)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                        {listing.description || 'No description provided'}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/provider/listings/${listing.id}`);
                          }}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-2"
                        >
                          View Details
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/provider/listings/${listing.id}/edit`);
                          }}
                          disabled={
                            listing.status !== 'DRAFT' &&
                            listing.status !== 'AVAILABLE'
                          }
                          className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white text-sm px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading listings...</p>
          </div>
        )}
      </div>
    </div>
  );
}
