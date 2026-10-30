import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Info, MapPinned } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import LazyLocationMap from '@/components/LazyLocationMap';
import { useAuth } from '@/context/AuthContext';
import { isValidCoordinates } from '@/lib/location';
import {
  getExplainableMatches,
  requestExplainableMatch,
  type ExplainableMatchesResponse,
  type MatchRecommendation,
} from '@/lib/matchingService';
import { getResource } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';

type SortKey = 'score' | 'distance' | 'capacity' | 'availability';

function formatSmartMatchesError(reason: unknown, fallback: string): string {
  const message = reason instanceof Error ? reason.message : '';
  const code =
    typeof reason === 'object' && reason !== null && 'code' in reason &&
    typeof reason.code === 'string'
      ? reason.code
      : '';

  if (
    code === 'functions/internal' ||
    code === 'functions/not-found' ||
    message.includes('internal [0]')
  ) {
    return 'Smart Matches is unavailable because its Firebase backend functions are not deployed. This feature needs the trusted backend to protect receiver locations and preferences. Ask the Firebase project owner to enable the Blaze plan and deploy the matching functions.';
  }

  return message || fallback;
}

const FACTOR_LABELS: Record<keyof MatchRecommendation['factorScores'], string> = {
  materialCompatibility: 'Material compatibility',
  quantityCapacity: 'Quantity and capacity',
  geographicProximity: 'Geographic proximity',
  availabilityCompatibility: 'Availability compatibility',
  receiverReliability: 'Seeker reliability',
  recoverySuitability: 'Recovery suitability',
};

