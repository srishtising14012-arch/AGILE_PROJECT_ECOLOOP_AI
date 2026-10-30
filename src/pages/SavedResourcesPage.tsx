import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart, LoaderCircle, MapPin, Trash2 } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { getSavedResources, removeSavedResource } from '@/lib/savedResourceService';
import type { Resource } from '@/lib/types';

export default function SavedResourcesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');

  const loadItems = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      setItems(await getSavedResources(user.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load saved resources.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void loadItems(); }, [loadItems]);

  const remove = async (resourceId: string) => {
    if (!user) return;
    setRemovingId(resourceId);
    setError('');
    try {
      await removeSavedResource(user.id, resourceId);
      setItems((current) => current.filter((item) => item.id !== resourceId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove this saved resource.');
    } finally {
      setRemovingId('');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-stone-900 mesh-pattern">
      <Navbar />
      <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/receiver/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-forest-700 hover:text-forest-800">
          <ArrowLeft size={17} /> Seeker Dashboard
        </Link>
        <header className="mb-7">
          <h1 className="flex items-center gap-3 font-display text-3xl font-extrabold text-stone-900"><Heart className="text-rose-600" /> Saved items</h1>
          <p className="mt-2 text-sm text-stone-600">Resources you saved from discovery, collected in one place.</p>
        </header>
        {error && <Alert type="error" message={error} className="mb-5" />}
        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-stone-500"><LoaderCircle className="mr-2 animate-spin" /> Loading your saved items…</div>
        ) : items.length === 0 ? (
          <Card className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
            <Heart size={34} className="text-rose-300" />
            <h2 className="mt-3 font-display text-xl font-bold text-stone-900">No saved items yet</h2>
            <p className="mt-2 max-w-md text-sm text-stone-500">Browse resources and tap “Save item” to keep interesting listings here.</p>
            <Button className="mt-5" onClick={() => navigate('/receiver/discover')}>Browse resources</Button>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <Card key={item.id} className="overflow-hidden p-0">
                {item.image_url && <img src={item.image_url} alt="" className="h-48 w-full object-cover" />}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-stone-900">{item.title}</h2>
                      <p className="mt-1 text-sm text-stone-600">{item.category} · {item.condition}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'}`}>
                      {item.status === 'AVAILABLE' ? 'Available' : item.status.toLowerCase().replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm text-stone-600">{item.description || 'No description provided.'}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-stone-500"><MapPin size={14} /> {item.city}{item.area ? `, ${item.area}` : ''}</p>
                  <div className="mt-5 flex gap-2">
                    <Button className="flex-1" disabled={item.status !== 'AVAILABLE'} onClick={() => navigate(`/receiver/resource/${item.id}`)}>
                      {item.status === 'AVAILABLE' ? 'View resource' : 'No longer available'}
                    </Button>
                    <Button variant="outline" aria-label={`Remove ${item.title} from saved items`} loading={removingId === item.id} onClick={() => void remove(item.id)}>
                      <Trash2 size={17} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
