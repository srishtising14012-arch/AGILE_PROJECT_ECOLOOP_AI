import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Package, Send } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Card from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { buildActivityCalendarEvents, localDateKey, type ActivityCalendarEvent } from '@/lib/activityCalendar';
import { getProviderResources } from '@/lib/resourceService';
import { getResourceInterestRequestsForProvider, getResourceInterestRequestsForReceiver } from '@/lib/requestService';
import type { Resource, ResourceInterestRequest } from '@/lib/types';
import { hasRole } from '@/lib/roles';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export default function ActivityCalendarPage() {
  const { user, profile } = useAuth();
  const location = useLocation();
  const [resources, setResources] = useState<Resource[]>([]);
  const [requests, setRequests] = useState<ResourceInterestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [visibleMonth, setVisibleMonth] = useState(() => monthStart(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => localDateKey(new Date()));

  useEffect(() => {
    if (!user || !profile) return;
    let active = true;
    setLoading(true);
    setResources([]);
    setRequests([]);
    const requests: Promise<void>[] = [];
    const loadErrors: string[] = [];

    if (hasRole(profile, 'provider')) {
      requests.push(Promise.all([
        getProviderResources(user.id),
        getResourceInterestRequestsForProvider(user.id),
      ]).then(([items, incomingRequests]) => {
        if (active) {
          setResources(items);
          setRequests((current) => [...current, ...incomingRequests]);
        }
      }).catch((reason: unknown) => {
        loadErrors.push(reason instanceof Error ? reason.message : 'Could not load your lister activity.');
      }));
    }

    if (hasRole(profile, 'receiver')) {
      requests.push(
        getResourceInterestRequestsForReceiver(user.id)
          .then((items) => {
            if (active) setRequests((current) => [...current, ...items]);
          })
          .catch((reason: unknown) => {
            loadErrors.push(reason instanceof Error ? reason.message : 'Could not load your seeker activity.');
          })
      );
    }

    void Promise.all(requests).finally(() => {
      if (active) {
        setErrors(loadErrors);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [profile, user]);

  const events = useMemo(
    () => buildActivityCalendarEvents(resources, requests, user?.id ?? ''),
    [resources, requests, user?.id]
  );
  const eventsByDay = useMemo(() => {
    const grouped = new Map<string, ActivityCalendarEvent[]>();
    events.forEach((event) => {
      const key = localDateKey(event.date);
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    });
    return grouped;
  }, [events]);

  const firstWeekday = monthStart(visibleMonth).getDay();
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const calendarDays = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (calendarDays.length % 7 !== 0) calendarDays.push(null);
  const selectedEvents = eventsByDay.get(selectedDate) ?? [];

  const showDate = (day: number) => {
    const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
    setSelectedDate(localDateKey(date));
  };

  const moveMonth = (amount: number) => {
    const nextMonth = shiftMonth(visibleMonth, amount);
    setVisibleMonth(nextMonth);
    setSelectedDate(localDateKey(nextMonth));
  };
  const requestedBackPath = (location.state as { from?: unknown } | null)?.from;
  const fallbackBackPath = hasRole(profile, 'provider') ? '/provider/dashboard' : '/receiver/dashboard';
  const backPath = requestedBackPath === '/receiver/dashboard' && hasRole(profile, 'receiver')
    ? '/receiver/dashboard'
    : requestedBackPath === '/provider/dashboard' && hasRole(profile, 'provider')
      ? '/provider/dashboard'
      : fallbackBackPath;

  return (
    <div className="flex min-h-screen flex-col bg-white text-stone-900 mesh-pattern">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            to={backPath}
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-textSecondary transition hover:text-glowPink"
          >
            <ArrowLeft size={17} /> Back to dashboard
          </Link>

          <div className="mb-6">
            <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-glowPink">
              <CalendarDays size={17} /> EcoLoop activity
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Activity Calendar</h1>
            <p className="mt-2 max-w-2xl text-textSecondary">
              Review your resource listings and incoming or sent resource requests by date.
            </p>
          </div>

          {errors.length > 0 && (
            <div className="mb-5 rounded-xl border border-red-500/50 bg-red-950/30 p-4 text-sm text-red-200" role="alert">
              <p className="font-semibold">Some calendar activity could not be loaded.</p>
              {errors.map((message) => <p key={message} className="mt-1">{message}</p>)}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
            <Card className="p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">
                  {visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => moveMonth(-1)}
                    className="rounded-lg border border-primaryPink/50 p-2 text-textSecondary hover:bg-deepPink hover:text-white"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => moveMonth(1)}
                    className="rounded-lg border border-primaryPink/50 p-2 text-textSecondary hover:bg-deepPink hover:text-white"
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {weekdays.map((day) => (
                  <div key={day} className="py-2 text-xs font-bold uppercase tracking-wide text-textSecondary">{day}</div>
                ))}
                {calendarDays.map((day, index) => {
                  if (day === null) return <div key={`blank-${index}`} className="min-h-14 sm:min-h-16" />;
                  const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
                  const key = localDateKey(date);
                  const hasEvents = (eventsByDay.get(key)?.length ?? 0) > 0;
                  const selected = selectedDate === key;
                  const today = localDateKey(new Date()) === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => showDate(day)}
                      aria-pressed={selected}
                      aria-label={`${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}${hasEvents ? `, ${eventsByDay.get(key)?.length} activities` : ''}`}
                      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border text-sm transition sm:min-h-16 ${
                        selected
                          ? 'border-primaryPink bg-primaryPink font-bold text-white shadow-[0_0_14px_rgba(130,25,58,0.4)]'
                          : today
                            ? 'border-primaryPink/70 text-white'
                            : 'border-transparent text-textSecondary hover:border-primaryPink/40 hover:bg-deepPink'
                      }`}
                    >
                      <span>{day}</span>
                      {hasEvents && <span className={`h-1.5 w-1.5 rounded-full ${selected ? 'bg-white' : 'bg-glowPink'}`} />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-primaryPink/20 pt-4 text-xs text-textSecondary">
                <span className="inline-flex items-center gap-2"><Package size={14} className="text-glowPink" /> Resource listings</span>
                <span className="inline-flex items-center gap-2"><Send size={14} className="text-glowPink" /> Resource requests</span>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold">
                {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, {
                  weekday: 'long', month: 'long', day: 'numeric',
                })}
              </h2>
              {loading ? (
                <p className="mt-4 text-sm text-textSecondary" role="status">Loading your activity…</p>
              ) : selectedEvents.length === 0 ? (
                <div className="mt-5 rounded-xl border border-primaryPink/20 bg-surface p-5 text-center">
                  <CalendarDays className="mx-auto text-glowPink" size={26} />
                  <p className="mt-3 text-sm font-semibold">No activity for this day</p>
                  <p className="mt-1 text-xs text-textSecondary">Choose another date or browse your EcoLoop activity.</p>
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {selectedEvents.map((event) => (
                    <li key={event.id} className="rounded-xl border border-primaryPink/30 bg-surface p-4">
                      <div className="flex items-start gap-3">
                        {event.type === 'listing'
                          ? <Package className="mt-0.5 shrink-0 text-glowPink" size={18} />
                          : <Send className="mt-0.5 shrink-0 text-glowPink" size={18} />}
                        <div>
                          <p className="text-sm font-semibold">{event.title}</p>
                          <p className="mt-1 text-xs capitalize text-textSecondary">{event.details}</p>
                          <p className="mt-2 text-xs text-textSecondary">
                            {event.date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {!loading && events.length === 0 && errors.length === 0 && (
                <p className="mt-5 text-center text-xs text-textSecondary">
                  Your listings and resource requests will appear here as you use EcoLoop.
                </p>
              )}
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
