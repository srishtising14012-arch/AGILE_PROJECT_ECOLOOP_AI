import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, CircleAlert, MapPinned, PackageCheck, Plus, RefreshCw, Route, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import LazyLocationMap from '@/components/LazyLocationMap';
import { useAuth } from '@/context/AuthContext';
import type { ResourceLocation } from '@/lib/location';
import {
  getAcceptedPickupResources,
  getPickupTrips,
  savePickupTrip,
  updatePickupTripStop,
  type AcceptedPickupResource,
  type PickupTrip,
  type PickupStopStatus,
} from '@/lib/pickupTripService';

const PickupRouteMap = lazy(() => import('@/components/PickupRouteMap'));

function toLocalDateTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours > 0 ? `${hours} hr ${remainder} min` : `${remainder} min`;
}

const STATUS_STYLES: Record<PickupStopStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-900',
  COLLECTED: 'bg-emerald-100 text-emerald-900',
  SKIPPED: 'bg-stone-200 text-stone-700',
  RESCHEDULED: 'bg-blue-100 text-blue-900',
};

export default function PickupTripsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [resources, setResources] = useState<AcceptedPickupResource[]>([]);
  const [trips, setTrips] = useState<PickupTrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<PickupTrip | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [startingLocation, setStartingLocation] = useState<ResourceLocation | null>(null);
  const [departureTime, setDepartureTime] = useState(() => toLocalDateTime(new Date().toISOString()));
  const [returnToStart, setReturnToStart] = useState(false);
  const [vehicleCapacity, setVehicleCapacity] = useState('');
  const [vehicleCapacityUnit, setVehicleCapacityUnit] = useState('kg');
  const [stopServiceMinutes, setStopServiceMinutes] = useState('10');
  const [rescheduleFrom, setRescheduleFrom] = useState<Record<string, string>>({});
  const [rescheduleUntil, setRescheduleUntil] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStop, setUpdatingStop] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const getCollectedResourceIds = (loadedTrips: PickupTrip[]) => [
    ...new Set(loadedTrips.flatMap((trip) =>
      trip.stops
        .filter((stop) => stop.status === 'COLLECTED')
        .map((stop) => stop.resourceId)
    )),
  ];

  const reload = async () => {
    const errors: string[] = [];
    let loadedTrips = trips;
    try {
      loadedTrips = await getPickupTrips();
      setTrips(loadedTrips);
    } catch (reason) {
      errors.push(`Saved pickup trips: ${reason instanceof Error ? reason.message : 'unable to load.'}`);
    }
    try {
      setResources(await getAcceptedPickupResources(user?.id ?? '', getCollectedResourceIds(loadedTrips)));
    } catch (reason) {
      errors.push(`Accepted pickup resources: ${reason instanceof Error ? reason.message : 'unable to load.'}`);
    }
    setError(errors.join(' '));
  };

  useEffect(() => {
    if (!user?.id) return;
    let mounted = true;
    const load = async () => {
      let loadedTrips: PickupTrip[] = [];
      try {
        loadedTrips = await getPickupTrips();
        if (mounted) setTrips(loadedTrips);
      } catch (reason) {
        if (mounted) {
          setError(`Saved pickup trips: ${reason instanceof Error ? reason.message : 'unable to load.'}`);
        }
      }
      try {
        const acceptedResources = await getAcceptedPickupResources(
          user.id,
          getCollectedResourceIds(loadedTrips)
        );
        if (mounted) setResources(acceptedResources);
      } catch (reason) {
        if (mounted) {
          setError(`Accepted pickup resources: ${reason instanceof Error ? reason.message : 'unable to load.'}`);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => { mounted = false; };
  }, [user?.id]);

  const selectableResources = useMemo(
    () => resources.filter((resource) => !resource.unavailableReason),
    [resources]
  );

  const startNewTrip = () => {
    setActiveTrip(null);
    setSelectedIds([]);
    setStartingLocation(null);
    setDepartureTime(toLocalDateTime(new Date().toISOString()));
    setReturnToStart(false);
    setVehicleCapacity('');
    setVehicleCapacityUnit('kg');
    setNotice('');
    setError('');
  };

  const selectTrip = (trip: PickupTrip) => {
    setActiveTrip(trip);
    setSelectedIds([]);
    setStartingLocation(trip.startingLocation);
    setDepartureTime(toLocalDateTime(trip.departureTime));
    setReturnToStart(trip.returnToStart);
    setVehicleCapacity(trip.vehicleCapacity == null ? '' : String(trip.vehicleCapacity));
    setVehicleCapacityUnit(trip.vehicleCapacityUnit ?? 'kg');
    setStopServiceMinutes(String(trip.stopServiceMinutes));
    setNotice('');
    setError('');
  };

  const toggleResource = (resourceId: string) => {
    setSelectedIds((current) => current.includes(resourceId)
      ? current.filter((id) => id !== resourceId)
      : [...current, resourceId]);
  };

  const saveRoute = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!startingLocation) {
      setError('Choose a starting location on the map before planning your trip.');
      return;
    }
    const existingActiveIds = activeTrip?.stops
      .filter((stop) => !['COLLECTED', 'SKIPPED'].includes(stop.status))
      .map((stop) => stop.resourceId) ?? [];
    const resourceIds = [...new Set([...existingActiveIds, ...selectedIds])];
    if (resourceIds.length === 0) {
      setError('Select at least one accepted resource for the trip.');
      return;
    }
    if (!departureTime || !Number.isFinite(new Date(departureTime).getTime())) {
      setError('Choose a valid trip departure time.');
      return;
    }
    setSaving(true);
    try {
      const trip = await savePickupTrip({
        ...(activeTrip ? { tripId: activeTrip.id } : {}),
        resourceIds,
        startingLocation,
        returnToStart,
        departureTime: new Date(departureTime).toISOString(),
        vehicleCapacity: vehicleCapacity.trim() ? Number(vehicleCapacity) : null,
        vehicleCapacityUnit: vehicleCapacity.trim() ? vehicleCapacityUnit : null,
        stopServiceMinutes: Number(stopServiceMinutes),
      });
      setActiveTrip(trip);
      setSelectedIds([]);
      setTrips((current) => [
        trip,
        ...current.filter((savedTrip) => savedTrip.id !== trip.id),
      ]);
      setNotice('Approximate pickup plan saved. Review any capacity or pickup-window warnings below.');
      await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not calculate and save this pickup plan.');
    } finally {
      setSaving(false);
    }
  };

  const changeStop = async (resourceId: string, status: PickupStopStatus) => {
    if (!activeTrip) return;
    setError('');
    setNotice('');
    if (status === 'RESCHEDULED') {
      const from = rescheduleFrom[resourceId];
      const until = rescheduleUntil[resourceId];
      if (!from || !until || new Date(from) >= new Date(until)) {
        setError('Choose a valid new pickup time window before rescheduling this stop.');
        return;
      }
    }
    setUpdatingStop(resourceId);
    try {
      const trip = await updatePickupTripStop({
        tripId: activeTrip.id,
        resourceId,
        status,
        ...(status === 'RESCHEDULED'
          ? {
              availableFrom: new Date(rescheduleFrom[resourceId]).toISOString(),
              availableUntil: new Date(rescheduleUntil[resourceId]).toISOString(),
            }
          : {}),
      });
      setActiveTrip(trip);
      setTrips((current) => current.map((item) => item.id === trip.id ? trip : item));
      if (status === 'COLLECTED') {
        setResources(await getAcceptedPickupResources(
          user?.id ?? '',
          getCollectedResourceIds([trip])
        ));
      }
      setNotice(status === 'SKIPPED'
        ? 'Stop skipped in this trip. The resource request itself is unchanged.'
        : status === 'COLLECTED'
          ? 'Pickup marked collected; the lister listing is now updated.'
          : status === 'RESCHEDULED'
            ? 'New pickup window saved and the estimated route recalculated.'
            : 'Stop returned to pending.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update this pickup stop.');
    } finally {
      setUpdatingStop(null);
    }
  };

  return (
    <main className="min-h-screen mesh-pattern px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full">
        <button
          onClick={() => navigate('/receiver/dashboard')}
          className="mb-6 inline-flex items-center gap-2 font-medium text-forest-700 hover:text-forest-800"
        >
          <ArrowLeft size={18} /> Back to seeker dashboard
        </button>
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-600">Module 6 · Collection planning</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-stone-900">Multi-stop pickup trips</h1>
            <p className="mt-1 text-sm text-stone-600">Plan and save approximate pickup routes for accepted resources.</p>
          </div>
          <Button variant="outline" onClick={startNewTrip}><Plus size={16} /> New trip</Button>
        </header>

        {error && <Alert type="error" message={error} className="mb-4" />}
        {notice && <Alert type="success" message={notice} className="mb-4" />}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_2fr]">
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-display text-lg font-bold text-stone-900">Your trips</h2>
              {loading ? (
                <p className="mt-3 text-sm text-stone-500">Loading accepted resources…</p>
              ) : trips.length === 0 ? (
                <p className="mt-3 text-sm text-stone-500">No pickup trips yet. Select accepted resources below to plan one.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {trips.map((trip) => (
                    <li key={trip.id}>
                      <button
                        type="button"
                        onClick={() => selectTrip(trip)}
                        className={`w-full rounded-xl border p-3 text-left ${activeTrip?.id === trip.id ? 'border-forest-600 bg-forest-50' : 'border-stone-200 hover:bg-stone-50'}`}
                      >
                        <span className="flex items-center justify-between gap-2 font-semibold text-stone-800">
                          <span>{trip.stops.length} stops · {formatDistance(trip.totalDistanceMeters)}</span>
                          <span className="text-xs">{trip.status}</span>
                        </span>
                        <span className="mt-1 block text-xs text-stone-500">
                          {trip.updatedAt ? new Date(trip.updatedAt).toLocaleString() : 'Trip'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="font-display text-lg font-bold text-stone-900">
                {activeTrip?.status === 'ACTIVE' ? 'Add accepted resources' : 'Accepted resources'}
              </h2>
              <p className="mt-1 text-xs text-stone-500">Only accepted requests with confirmed, verified locations can be routed.</p>
              {selectableResources.length === 0 ? (
                <p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">No accepted resources with usable pickup locations are available.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {selectableResources.map((resource) => {
                    const alreadyInTrip = activeTrip?.stops.some(
                      (stop) => stop.resourceId === resource.resourceId
                    ) ?? false;
                    return (
                      <li key={resource.resourceId}>
                        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${alreadyInTrip ? 'border-forest-200 bg-forest-50' : 'border-stone-200'}`}>
                          <input
                            type="checkbox"
                            checked={alreadyInTrip || selectedIds.includes(resource.resourceId)}
                            disabled={alreadyInTrip || activeTrip?.status !== 'ACTIVE' && !!activeTrip}
                            onChange={() => toggleResource(resource.resourceId)}
                            className="mt-1"
                          />
                          <span className="min-w-0 text-sm">
                            <strong className="block text-stone-800">{resource.title}</strong>
                            <span className="block text-stone-600">{resource.category} · {resource.quantity} {resource.unit}</span>
                            <span className="block truncate text-xs text-stone-500">{resource.address}</span>
                            {resource.availableFrom && resource.availableUntil && (
                              <span className="mt-1 block text-xs text-stone-500">
                                Pickup window: {new Date(resource.availableFrom).toLocaleString()} – {new Date(resource.availableUntil).toLocaleString()}
                              </span>
                            )}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                  {resources.filter((resource) => resource.unavailableReason).map((resource) => (
                    <li key={resource.resourceId} className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                      {resource.title}: {resource.unavailableReason}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="space-y-5">
            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-stone-900">Trip settings</h2>
              <form onSubmit={(event) => void saveRoute(event)} className="mt-4 space-y-5">
                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800">
                    <MapPinned size={16} /> Starting location
                  </h3>
                  <p className="mb-2 text-xs text-stone-500">This Spark-compatible planner keeps coordinates in your private trip and estimates straight-line distances locally. It does not provide turn-by-turn road directions or driving-time estimates.</p>
                  <LazyLocationMap value={startingLocation} onChange={setStartingLocation} height="300px" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Departure time"
                    type="datetime-local"
                    value={departureTime}
                    onChange={(event) => setDepartureTime(event.target.value)}
                    required
                  />
                  <Input
                    label="Pickup time per stop (minutes)"
                    type="number"
                    min="0"
                    max="240"
                    value={stopServiceMinutes}
                    onChange={(event) => setStopServiceMinutes(event.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-stone-700">
                  <input type="checkbox" checked={returnToStart} onChange={(event) => setReturnToStart(event.target.checked)} />
                  Return to the starting point
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Vehicle capacity (optional)"
                    type="number"
                    min="0.01"
                    step="any"
                    value={vehicleCapacity}
                    onChange={(event) => setVehicleCapacity(event.target.value)}
                    placeholder="Not specified"
                  />
                  <div>
                    <label htmlFor="pickup-capacity-unit" className="mb-1 block text-sm font-medium text-stone-700">Capacity unit</label>
                    <select
                      id="pickup-capacity-unit"
                      value={vehicleCapacityUnit}
                      onChange={(event) => setVehicleCapacityUnit(event.target.value)}
                      disabled={!vehicleCapacity.trim()}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm"
                    >
                      {['kg', 'grams', 'litres', 'pieces', 'units'].map((unit) => <option key={unit}>{unit}</option>)}
                    </select>
                  </div>
                </div>
                <Button type="submit" disabled={saving || loading || (!!activeTrip && activeTrip.status !== 'ACTIVE')} className="bg-forest-700 text-white hover:bg-forest-800">
                  {saving ? <><RefreshCw size={16} className="animate-spin" /> Planning trip…</> : <><Route size={16} /> {activeTrip ? 'Recalculate / add stops' : 'Plan and save trip'}</>}
                </Button>
              </form>
            </Card>

            {activeTrip && (
              <>
                <Card className="p-5 sm:p-6">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-stone-900">Saved approximate route</h2>
                      <p className="mt-1 text-sm text-stone-600">
                        {formatDistance(activeTrip.totalDistanceMeters)} straight-line estimate · about {formatDuration(activeTrip.totalDurationSeconds)} including pickup stops
                      </p>
                    </div>
                    <span className="rounded-full bg-forest-100 px-3 py-1 text-xs font-semibold text-forest-900">{activeTrip.status}</span>
                  </div>
                  {!!activeTrip.constraintIssues.length && (
                    <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                      <p className="flex items-center gap-2 font-semibold"><CircleAlert size={17} /> Route constraints need attention</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {activeTrip.constraintIssues.map((issue) => <li key={issue}>{issue}</li>)}
                      </ul>
                    </div>
                  )}
                  <Suspense fallback={<div className="h-[420px] animate-pulse rounded-xl bg-stone-100" aria-label="Loading route map" />}>
                    <PickupRouteMap trip={activeTrip} />
                  </Suspense>
                  <p className="mt-2 text-xs text-amber-800">
                    This is a straight-line planning estimate, not road distance or navigation. Actual driving distance and arrival times will differ.
                    Stop status changes are private trip notes; they do not update the resource listing, complete the exchange, release a match, or change analytics.
                  </p>
                </Card>

                <Card className="p-5">
                  <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-stone-900">
                    <PackageCheck size={19} /> Ordered stops
                  </h2>
                  <ol className="space-y-4">
                    {activeTrip.stops.map((stop) => (
                      <li key={stop.resourceId} className="rounded-xl border border-stone-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900">{stop.stopNumber}. {stop.title}</p>
                            <p className="mt-1 text-sm text-stone-700">{stop.category} · {stop.quantity} {stop.unit}</p>
                            <p className="text-sm text-stone-600">{stop.address}</p>
                            <p className="mt-1 text-xs text-stone-500">Estimated arrival: {new Date(stop.estimatedArrival).toLocaleString()}</p>
                            {stop.statusUpdatedAt && (
                              <p className="text-xs text-stone-500">Stop status updated: {new Date(stop.statusUpdatedAt).toLocaleString()}</p>
                            )}
                            {stop.availableFrom && stop.availableUntil && (
                              <p className="text-xs text-stone-500">Pickup window: {new Date(stop.availableFrom).toLocaleString()} – {new Date(stop.availableUntil).toLocaleString()}</p>
                            )}
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[stop.status]}`}>{stop.status}</span>
                        </div>
                        {stop.statusHistory && stop.statusHistory.length > 0 && (
                          <details className="mt-3 text-xs text-stone-600">
                            <summary className="cursor-pointer font-medium">Stop status history</summary>
                            <ul className="mt-2 space-y-1">
                              {stop.statusHistory.map((entry, index) => (
                                <li key={`${entry.at}-${index}`}>{entry.status} · {new Date(entry.at).toLocaleString()}</li>
                              ))}
                            </ul>
                          </details>
                        )}
                        {activeTrip.status === 'ACTIVE' && !['COLLECTED', 'SKIPPED'].includes(stop.status) && (
                          <div className="mt-4 space-y-3 border-t border-stone-100 pt-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Input
                                label="Rescheduled from"
                                type="datetime-local"
                                value={rescheduleFrom[stop.resourceId] ?? toLocalDateTime(stop.availableFrom ?? activeTrip.departureTime)}
                                onChange={(event) => setRescheduleFrom((current) => ({ ...current, [stop.resourceId]: event.target.value }))}
                              />
                              <Input
                                label="Rescheduled until"
                                type="datetime-local"
                                value={rescheduleUntil[stop.resourceId] ?? toLocalDateTime(stop.availableUntil ?? activeTrip.departureTime)}
                                onChange={(event) => setRescheduleUntil((current) => ({ ...current, [stop.resourceId]: event.target.value }))}
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                disabled={updatingStop !== null}
                                onClick={() => void changeStop(stop.resourceId, 'COLLECTED')}
                                className="bg-forest-700 text-white hover:bg-forest-800"
                              >
                                <Check size={15} /> {updatingStop === stop.resourceId ? 'Saving…' : 'Mark collected'}
                              </Button>
                              <Button
                                variant="outline"
                                disabled={updatingStop !== null}
                                onClick={() => void changeStop(stop.resourceId, 'SKIPPED')}
                                className="border-rose-300 text-rose-700"
                              >
                                <X size={15} /> Skip and cancel stop
                              </Button>
                              <Button
                                variant="outline"
                                disabled={updatingStop !== null}
                                onClick={() => void changeStop(stop.resourceId, 'RESCHEDULED')}
                              >
                                <RefreshCw size={15} /> Reschedule
                              </Button>
                              {stop.status === 'RESCHEDULED' && (
                                <Button
                                  variant="ghost"
                                  disabled={updatingStop !== null}
                                  onClick={() => void changeStop(stop.resourceId, 'PENDING')}
                                >
                                  Return to pending
                                </Button>
                              )}
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