export default function SmartMatchesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [resource, setResource] = useState<Resource | null>(null);
  const [matches, setMatches] = useState<ExplainableMatchesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sort, setSort] = useState<SortKey>('score');
  const [maxDistance, setMaxDistance] = useState('');
  const [minimumScore, setMinimumScore] = useState('');
  const [materialFilter, setMaterialFilter] = useState('');
  const [recoveryFilter, setRecoveryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [selectedMatch, setSelectedMatch] = useState<MatchRecommendation | null>(null);
  const [message, setMessage] = useState('');
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    setMatches(null);
    try {
      const loadedResource = await getResource(id);
      if (!loadedResource) throw new Error('Resource not found.');
      setResource(loadedResource);

      const recommendations = await getExplainableMatches(id);
      setMatches(recommendations);
    } catch (reason) {
      setError(formatSmartMatchesError(reason, 'Could not load Smart Matches.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // The route resource ID controls the fetched match set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const visibleMatches = useMemo(() => {
    if (!matches) return [];
    const minimum = minimumScore ? Number(minimumScore) : 0;
    const maximum = maxDistance ? Number(maxDistance) : Infinity;
    return matches.recommendations
      .filter((match) => match.compatibilityScore >= minimum)
      .filter((match) => match.distanceKm <= maximum)
      .filter((match) => !availabilityFilter || match.availabilityOverlaps)
      .filter((match) => !verificationFilter || match.receiverVerificationStatus === verificationFilter)
      .filter(() => !materialFilter || resource?.category === materialFilter)
      .filter(() => !recoveryFilter || resource?.ai_analysis?.recommendedAction === recoveryFilter)
      .sort((first, second) => {
        if (sort === 'distance') return first.distanceKm - second.distanceKm || second.compatibilityScore - first.compatibilityScore;
        if (sort === 'capacity') return (second.factorScores.quantityCapacity ?? -1) - (first.factorScores.quantityCapacity ?? -1);
        if (sort === 'availability') return Number(second.availabilityOverlaps) - Number(first.availabilityOverlaps);
        return second.compatibilityScore - first.compatibilityScore || first.distanceKm - second.distanceKm;
      });
  }, [availabilityFilter, matches, materialFilter, maxDistance, minimumScore, recoveryFilter, resource, sort, verificationFilter]);

  const requestMatch = async (match: MatchRecommendation) => {
    if (!id || !user?.id) return;
    setRequestingId(match.receiverId);
    setError('');
    setNotice('');
    try {
      await requestExplainableMatch(id, match.receiverId, message);
      setNotice(`Match request sent to ${match.receiverName}. Eligibility and capacity were revalidated.`);
      setMatches((current) => current ? {
        ...current,
        recommendations: current.recommendations.filter((candidate) => candidate.receiverId !== match.receiverId),
      } : current);
      setSelectedMatch(null);
    } catch (reason) {
      setError(formatSmartMatchesError(reason, 'Could not submit this match request.'));
    } finally {
      setRequestingId(null);
    }
  };

  const mappedResources = visibleMatches.flatMap((match) => {
    if (!isValidCoordinates(match.receiverLocation)) return [];
    return [{
      id: match.receiverId,
      title: match.receiverName,
      category: `${match.compatibilityScore.toFixed(1)}% compatible`,
      city: `${match.receiverCity || 'Collection area'} · ${match.distanceKm.toFixed(1)} km away`,
      ...match.receiverLocation,
    }];
  });
  if (
    resource?.location_confirmed &&
    resource.latitude !== null &&
    resource.longitude !== null &&
    isValidCoordinates({ latitude: resource.latitude, longitude: resource.longitude })
  ) {
    mappedResources.unshift({
      id: resource.id,
      title: resource.title,
      category: `Verified ${resource.category}`,
      city: resource.city,
      latitude: resource.latitude,
      longitude: resource.longitude,
    });
  }

  return (
    <main className="min-h-screen mesh-pattern px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full">
        <button
          onClick={() => navigate(`/provider/listings/${id}`)}
          className="mb-6 inline-flex items-center gap-2 font-medium text-forest-700 hover:text-forest-800"
        >
          <ArrowLeft size={18} /> Back to resource
        </button>

        <header className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-600">Module 5 · Explainable AI Matching</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-stone-900">Smart Matches</h1>
        </header>

        {error && <Alert type="error" message={error} className="mb-5" />}
        {notice && <Alert type="success" message={notice} className="mb-5" />}

        {loading ? (
          <Card className="p-10 text-center text-stone-600">Evaluating verified seekers…</Card>
        ) : resource && matches ? (
          <>
            <Card className="mb-6 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-stone-900">{resource.title}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 size={14} /> {resource.verification?.status ?? 'Unverified'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-stone-700">
                    {resource.category} · {resource.quantity} {resource.unit} · {resource.condition}
                  </p>
                  <p className="mt-1 text-sm text-stone-500">
                    {resource.city}{resource.area ? `, ${resource.area}` : ''} · Available{' '}
                    {new Date(resource.available_from).toLocaleDateString()} – {new Date(resource.available_until).toLocaleDateString()}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Verified recovery action: {resource.verification?.correction?.recommendedAction ?? resource.ai_analysis?.recommendedAction ?? 'Not recorded'}
                  </p>
                </div>
                <Button variant="outline" onClick={() => void load()}>Recalculate matches</Button>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-4">
              <Card className="h-fit p-5 lg:col-span-1">
                <h2 className="mb-4 font-display text-lg font-bold text-stone-900">Filter and sort</h2>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="match-sort">Sort by</label>
                    <Select id="match-sort" value={sort} onChange={(event) => setSort(event.target.value as SortKey)} options={[
                      { value: 'score', label: 'Compatibility score' },
                      { value: 'distance', label: 'Distance' },
                      { value: 'capacity', label: 'Capacity fit' },
                      { value: 'availability', label: 'Availability' },
                    ]} />
                  </div>
                  <Input label="Minimum score" type="number" min="0" max="100" value={minimumScore} onChange={(event) => setMinimumScore(event.target.value)} />
                  <Input label="Maximum distance (km)" type="number" min="0" value={maxDistance} onChange={(event) => setMaxDistance(event.target.value)} />
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="match-material">Material</label>
                    <Select id="match-material" value={materialFilter} onChange={(event) => setMaterialFilter(event.target.value)} options={[
                      { value: '', label: `Resource material (${resource.category})` },
                      { value: resource.category, label: resource.category },
                    ]} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="match-recovery">Recovery method</label>
                    <Select id="match-recovery" value={recoveryFilter} onChange={(event) => setRecoveryFilter(event.target.value)} options={[
                      { value: '', label: 'All compatible methods' },
                      ...(resource.ai_analysis?.recommendedAction ? [{
                        value: resource.verification?.correction?.recommendedAction ?? resource.ai_analysis.recommendedAction,
                        label: resource.verification?.correction?.recommendedAction ?? resource.ai_analysis.recommendedAction,
                      }] : []),
                    ]} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="match-availability">Availability</label>
                    <Select id="match-availability" value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} options={[
                      { value: '', label: 'Any (overlapping windows only)' },
                      { value: 'overlap', label: 'Must overlap resource window' },
                    ]} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="match-verification">Seeker verification</label>
                    <Select id="match-verification" value={verificationFilter} onChange={(event) => setVerificationFilter(event.target.value)} options={[
                      { value: '', label: 'Verified seekers only' },
                      { value: 'VERIFIED', label: 'Verified' },
                    ]} />
                  </div>
                </div>
              </Card>

              <div className="space-y-6 lg:col-span-3">
                <Card className="p-5 sm:p-6">
                  <div className="mb-4 flex items-start gap-3">
                    <MapPinned className="mt-1 shrink-0 text-forest-700" />
                    <div>
                      <h2 className="font-display text-lg font-bold text-stone-900">Resource and seeker locations</h2>
                      <p className="text-sm text-stone-600">Seeker markers are approximate; scores use private validated coordinates and straight-line Haversine distances.</p>
                    </div>
                  </div>
                  {mappedResources.length > 0 ? (
                    <>
                      <LazyLocationMap resources={mappedResources} height="400px" />
                      <ul aria-label="Mapped resource and matching seekers" className="mt-4 grid gap-2 sm:grid-cols-2">
                        {mappedResources.map((marker) => (
                          <li key={marker.id} className="rounded-lg bg-stone-50 px-3 py-2 text-sm">
                            <strong>{marker.title}</strong> — {marker.category}, {marker.city}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Location markers are unavailable because the resource or seekers have no valid coordinates.</p>
                  )}
                </Card>

                <Card className="p-5 sm:p-6">
                  <h2 className="font-display text-lg font-bold text-stone-900">Recommended seekers</h2>
                  <p className="mt-1 text-sm text-stone-600">
                    {visibleMatches.length} eligible seeker{visibleMatches.length === 1 ? '' : 's'} · deterministic policy {matches.algorithmVersion} / {matches.scoringConfigVersion}
                  </p>
                  {matches.truncated && <p className="mt-2 text-sm text-amber-800">Only the first 100 active, verified seeker preference records are evaluated. Narrow retrieval further as the network grows.</p>}

                  <div className="mt-4">
                    <label htmlFor="match-message" className="mb-1 block text-sm font-medium text-stone-700">Message to selected seeker (optional)</label>
                    <textarea id="match-message" maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} className="w-full rounded-xl border border-stone-200 bg-white p-3 text-sm text-stone-900 placeholder:text-stone-400" rows={2} />
                  </div>

                  {visibleMatches.length === 0 ? (
                    <div className="mt-5 rounded-xl bg-stone-50 p-6 text-center text-stone-600">
                      No eligible seekers match the current filters. Check that a seeker has saved verified preferences and overlapping capacity, location, material, method, and availability.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {visibleMatches.map((match) => (
                        <article key={match.receiverId} className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <h3 className="text-lg font-bold text-stone-900">{match.receiverName}</h3>
                              <p className="text-sm text-stone-600">{match.receiverCity || 'Collection area'} · {match.distanceKm.toFixed(1)} km straight-line</p>
                              <p className="mt-1 text-sm text-stone-600">
                                Available capacity: {match.capacityRemaining} {match.capacityUnit} · {match.availabilityOverlaps ? 'Availability overlaps' : 'No availability overlap'}
                              </p>
                              <p className="mt-1 text-xs text-stone-500">Seeker verification: {match.receiverVerificationStatus}</p>
                            </div>
                            <div className="min-w-[125px] text-right">
                              <p className="text-2xl font-extrabold text-forest-800">{match.compatibilityScore.toFixed(1)}</p>
                              <p className="text-xs text-stone-500">compatibility points{match.provisional ? ' · provisional' : ''}</p>
                            </div>
                          </div>
                          {match.provisional && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">This score is provisional and is not directly comparable with complete scores. {match.limitations.join(' ')}</p>}
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button variant="outline" onClick={() => setSelectedMatch(match)}>
                              <Info size={16} /> Why this match?
                            </Button>
                            <Button
                              onClick={() => void requestMatch(match)}
                              disabled={requestingId !== null}
                              className="bg-forest-700 text-white hover:bg-forest-800"
                            >
                              {requestingId === match.receiverId ? 'Sending…' : 'Request match'}
                            </Button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </Card>

                {!!matches.excludedSummary.length && (
                  <Card className="p-5">
                    <h2 className="font-semibold text-stone-900">Why other seekers were excluded</h2>
                    <ul className="mt-3 space-y-2 text-sm text-stone-700">
                      {matches.excludedSummary.map((item) => <li key={item.reason}>{item.count} candidate{item.count === 1 ? '' : 's'} — {item.reason}</li>)}
                    </ul>
                    <p className="mt-2 text-xs text-stone-500">Excluded seeker identities and private preference values are not disclosed.</p>
                  </Card>
                )}
              </div>
            </div>
          </>
        ) : resource ? (
          <Card className="p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-stone-900">Use resource requests on the free plan</h2>
            <p className="mt-2 max-w-3xl text-sm text-stone-600">
              Automated Smart Matches needs Firebase Cloud Functions, which are not available on the Spark plan. Your resource listing is still available to seekers: ask them to open Browse Resources and send a request for this listing.
            </p>
            {error && <p className="mt-3 text-xs text-stone-500">Backend detail: {error}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => navigate(`/provider/listings/${id}`)}>
                Back to resource
              </Button>
              <Button variant="outline" onClick={() => void load()}>
                Try Smart Matches again
              </Button>
            </div>
          </Card>
        ) : null}
      </div>

      {selectedMatch && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedMatch(null);
        }}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="match-explanation-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="match-explanation-title" className="font-display text-2xl font-bold text-stone-900">Why this match?</h2>
                <p className="mt-1 text-sm text-stone-600">{selectedMatch.receiverName} · {selectedMatch.compatibilityScore.toFixed(1)} compatibility points{selectedMatch.provisional ? ' (provisional)' : ''}</p>
              </div>
              <Button variant="ghost" onClick={() => setSelectedMatch(null)}>Close</Button>
            </div>
            <p className="mt-2 text-xs text-stone-500">Algorithm {selectedMatch.algorithmVersion} · scoring config {selectedMatch.scoringConfigVersion} · evaluated {new Date(selectedMatch.evaluatedAt).toLocaleString()}</p>
            <div className="mt-5 space-y-4">
              {(Object.keys(FACTOR_LABELS) as Array<keyof typeof FACTOR_LABELS>).map((factor) => {
                const score = selectedMatch.factorScores[factor];
                const contribution = selectedMatch.factorContributions[factor];
                return (
                  <div key={factor}>
                    <div className="flex justify-between gap-3 text-sm">
                      <strong>{FACTOR_LABELS[factor]}</strong>
                      <span>{score === null ? 'Unavailable' : `${score.toFixed(1)} / 100`} · weight {selectedMatch.factorWeights[factor]} · contributes {contribution === null ? '—' : contribution.toFixed(1)}</span>
                    </div>
                    {score !== null && (
                      <div className="mt-1 h-2 rounded-full bg-stone-100" role="img" aria-label={`${FACTOR_LABELS[factor]} score ${score} out of 100`}>
                        <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${score}%` }} />
                      </div>
                    )}
                    <p className="mt-1 text-sm text-stone-600">{selectedMatch.factorExplanations[factor]}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 rounded-xl bg-emerald-50 p-4">
              <h3 className="font-semibold text-emerald-900">Positive reasons</h3>
              <ul className="mt-2 list-inside list-disc text-sm text-emerald-900">
                {selectedMatch.positiveReasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            </div>
            {!!selectedMatch.limitations.length && (
              <div className="mt-4 rounded-xl bg-amber-50 p-4">
                <h3 className="font-semibold text-amber-900">Limitations and missing data</h3>
                <ul className="mt-2 list-inside list-disc text-sm text-amber-900">
                  {selectedMatch.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
                </ul>
              </div>
            )}
            <div className="mt-5 border-t pt-4 text-sm text-stone-700">
              <p>Distance: {selectedMatch.distanceKm.toFixed(1)} km, {selectedMatch.distanceMethod === 'haversine_straight_line' ? 'straight-line Haversine (not road distance)' : 'unavailable'}.</p>
              <p>Capacity: {selectedMatch.capacityRemaining} {selectedMatch.capacityUnit} unreserved.</p>
              <p>Availability: {selectedMatch.availabilityOverlaps ? 'declared windows overlap' : 'no overlap'}.</p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
