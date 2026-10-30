import { useEffect, useState } from 'react';
import { ArrowLeft, Clock3, PackageCheck, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';
import { getResourceInterestRequestsForReceiver } from '@/lib/requestService';
import type { ResourceInterestRequest } from '@/lib/types';
import {
  decideExplainableMatch,
  getIncomingMatchRequests,
  submitMatchFeedback,
  type MatchRequest,
} from '@/lib/matchingService';

const statusClassMap: Record<ResourceInterestRequest['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  CANCELLED: 'bg-slate-100 text-slate-700',
};

export default function MyRequestsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [requests, setRequests] = useState<ResourceInterestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resourceRequestsError, setResourceRequestsError] = useState<string | null>(null);
  const [matchRequestsError, setMatchRequestsError] = useState<string | null>(null);
  const [matchRequests, setMatchRequests] = useState<MatchRequest[]>([]);
  const [matchActionId, setMatchActionId] = useState<string | null>(null);
  const [feedbackChoices, setFeedbackChoices] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user?.id) {
      setRequests([]);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError(null);
    setResourceRequestsError(null);
    setMatchRequestsError(null);
    Promise.allSettled([
      getResourceInterestRequestsForReceiver(user.id),
      getIncomingMatchRequests(user.id),
    ])
      .then(([resourceResult, matchResult]) => {
        if (!mounted) return;

        if (resourceResult.status === 'fulfilled') {
          setRequests(resourceResult.value);
        } else {
          setResourceRequestsError(
            resourceResult.reason instanceof Error
              ? resourceResult.reason.message
              : 'Unable to load your resource interest requests.'
          );
        }

        if (matchResult.status === 'fulfilled') {
          setMatchRequests(matchResult.value);
        } else {
          setMatchRequestsError(
            matchResult.reason instanceof Error
              ? matchResult.reason.message
              : 'Unable to load Smart Match requests.'
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const decideMatch = async (match: MatchRequest, decision: 'ACCEPTED' | 'REJECTED') => {
    setMatchActionId(match.id);
    setError(null);
    try {
      await decideExplainableMatch(match.id, decision);
      setMatchRequests((current) => current.map((item) =>
        item.id === match.id ? { ...item, status: decision } : item
      ));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the match request.');
    } finally {
      setMatchActionId(null);
    }
  };

  const submitFeedback = async (match: MatchRequest) => {
    const feedbackType = feedbackChoices[match.id];
    if (!feedbackType) return;
    setMatchActionId(match.id);
    setError(null);
    try {
      await submitMatchFeedback(match.id, feedbackType);
      setFeedbackChoices((current) => ({ ...current, [match.id]: '' }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit match feedback.');
    } finally {
      setMatchActionId(null);
    }
  };

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full">
        <button
          onClick={() => navigate('/receiver/dashboard')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
        >
          <ArrowLeft size={18} />
          Back to dashboard
        </button>

        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-600">Seeker hub</p>
            <h1 className="font-display text-3xl font-extrabold text-stone-900 mt-2">My requests</h1>
          </div>
          <Button onClick={() => navigate('/receiver/discover')} className="bg-forest-600 hover:bg-forest-700 text-white">
            Browse resources
          </Button>
          <Button variant="outline" onClick={() => navigate('/receiver/pickup-trips')}>
            Plan pickup trip
          </Button>
        </div>

        {error && <Alert type="error" message={error} className="mb-5" />}

        {!user ? (
          <Card className="p-6 text-center">
            <p className="text-gray-600">Sign in to track the resources you have expressed interest in.</p>
          </Card>
        ) : loading ? (
          <Card className="p-10 text-center text-stone-600">Loading your requests…</Card>
        ) : requests.length === 0 &&
          matchRequests.length === 0 &&
          !resourceRequestsError &&
          !matchRequestsError ? (
          <Card className="p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-sage-50 flex items-center justify-center mx-auto mb-4">
              <Search className="text-sage-600" size={26} />
            </div>
            <h2 className="text-xl font-bold text-stone-900 mb-2">No requests yet</h2>
            <p className="text-stone-500 mb-5">Browse available resources and send a request to start your next resource exchange.</p>
            <Button onClick={() => navigate('/receiver/discover')} className="bg-forest-600 hover:bg-forest-700 text-white">
              Explore resources
            </Button>
          </Card>
        ) : (
          <div className="space-y-8">
            <section aria-labelledby="incoming-smart-matches">
              <h2 id="incoming-smart-matches" className="mb-4 font-display text-xl font-bold text-stone-900">
                Smart Match requests
              </h2>
              {matchRequestsError ? (
                <Alert
                  type="info"
                  message={`Smart Match requests are unavailable. Your regular resource requests are still shown below. ${matchRequestsError}`}
                />
              ) : matchRequests.length === 0 ? (
                <Card className="p-5 text-sm text-stone-500">No explainable match requests yet.</Card>
              ) : (
                <div className="space-y-4">
                  {matchRequests.map((match) => (
                    <Card key={match.id} className="p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-xl font-bold text-stone-900">{match.resourceTitle}</h3>
                          <p className="mt-1 text-sm text-stone-600">
                            {match.resourceCategory} · {match.quantity} {match.unit} · {match.resourceCondition}
                          </p>
                          <p className="mt-1 text-sm text-stone-600">From provider account {match.providerId}</p>
                        </div>
                        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
                          {match.status}
                        </span>
                      </div>
                      <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-700">
                        {match.message || 'The provider would like to arrange this resource exchange.'}
                      </p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        <p className="rounded-lg bg-stone-50 p-3 text-sm">
                          Compatibility: <strong>{match.compatibilityScore.toFixed(1)} points{match.provisional ? ' (provisional)' : ''}</strong>
                        </p>
                        <p className="rounded-lg bg-stone-50 p-3 text-sm">
                          Distance: <strong>{match.distanceKm.toFixed(1)} km straight-line</strong>
                        </p>
                        <p className="rounded-lg bg-stone-50 p-3 text-sm">
                          Capacity when proposed: <strong>{match.capacityRemaining} {match.capacityUnit}</strong>
                        </p>
                      </div>
                      <details className="mt-4 rounded-xl border border-stone-200 p-4">
                        <summary className="cursor-pointer font-semibold text-stone-800">Why this match?</summary>
                        <ul className="mt-3 space-y-2 text-sm text-stone-700">
                          {Object.entries(match.factorExplanations).map(([factor, explanation]) => (
                            <li key={factor}>
                              <strong>{factor.replace(/([A-Z])/g, ' $1')}:</strong> {explanation}
                              {' — '}
                              score {match.factorScores[factor as keyof MatchRequest['factorScores']] ?? 'unavailable'},
                              weight {match.factorWeights[factor as keyof MatchRequest['factorWeights']]},
                              contribution {match.factorContributions[factor as keyof MatchRequest['factorContributions']] ?? 'unavailable'}
                            </li>
                          ))}
                          {!!match.limitations.length && <li className="text-amber-800">{match.limitations.join(' ')}</li>}
                        </ul>
                      </details>
                      {match.status === 'REQUESTED' && (
                        <div className="mt-4 flex flex-wrap justify-end gap-3">
                          <Button
                            variant="outline"
                            disabled={matchActionId !== null}
                            onClick={() => void decideMatch(match, 'REJECTED')}
                            className="border-rose-300 text-rose-700"
                          >
                            {matchActionId === match.id ? 'Saving…' : 'Decline'}
                          </Button>
                          <Button
                            disabled={matchActionId !== null}
                            onClick={() => void decideMatch(match, 'ACCEPTED')}
                            className="bg-forest-700 text-white hover:bg-forest-800"
                          >
                            {matchActionId === match.id ? 'Revalidating…' : 'Accept match'}
                          </Button>
                        </div>
                      )}
                      {['ACCEPTED', 'COMPLETED'].includes(match.status) && (
                        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                          <div className="flex-1">
                            <label htmlFor={`feedback-${match.id}`} className="mb-1 block text-sm font-medium text-stone-700">Match feedback</label>
                            <select
                              id={`feedback-${match.id}`}
                              value={feedbackChoices[match.id] ?? ''}
                              onChange={(event) => setFeedbackChoices((current) => ({ ...current, [match.id]: event.target.value }))}
                              className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                            >
                              <option value="">Select feedback</option>
                              <option value="SUITABLE">Suitable</option>
                              <option value="RECEIVER_UNAVAILABLE">Seeker unavailable</option>
                              <option value="CAPACITY_INACCURATE">Capacity inaccurate</option>
                              <option value="MATERIAL_OR_METHOD_INCOMPATIBLE">Material or method incompatible</option>
                              <option value="DISTANCE_IMPRACTICAL">Distance impractical</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>
                          <Button
                            disabled={!feedbackChoices[match.id] || matchActionId !== null}
                            onClick={() => void submitFeedback(match)}
                          >
                            Submit feedback
                          </Button>
                        </div>
                      )}
                      {match.status === 'ACCEPTED' && (
                        <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
                          Accepted; the resource is reserved as matched, not completed. The provider must mark collection and completion through the existing workflow.
                        </p>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="resource-interest-requests">
              <h2 id="resource-interest-requests" className="mb-4 font-display text-xl font-bold text-stone-900">
                Resources I Requested
              </h2>
              {resourceRequestsError ? (
                <Alert type="error" message={resourceRequestsError} />
              ) : requests.length === 0 ? (
                <Card className="p-5 text-sm text-stone-500">No resource interest requests yet.</Card>
              ) : (
                <div className="space-y-4">
            {requests.map((request) => (
              <Card key={request.id} className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Request #{request.id.slice(-6)}</p>
                    <h2 className="mt-2 text-2xl font-bold text-stone-900">{request.resourceTitle}</h2>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusClassMap[request.status]}`}>
                    {request.status}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl bg-stone-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">Sent</p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-stone-700">
                      <Clock3 size={15} className="text-amber-600" />
                      {new Date(request.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-stone-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">Lister</p>
                    <p className="mt-2 text-sm text-stone-700">{request.providerId}</p>
                  </div>
                  <div className="rounded-2xl bg-stone-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">Status</p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-stone-700">
                      <PackageCheck size={15} className="text-emerald-600" />
                      {request.status === 'PENDING' ? 'Awaiting review' : request.status}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-stone-200 bg-stone-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">Your message</p>
                  <p className="mt-2 text-sm text-stone-700 whitespace-pre-wrap">{request.message}</p>
                </div>
                {request.status === 'ACCEPTED' && (
                  <Button
                    onClick={() => navigate(`/receiver/resource/${request.resourceId}`)}
                    className="mt-5 bg-forest-700 text-white hover:bg-forest-800"
                  >
                    View pickup map and directions
                  </Button>
                )}
              </Card>
            ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
