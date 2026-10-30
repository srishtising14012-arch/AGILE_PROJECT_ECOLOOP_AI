import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { getProviderResources } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';

export default function CollectedResourcesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadResources = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    setError('');
    try {
      const listings = await getProviderResources(user.id);
      setResources(listings.filter((resource) => resource.status === 'COLLECTED'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load collected resources.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  return (
    <main className="min-h-screen mesh-pattern px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full">
        <button
          type="button"
          onClick={() => navigate('/provider/dashboard')}
          className="mb-6 inline-flex items-center gap-2 font-medium text-forest-700 hover:text-forest-800"
        >
          <ArrowLeft size={18} /> Back to lister dashboard
        </button>

        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Collected Resources</h1>
              <p className="mt-1 text-sm text-gray-500">
                Resources a seeker has marked collected from an accepted pickup.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void loadResources()} disabled={refreshing}>
                <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                Refresh
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/provider/listings?status=COLLECTED')}
              >
                View Collected Resources
              </Button>
            </div>
          </div>

          {error && <Alert type="error" message={error} className="mb-4" />}
          {loading ? (
            <p className="py-4 text-sm text-gray-500">Loading collected resources…</p>
          ) : resources.length === 0 ? (
            <p className="rounded-xl bg-white/45 p-4 text-sm text-gray-500">
              No resources have been marked collected yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {resources.map((resource) => (
                <li
                  key={resource.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-200/70 bg-white/45 p-4"
                >
                  <span className="font-semibold text-gray-900">{resource.title}</span>
                  <span className="text-sm text-gray-600">
                    {resource.quantity} {resource.unit} · Collected
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
