import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, Clock3, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';
import {
  getResourceInterestRequestsForProvider,
  updateResourceInterestStatus,
} from '@/lib/requestService';
import type { ResourceInterestRequest } from '@/lib/types';

const statusClassMap: Record<ResourceInterestRequest['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  CANCELLED: 'bg-slate-100 text-slate-700',
};

export default function ProviderRequestsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [requests, setRequests] = useState<ResourceInterestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    if (!user?.id) {
      setRequests([]);
      setLoading(false);
      return;
    }

    setError(null);
    try {
      setRequests(await getResourceInterestRequestsForProvider(user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load resource requests.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const decideRequest = async (
    request: ResourceInterestRequest,
    status: 'ACCEPTED' | 'REJECTED'
  ) => {
    if (!user?.id) return;
    setSavingId(request.id);
    setError(null);
    setSuccess(null);
    try {
      await updateResourceInterestStatus(request.id, user.id, status);
      setSuccess(
        status === 'ACCEPTED'
          ? `Request for ${request.resourceTitle} accepted. The listing is now matched.`
          : `Request for ${request.resourceTitle} rejected.`
      );
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update this request.');
    } finally {
      setSavingId(null);
    }
  };

  const pendingCount = requests.filter((request) => request.status === 'PENDING').length;

  return (
    <div className="min-h-screen flex flex-col mesh-pattern">
      <Navbar />
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8">
        <div className="w-full">
          <button
            onClick={() => navigate('/provider/dashboard')}
            className="mb-6 inline-flex items-center gap-2 font-medium text-indigo-700 transition-colors hover:text-violet-800"
          >
            <ArrowLeft size={18} />
            Back to dashboard
          </button>

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-700">Lister hub</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-stone-900">Resource requests</h1>
              <p className="mt-2 text-stone-600">
                Review seeker interest and accept or reject pending requests.
              </p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/65 px-5 py-3 text-sm text-stone-700 shadow-sm backdrop-blur">
              Pending <strong className="ml-2 text-indigo-700">{pendingCount}</strong>
            </div>
          </div>

          {error && <Alert type="error" message={error} className="mb-5" />}
          {success && <Alert type="success" message={success} className="mb-5" />}

          {loading ? (
            <Card className="p-10 text-center text-stone-600">Loading resource requests…</Card>
          ) : requests.length === 0 ? (
            <Card className="p-10 text-center">
              <h2 className="text-xl font-bold text-stone-900">No requests yet</h2>
              <p className="mt-2 text-stone-500">
                Seeker requests for your verified listings will appear here.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <Card key={request.id} className="p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
                        Request #{request.id.slice(-6)}
                      </p>
                      <h2 className="mt-2 text-xl font-bold text-stone-900">{request.resourceTitle}</h2>
                      <p className="mt-1 text-sm text-stone-600">Seeker account: {request.receiverId}</p>
                    </div>
                    <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-semibold ${statusClassMap[request.status]}`}>
                      {request.status}
                    </span>
                  </div>

                  <div className="mt-5 rounded-2xl border border-slate-200 bg-white/55 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Seeker message</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-stone-700">{request.message}</p>
                    <p className="mt-3 flex items-center gap-2 text-xs text-stone-500">
                      <Clock3 size={14} />
                      Received {new Date(request.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {request.status === 'PENDING' && (
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
                      <Button
                        variant="outline"
                        disabled={savingId !== null}
                        onClick={() => void decideRequest(request, 'REJECTED')}
                        className="border-rose-300 text-rose-700 hover:bg-rose-50"
                      >
                        <X size={16} />
                        {savingId === request.id ? 'Saving…' : 'Reject'}
                      </Button>
                      <Button
                        disabled={savingId !== null}
                        onClick={() => void decideRequest(request, 'ACCEPTED')}
                        className="bg-gradient-to-r from-sky-500 to-violet-600 text-white hover:from-sky-600 hover:to-violet-700"
                      >
                        <Check size={16} />
                        {savingId === request.id ? 'Saving…' : 'Accept request'}
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
