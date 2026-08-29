import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getProviderResources, getProviderStats } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';

interface Stats {
  total_listings: number;
  active_listings: number;
  resources_collected: number;
  eco_points_earned: number;
}

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentListings, setRecentListings] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        const [statsData, resources] = await Promise.all([
          getProviderStats(user.id),
          getProviderResources(user.id),
        ]);
        setStats(statsData);
        setRecentListings(resources.slice(0, 5)); // Show 5 most recent
      } catch (err) {
        console.error('Dashboard error:', err);
        const message = err instanceof Error ? err.message : 'Failed to load dashboard';
        setError(`${message}. Please ensure Firestore rules are deployed and accessible.`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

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

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Welcome, {profile?.full_name?.split(' ')[0]} 👋
            </h1>
            <p className="text-gray-600 mt-2">
              {profile?.organization_name && (
                <>
                  {profile.organization_name} • {profile.role}
                </>
              )}
            </p>
          </div>
          <Button
            onClick={() => navigate('/provider/list-resource')}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            + List a Resource
          </Button>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        {!loading && stats && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card className="p-6">
                <div className="text-gray-600 text-sm font-medium mb-2">My Listings</div>
                <div className="text-3xl font-bold text-gray-900">
                  {stats.total_listings}
                </div>
              </Card>

              <Card className="p-6">
                <div className="text-gray-600 text-sm font-medium mb-2">Active</div>
                <div className="text-3xl font-bold text-blue-600">
                  {stats.active_listings}
                </div>
              </Card>

              <Card className="p-6">
                <div className="text-gray-600 text-sm font-medium mb-2">Collected</div>
                <div className="text-3xl font-bold text-green-600">
                  {stats.resources_collected} kg
                </div>
              </Card>

              <Card className="p-6">
                <div className="text-gray-600 text-sm font-medium mb-2">Eco Points</div>
                <div className="text-3xl font-bold text-yellow-600">
                  {stats.eco_points_earned}
                </div>
              </Card>
            </div>

            {/* Recent Listings */}
            <Card className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">Recent Listings</h2>
                <Button
                  onClick={() => navigate('/provider/listings')}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-900"
                >
                  View All
                </Button>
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
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                          Resource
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
                      {recentListings.map((resource) => (
                        <tr
                          key={resource.id}
                          className="border-b border-gray-100 hover:bg-gray-50"
                        >
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div className="font-medium">{resource.title}</div>
                            <div className="text-xs text-gray-500">{resource.category}</div>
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
