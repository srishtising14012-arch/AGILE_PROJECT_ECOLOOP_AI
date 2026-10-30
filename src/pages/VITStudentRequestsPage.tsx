import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  LoaderCircle,
  Mail,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import {
  activateVITCampusMembership,
  getProviderVITCampusInterestRequests,
  updateVITCampusInterestRequest,
  type VITCampusInterestRequest,
} from '@/lib/vitCampusService';

const VIT_PICKUP_HUBS = [
  'Foodys / Main Gazebo (Central Campus)',
  'Silver Jubilee Tower (SJT) Ground Floor',
  'Central Library Lawn & Foyer',
  'Technology Tower (TT) Foyer',
  'Men’s Hostel Main Gate Security',
  'Ladies’ Hostel Main Gate Security',
  'Custom Location',
];

const fieldClass =
  'w-full rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-3 text-sm font-semibold text-[#0F172A] shadow-sm outline-none transition placeholder:text-stone-400 hover:border-[#88BDF2] focus:border-[#88BDF2] focus:ring-2 focus:ring-[#88BDF2]/30';

export default function VITStudentRequestsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState<VITCampusInterestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [memberReady, setMemberReady] = useState(false);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'COMPLETED'>('ALL');

  // Approval modal state
  const [approvingRequest, setApprovingRequest] = useState<VITCampusInterestRequest | null>(null);
  const [pickupTime, setPickupTime] = useState('');
  const [pickupLocation, setPickupLocation] = useState(VIT_PICKUP_HUBS[0]);
  const [customPickupLocation, setCustomPickupLocation] = useState('');
  const [pickupNotes, setPickupNotes] = useState('');
  const [submittingApproval, setSubmittingApproval] = useState(false);

  const fetchRequests = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await getProviderVITCampusInterestRequests(user.id);
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load student requests.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        await activateVITCampusMembership();
        if (active) {
          setMemberReady(true);
          await fetchRequests();
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to verify campus access.');
          setLoading(false);
        }
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [fetchRequests]);

  const pendingCount = requests.filter((r) => !r.status || r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const completedCount = requests.filter((r) => r.status === 'COMPLETED').length;

  const filteredRequests = requests.filter((req) => {
    if (filter === 'PENDING') return !req.status || req.status === 'PENDING';
    if (filter === 'APPROVED') return req.status === 'APPROVED';
    if (filter === 'COMPLETED') return req.status === 'COMPLETED';
    return true;
  });

  const handleOpenApproveModal = (req: VITCampusInterestRequest) => {
    setApprovingRequest(req);
    setPickupTime(req.pickupTime || '');
    if (req.pickupLocation && !VIT_PICKUP_HUBS.includes(req.pickupLocation)) {
      setPickupLocation('Custom Location');
      setCustomPickupLocation(req.pickupLocation);
    } else {
      setPickupLocation(req.pickupLocation || VIT_PICKUP_HUBS[0]);
      setCustomPickupLocation('');
    }
    setPickupNotes(req.pickupNotes || '');
    setActionError('');
  };

  const handleConfirmApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingRequest) return;
    setActionError('');
    setActionSuccess('');

    const resolvedLocation =
      pickupLocation === 'Custom Location' ? customPickupLocation.trim() : pickupLocation.trim();

    if (!pickupTime.trim()) {
      setActionError('Please specify when the student should pick up the item.');
      return;
    }
    if (!resolvedLocation) {
      setActionError('Please specify a pickup location on campus.');
      return;
    }

    setSubmittingApproval(true);
    try {
      await updateVITCampusInterestRequest(approvingRequest.id, {
        status: 'APPROVED',
        pickupTime: pickupTime.trim(),
        pickupLocation: resolvedLocation,
        pickupNotes: pickupNotes.trim(),
      });
      setActionSuccess(`Request for "${approvingRequest.itemTitle}" approved! Pickup details saved.`);
      setApprovingRequest(null);
      await fetchRequests();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not approve request.');
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleMarkCompleted = async (req: VITCampusInterestRequest) => {
    if (!confirm(`Mark "${req.itemTitle}" as handed over to ${req.requesterEmail}?`)) return;
    setActionError('');
    setActionSuccess('');
    try {
      await updateVITCampusInterestRequest(req.id, {
        status: 'COMPLETED',
      });
      setActionSuccess(`"${req.itemTitle}" marked as completed / handed over!`);
      await fetchRequests();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update request.');
    }
  };

  const handleDeclineRequest = async (req: VITCampusInterestRequest) => {
    if (!confirm(`Are you sure you want to decline this request for "${req.itemTitle}"?`)) return;
    setActionError('');
    setActionSuccess('');
    try {
      await updateVITCampusInterestRequest(req.id, {
        status: 'DECLINED',
      });
      setActionSuccess(`Request for "${req.itemTitle}" was declined.`);
      await fetchRequests();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not decline request.');
    }
  };

  const getPickupEmailLink = (req: VITCampusInterestRequest) => {
    const subject = `[EcoLoop VIT] Pickup Scheduled: ${req.itemTitle}`;
    const body = `Hi,\n\nYour request for "${req.itemTitle}" has been approved!\n\nHere are the details for pickup:\n📅 When to pick: ${req.pickupTime || 'As coordinated'}\n📍 Pickup Spot: ${req.pickupLocation || 'Campus Hub'}\n${req.pickupNotes ? `📝 Note: ${req.pickupNotes}\n` : ''}\nPlease let me know if this timing works for you.\n\nBest,\nVIT Lister`;
    return `mailto:${encodeURIComponent(req.requesterEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="min-h-screen bg-white mesh-pattern text-stone-900">
      <Navbar />

      <main className="w-full px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Top Header: Back link at top-left, Hanging switcher badges at top-right */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/vit/provider"
            className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-stone-900 transition group py-1"
          >
            <ArrowLeft size={16} className="text-[#2D72C4] transition-transform group-hover:-translate-x-1" />
            <span>Back to Lister Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#88BDF2] border border-[#88BDF2] px-3.5 py-1.5 text-xs font-extrabold text-[#0F172A] shadow-md">
              <Package size={14} />
              <span>Campus Lister · Student Requests</span>
            </div>
            <Link
              to="/vit/receiver"
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 shadow-md hover:bg-[#F0F7FD] hover:border-[#88BDF2] hover:text-stone-900 transition"
              title="Switch to Seeker workspace"
            >
              <Search size={14} className="text-[#2D72C4]" />
              <span>Switch to Seeker</span>
            </Link>
          </div>
        </div>

        {/* Global Errors */}
        {error && <Alert type="error" message={error} />}

        {/* Loading state */}
        {!memberReady && loading && (
          <div className="glass-panel flex min-h-[320px] flex-col items-center justify-center rounded-3xl border border-[#88BDF2]/30 bg-white p-8 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#88BDF2] mb-3" />
            <p className="text-sm font-semibold text-stone-900">Verifying VIT campus access…</p>
            <p className="text-xs text-stone-500 mt-1">Connecting student request data</p>
          </div>
        )}

        {/* Not activated state */}
        {!memberReady && !loading && (
          <div className="glass-panel flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-[#88BDF2]/40 bg-white p-8 text-center">
            <ShieldCheck size={44} className="text-[#2D72C4] mb-3" />
            <h2 className="font-display text-2xl font-bold text-stone-900">Campus access not activated</h2>
            <p className="mt-2 max-w-lg text-sm text-stone-600">
              {error || 'Sign in with a verified @vitstudent.ac.in account to view student requests.'}
            </p>
            <div className="mt-5 flex gap-3">
              <Link to="/vit/access">
                <Button size="sm">Go to student sign in</Button>
              </Link>
              <Link to="/vit/provider">
                <Button variant="outline" size="sm">Return to Lister Dashboard</Button>
              </Link>
            </div>
          </div>
        )}

        {/* Member Ready Content */}
        {memberReady && (
          <section className="space-y-5">
            {/* Header & Refresh */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                  Student Requests & Pickups
                </h1>
                <p className="mt-1 text-sm text-stone-600">
                  Review students interested in your campus listings, approve requests, and set safe pickup times and locations.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchRequests()}
                  className="text-xs font-bold"
                >
                  <RefreshCw size={14} /> Refresh Requests
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/vit/provider/list')}
                  className="bg-[#2D72C4] hover:bg-[#1E4E8C] text-white font-bold text-xs shadow-sm"
                >
                  + Post New Listing
                </Button>
              </div>
            </div>

            {/* Feedback Alerts */}
            {actionSuccess && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 text-xs text-emerald-800 font-semibold flex items-center justify-between shadow-sm animate-fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionSuccess('')}
                  className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            {actionError && (
              <div className="rounded-2xl bg-red-50 border border-red-300 p-3.5 text-xs text-red-800 font-semibold flex items-center justify-between shadow-sm animate-fade-in">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-600 shrink-0" />
                  <span>{actionError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionError('')}
                  className="text-red-700 hover:text-red-900 text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  filter === 'ALL'
                    ? 'bg-[#2D72C4] text-white shadow-sm'
                    : 'bg-white border border-[#88BDF2]/40 text-stone-700 hover:bg-[#F0F7FD]'
                }`}
              >
                All Requests ({requests.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('PENDING')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                  filter === 'PENDING'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-white border border-amber-300 text-amber-800 hover:bg-amber-50'
                }`}
              >
                <Clock size={13} /> Pending Review ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('APPROVED')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                  filter === 'APPROVED'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 size={13} /> Scheduled Pickups ({approvedCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('COMPLETED')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                  filter === 'COMPLETED'
                    ? 'bg-[#1E4E8C] text-white shadow-sm'
                    : 'bg-white border border-[#88BDF2]/40 text-stone-700 hover:bg-[#F0F7FD]'
                }`}
              >
                <Check size={13} /> Completed ({completedCount})
              </button>
            </div>

            {/* Loading / Empty / Content */}
            {loading ? (
              <div className="flex min-h-48 items-center justify-center text-stone-500 text-sm">
                Loading student requests…
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="glass-panel rounded-3xl border-2 border-dashed border-[#88BDF2]/40 bg-white px-6 py-14 text-center shadow-sm">
                <Mail className="mx-auto text-[#2D72C4]" size={36} />
                <h3 className="mt-3 font-display text-lg font-bold text-stone-900">
                  {filter === 'ALL'
                    ? 'No student requests yet'
                    : `No ${filter.toLowerCase()} requests`}
                </h3>
                <p className="mt-1 text-sm text-stone-600 max-w-md mx-auto">
                  {filter === 'ALL'
                    ? 'When verified VIT students express interest in your campus listings, their requests will appear here so you can coordinate handover.'
                    : 'Try selecting a different filter above.'}
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <Link to="/vit/provider">
                    <Button variant="outline" size="sm">
                      View My Listings
                    </Button>
                  </Link>
                  <Button size="sm" onClick={() => navigate('/vit/provider/list')}>
                    + Create a New Listing
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((request) => {
                  const isApproved = request.status === 'APPROVED';
                  const isCompleted = request.status === 'COMPLETED';
                  const isDeclined = request.status === 'DECLINED';
                  const isPending = !request.status || request.status === 'PENDING';

                  return (
                    <Card
                      key={request.id}
                      className={`p-6 border-2 transition-all ${
                        isApproved
                          ? 'border-emerald-300 bg-white shadow-sm ring-1 ring-emerald-300/40'
                          : isCompleted
                          ? 'border-[#88BDF2]/40 bg-[#F8FAFC]'
                          : isDeclined
                          ? 'border-stone-200 bg-stone-50/80 opacity-80'
                          : 'border-[#88BDF2]/40 bg-white shadow-sm hover:border-[#88BDF2]'
                      }`}
                    >
                      <div className="space-y-4">
                        {/* Top Header Row */}
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="rounded-full bg-[#E1EFFB] border border-[#88BDF2]/40 px-2.5 py-0.5 text-xs font-bold text-[#1E4E8C]">
                                {request.category} · {request.exchangeType}
                              </span>

                              {/* Status Badge */}
                              {isPending && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                                  <Clock size={12} className="animate-pulse" /> Pending Review
                                </span>
                              )}
                              {isApproved && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                                  <CheckCircle2 size={12} /> Approved · Scheduled for Pickup
                                </span>
                              )}
                              {isCompleted && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-300 px-2.5 py-0.5 text-xs font-bold text-[#1E4E8C]">
                                  <CheckCircle2 size={12} /> Completed / Handed Over
                                </span>
                              )}
                              {isDeclined && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-300 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                                  <XCircle size={12} /> Declined
                                </span>
                              )}
                            </div>

                            <h3 className="font-display text-xl font-bold text-stone-900">
                              {request.itemTitle}
                            </h3>

                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                              <span className="font-medium text-stone-500">Student requester:</span>
                              <a
                                href={getPickupEmailLink(request)}
                                className="inline-flex items-center gap-1.5 font-bold text-[#1E4E8C] hover:underline bg-[#F0F7FD] border border-[#88BDF2]/30 px-2.5 py-1 rounded-lg"
                                title="Click to draft pickup coordination email"
                              >
                                <Mail size={13} className="text-[#2D72C4]" /> {request.requesterEmail}
                              </a>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-medium text-stone-500 flex items-center gap-1 justify-end">
                              <Calendar size={13} className="text-stone-400" />
                              {request.createdAt ? new Date(request.createdAt).toLocaleString() : 'Recently'}
                            </span>
                          </div>
                        </div>

                        {/* Pickup Details Box (Shown when Approved or Completed) */}
                        {(isApproved || isCompleted) && (request.pickupTime || request.pickupLocation) && (
                          <div className="rounded-2xl border-2 border-[#88BDF2]/40 bg-[#F0F7FD]/80 p-4 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#1E4E8C] flex items-center gap-1.5">
                                <MapPin size={14} className="text-[#2D72C4]" /> Scheduled Pickup Details
                              </span>
                              {isApproved && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenApproveModal(request)}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2D72C4] hover:underline"
                                >
                                  <Edit3 size={12} /> Edit Details
                                </button>
                              )}
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                              <div className="rounded-xl bg-white p-3 border border-[#88BDF2]/30 shadow-xs">
                                <span className="block font-bold text-stone-500 mb-0.5">📅 When to Pick:</span>
                                <span className="font-bold text-stone-900 text-sm">
                                  {request.pickupTime || 'To be coordinated'}
                                </span>
                              </div>
                              <div className="rounded-xl bg-white p-3 border border-[#88BDF2]/30 shadow-xs">
                                <span className="block font-bold text-stone-500 mb-0.5">📍 Campus Pickup Spot:</span>
                                <span className="font-bold text-stone-900 text-sm">
                                  {request.pickupLocation || 'Campus Hub'}
                                </span>
                              </div>
                            </div>

                            {request.pickupNotes && (
                              <div className="rounded-xl bg-white p-3 border border-[#88BDF2]/30 text-xs shadow-xs">
                                <span className="block font-bold text-stone-500 mb-0.5">📝 Instructions & Notes:</span>
                                <p className="text-stone-700 whitespace-pre-wrap">{request.pickupNotes}</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Action Buttons Row */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#88BDF2]/20">
                          {isPending && (
                            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                              <Button
                                size="sm"
                                onClick={() => handleOpenApproveModal(request)}
                                className="bg-[#2D72C4] hover:bg-[#1E4E8C] text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                              >
                                <CheckCircle2 size={15} /> Approve Request & Set Pickup
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void handleDeclineRequest(request)}
                                className="border-stone-300 text-stone-700 hover:bg-stone-100 text-xs font-semibold"
                              >
                                Decline
                              </Button>
                            </div>
                          )}

                          {isApproved && (
                            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                              <a
                                href={getPickupEmailLink(request)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D72C4] hover:bg-[#1E4E8C] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition"
                              >
                                <Send size={13} /> Email Seeker Pickup Details
                              </a>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void handleMarkCompleted(request)}
                                className="border-emerald-400 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1"
                              >
                                <Check size={14} className="text-emerald-600" /> Mark as Handed Over
                              </Button>
                            </div>
                          )}

                          {isCompleted && (
                            <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                              <CheckCircle2 size={15} /> Item successfully handed over on campus
                            </div>
                          )}

                          {isDeclined && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-stone-500">Request declined.</span>
                              <button
                                type="button"
                                onClick={() => handleOpenApproveModal(request)}
                                className="text-xs font-bold text-[#2D72C4] hover:underline"
                              >
                                Reconsider & Approve
                              </button>
                            </div>
                          )}

                          {/* Direct email helper link on right */}
                          <a
                            href={`mailto:${encodeURIComponent(request.requesterEmail)}?subject=${encodeURIComponent(`[EcoLoop] Regarding ${request.itemTitle}`)}`}
                            className="text-xs font-semibold text-[#1E4E8C] hover:underline flex items-center gap-1 ml-auto"
                          >
                            <Mail size={13} /> Open Email
                          </a>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* APPROVE REQUEST & SCHEDULE PICKUP MODAL */}
        {approvingRequest && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="approve-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => {
              if (!submittingApproval) setApprovingRequest(null);
            }}
          >
            <div
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-[#88BDF2]/50 bg-white p-6 sm:p-8 shadow-2xl text-stone-900"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={submittingApproval}
                onClick={() => setApprovingRequest(null)}
                aria-label="Close dialog"
                className="absolute right-5 top-5 rounded-full p-2 text-stone-400 hover:bg-[#F0F7FD] hover:text-stone-800 transition"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-2.5 text-[#2D72C4] mb-2">
                <CheckCircle2 size={24} />
                <span className="text-xs font-bold uppercase tracking-wider">Campus Pickup Handover</span>
              </div>

              <h3 id="approve-modal-title" className="font-display text-xl font-bold text-stone-900">
                Approve Request & Schedule Pickup
              </h3>
              <p className="mt-1 text-xs text-stone-600">
                Set the handover details for <strong className="text-stone-900">{approvingRequest.itemTitle}</strong> requested by <strong className="text-[#1E4E8C]">{approvingRequest.requesterEmail}</strong>.
              </p>

              {actionError && (
                <div className="mt-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-semibold flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              <form onSubmit={handleConfirmApproval} className="mt-5 space-y-4">
                {/* Field 1: When to Pick */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">
                    📅 When to pick (Date & Time) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g. Tomorrow 5:30 PM or Wednesday 4:00 PM"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className={fieldClass}
                  />
                </div>

                {/* Field 2: Pickup Spot / Location */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">
                    📍 Pickup Spot / Campus Location <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className={fieldClass}
                  >
                    {VIT_PICKUP_HUBS.map((hub) => (
                      <option key={hub} value={hub} className="bg-white text-[#0F172A] font-semibold py-1.5">
                        {hub}
                      </option>
                    ))}
                  </select>

                  {pickupLocation === 'Custom Location' && (
                    <input
                      type="text"
                      required
                      maxLength={200}
                      placeholder="e.g. Near TT Nescafe Kiosk / PRP Block Ground Floor"
                      value={customPickupLocation}
                      onChange={(e) => setCustomPickupLocation(e.target.value)}
                      className={`mt-2 ${fieldClass}`}
                    />
                  )}
                  <p className="text-[11px] text-stone-500">
                    For safety, please choose public campus spots (Gazebo, SJT, TT, Library). Never share room numbers.
                  </p>
                </div>

                {/* Field 3: Instructions & Notes */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">
                    📝 Instructions / Notes for Seeker <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder="e.g. Please bring exact change. Call or email me when you arrive at the spot."
                    value={pickupNotes}
                    onChange={(e) => setPickupNotes(e.target.value)}
                    className={fieldClass}
                  />
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#88BDF2]/20 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={submittingApproval}
                    onClick={() => setApprovingRequest(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    loading={submittingApproval}
                    className="bg-[#2D72C4] hover:bg-[#1E4E8C] text-white font-bold shadow-md"
                  >
                    <CheckCircle2 size={16} /> Confirm & Approve Request
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
