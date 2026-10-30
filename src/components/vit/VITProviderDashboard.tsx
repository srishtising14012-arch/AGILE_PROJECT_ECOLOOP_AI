import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Box,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  ImagePlus,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  Package,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import {
  VIT_EXCHANGE_TYPES,
  VIT_HOSTEL_BLOCKS,
  VIT_ITEM_CATEGORIES,
  VIT_ITEM_CONDITIONS,
  type VITExchangeType,
  type VITHostelBlock,
} from '@/lib/vitCampus';
import {
  updateVITCampusInterestRequest,
  type CreateVITCampusItem,
  type VITCampusInterestRequest,
  type VITCampusItem,
} from '@/lib/vitCampusService';
import { compressImageFile } from '@/lib/imageUtils';

interface VITProviderDashboardProps {
  myItems: VITCampusItem[];
  interestRequests: VITCampusInterestRequest[];
  userId: string;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onCreateItem: (item: CreateVITCampusItem) => Promise<void>;
  onStatusChange: (item: VITCampusItem, status: 'ACTIVE' | 'REMOVED') => Promise<void>;
  onExtendExpiry: (item: VITCampusItem) => Promise<void>;
}

type ProviderSubTab = 'listings' | 'requests' | 'create' | 'guidelines';

const dateInput = (date: Date) => date.toISOString().slice(0, 10);
const fieldClass =
  'w-full rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-3 text-sm font-semibold text-[#0F172A] shadow-sm outline-none transition placeholder:text-stone-400 hover:border-[#88BDF2] focus:border-[#88BDF2] focus:ring-2 focus:ring-[#88BDF2]/30';

const VIT_PICKUP_HUBS = [
  'Foodys / Main Gazebo (Central Campus)',
  'Silver Jubilee Tower (SJT) Ground Floor',
  'Central Library Lawn & Foyer',
  'Technology Tower (TT) Foyer',
  'Men’s Hostel Main Gate Security',
  'Ladies’ Hostel Main Gate Security',
  'Custom Location',
];

export default function VITProviderDashboard({
  myItems,
  interestRequests,
  loading,
  onRefresh,
  onCreateItem,
  onStatusChange,
  onExtendExpiry,
}: VITProviderDashboardProps) {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState<ProviderSubTab>('listings');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'REMOVED'>('ALL');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);

  // Request Approval & Pickup state
  const [approvingRequest, setApprovingRequest] = useState<VITCampusInterestRequest | null>(null);
  const [pickupTime, setPickupTime] = useState('');
  const [pickupLocation, setPickupLocation] = useState(VIT_PICKUP_HUBS[0]);
  const [customPickupLocation, setCustomPickupLocation] = useState('');
  const [pickupNotes, setPickupNotes] = useState('');
  const [approvalSubmitting, setApprovalSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [requestFilter, setRequestFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'COMPLETED'>('ALL');

  // Form State
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    category: VIT_ITEM_CATEGORIES[0],
    condition: VIT_ITEM_CONDITIONS[2],
    quantity: '1',
    description: '',
    exchangeType: VIT_EXCHANGE_TYPES[0] as VITExchangeType,
    hostelBlock: VIT_HOSTEL_BLOCKS[0] as VITHostelBlock,
    availableFrom: dateInput(new Date()),
    availableUntil: dateInput(new Date(Date.now() + 14 * 86400000)),
    expiresAt: dateInput(new Date(Date.now() + 7 * 86400000)),
    price: '',
    borrowDays: '7',
    exchangeDetails: '',
    privateInstructions: '',
  });

  const activeCount = myItems.filter((i) => i.status === 'ACTIVE').length;
  const removedCount = myItems.filter((i) => i.status === 'REMOVED').length;

  const filteredListings = myItems.filter((item) => {
    if (statusFilter === 'ACTIVE') return item.status === 'ACTIVE';
    if (statusFilter === 'REMOVED') return item.status === 'REMOVED';
    return true;
  });

  const pendingRequestsCount = interestRequests.filter(
    (r) => !r.status || r.status === 'PENDING'
  ).length;
  const approvedRequestsCount = interestRequests.filter((r) => r.status === 'APPROVED').length;
  const completedRequestsCount = interestRequests.filter((r) => r.status === 'COMPLETED').length;

  const filteredRequests = interestRequests.filter((req) => {
    if (requestFilter === 'PENDING') return !req.status || req.status === 'PENDING';
    if (requestFilter === 'APPROVED') return req.status === 'APPROVED';
    if (requestFilter === 'COMPLETED') return req.status === 'COMPLETED';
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

    setApprovalSubmitting(true);
    try {
      await updateVITCampusInterestRequest(approvingRequest.id, {
        status: 'APPROVED',
        pickupTime: pickupTime.trim(),
        pickupLocation: resolvedLocation,
        pickupNotes: pickupNotes.trim(),
      });
      setActionSuccess(`Request for "${approvingRequest.itemTitle}" approved! Pickup details saved.`);
      setApprovingRequest(null);
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not approve request.');
    } finally {
      setApprovalSubmitting(false);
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
      await onRefresh();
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
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not decline request.');
    }
  };

  const getPickupEmailLink = (req: VITCampusInterestRequest) => {
    const subject = `[EcoLoop VIT] Pickup Scheduled: ${req.itemTitle}`;
    const body = `Hi,\n\nYour request for "${req.itemTitle}" has been approved!\n\nHere are the details for pickup:\n📅 When to pick: ${req.pickupTime || 'As coordinated'}\n📍 Pickup Spot: ${req.pickupLocation || 'Campus Hub'}\n${req.pickupNotes ? `📝 Note: ${req.pickupNotes}\n` : ''}\nPlease let me know if this timing works for you.\n\nBest,\nVIT Lister`;
    return `mailto:${encodeURIComponent(req.requesterEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const updateForm = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleImage = async (file?: File) => {
    if (!file) return;
    setFormError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
      setFormError('Choose a JPEG, PNG, or WebP image no larger than 5 MB.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 900, 0.65);
      if (compressed.length > 700_000) {
        setFormError('This image is still too large after compression. Choose a smaller image.');
        return;
      }
      setImageDataUrl(compressed);
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not process the image.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await onCreateItem({
        ...form,
        quantity: Number(form.quantity),
        availableFrom: new Date(`${form.availableFrom}T00:00:00`),
        availableUntil: new Date(`${form.availableUntil}T23:59:59`),
        expiresAt: new Date(`${form.expiresAt}T23:59:59`),
        imageDataUrl,
        price: form.exchangeType === 'Sale' ? Number(form.price) : null,
        borrowDays: form.exchangeType === 'Borrow' ? Number(form.borrowDays) : null,
      });
      setImageDataUrl(null);
      setSubTab('listings');
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not publish item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Provider Workspace Action Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#88BDF2]/40 bg-white p-4 sm:p-5 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#E1EFFB] border border-[#88BDF2]/40 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#1E4E8C]">
          <Package size={14} className="text-[#2D72C4]" /> Campus Lister Workspace
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => navigate('/vit/provider/list')}
            className="font-bold shadow-lg bg-[#88BDF2] text-[#0F172A] hover:bg-[#6BAAEB]"
          >
            <Plus size={16} /> Post New Listing
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onRefresh()}
          >
            <RefreshCw size={15} /> Refresh
          </Button>
        </div>
      </div>

      {/* Provider Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5 border border-[#88BDF2]/30 bg-white shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Active Listings</p>
          <p className="mt-2 text-3xl font-extrabold text-[#2D72C4]">{activeCount}</p>
          <p className="mt-1 text-xs text-stone-500">Live in campus discovery</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-[#88BDF2]/30 bg-white shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Total Items Shared</p>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">{myItems.length}</p>
          <p className="mt-1 text-xs text-stone-500">All-time listings created</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-[#88BDF2]/30 bg-white shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Completed / Inactive</p>
          <p className="mt-2 text-3xl font-extrabold text-stone-500">{removedCount}</p>
          <p className="mt-1 text-xs text-stone-500">Removed or handed over</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-[#88BDF2]/30 bg-white shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
            <Sparkles size={15} /> Community Impact
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">{activeCount + removedCount}</p>
          <p className="mt-1 text-xs text-stone-500">Circular items kept on campus</p>
        </div>
      </div>

      {/* Sub Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#88BDF2]/25 pb-3">
        <div className="flex flex-wrap gap-2">
          {([
            ['listings', `My Listings (${myItems.length})`],
            ['requests', `Student Requests (${interestRequests.length})`],
            ['create', '+ List an Item'],
            ['guidelines', 'Lister Guidelines'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                if (key === 'create') {
                  navigate('/vit/provider/list');
                  return;
                }
                if (key === 'requests') {
                  navigate('/vit/provider/requests');
                  return;
                }
                setSubTab(key);
              }}
              className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                subTab === key
                  ? 'bg-[#88BDF2] text-[#0F172A] shadow-[0_2px_12px_rgba(136,189,242,0.4)] border border-[#88BDF2]'
                  : 'text-stone-600 hover:bg-[#F0F7FD] hover:text-stone-900 border border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {subTab === 'listings' && myItems.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-stone-500">Filter:</span>
            {(['ALL', 'ACTIVE', 'REMOVED'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  statusFilter === filter
                    ? 'bg-[#88BDF2] text-[#0F172A] font-bold'
                    : 'text-stone-600 hover:bg-[#F0F7FD]'
                }`}
              >
                {filter === 'ALL' ? 'All' : filter === 'ACTIVE' ? 'Active' : 'Removed'}
              </button>
            ))}
          </div>
        )}
      </div>

      {pendingRequestsCount > 0 && subTab === 'listings' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-900 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2 font-semibold">
            <Clock size={16} className="text-amber-600 animate-pulse shrink-0" />
            <span>You have <strong>{pendingRequestsCount}</strong> student request{pendingRequestsCount > 1 ? 's' : ''} awaiting review!</span>
          </div>
          <Button
            size="sm"
            onClick={() => navigate('/vit/provider/requests')}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs"
          >
            Review Student Requests →
          </Button>
        </div>
      )}

      {/* TAB 1: MY LISTINGS */}
      {subTab === 'listings' && (
        <>
          {loading ? (
            <div className="flex min-h-48 items-center justify-center text-stone-500">
              Loading your listings…
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="glass-panel rounded-3xl border-2 border-dashed border-[#88BDF2]/50 bg-white px-6 py-14 text-center shadow-sm">
              <Box className="mx-auto text-[#2D72C4]" size={36} />
              <h3 className="mt-3 font-display text-lg font-bold text-stone-900">
                {myItems.length === 0
                  ? 'You have not listed any items yet'
                  : 'No listings match this filter'}
              </h3>
              <p className="mt-1 text-sm text-stone-600">
                Post textbooks, lab coats, calculators, or hostel items to pass along.
              </p>
              <Button
                onClick={() => navigate('/vit/provider/list')}
                className="mt-4 bg-[#88BDF2] text-[#0F172A] font-extrabold hover:bg-[#6BAAEB] shadow-[0_4px_16px_rgba(136,189,242,0.4)] px-6 py-2.5 rounded-2xl"
              >
                <Plus size={16} /> Create your first listing
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredListings.map((item) => (
                <article
                  key={item.id}
                  className="glass-panel flex flex-col justify-between overflow-hidden rounded-3xl border border-[#88BDF2]/40 bg-white hover:border-[#88BDF2] hover:shadow-[0_8px_30px_rgba(136,189,242,0.2)] transition duration-200"
                >
                  <div>
                    {item.imageDataUrl ? (
                      <button
                        type="button"
                        onClick={() => setLightboxImage({ url: item.imageDataUrl!, title: item.title })}
                        className="group relative h-44 w-full overflow-hidden block text-left cursor-zoom-in"
                        title="Click to view full image"
                      >
                        <img src={item.imageDataUrl} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-bold">
                          <Eye size={16} />
                          <span>View Full Image</span>
                        </div>
                      </button>
                    ) : (
                      <div className="flex h-40 items-center justify-center bg-[#F0F7FD] border-b border-[#88BDF2]/30 text-[#2D72C4]">
                        <Box size={36} />
                      </div>
                    )}
                    <div className="p-5">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="rounded-full bg-[#E1EFFB] border border-[#88BDF2]/40 px-2.5 py-0.5 text-xs font-bold text-[#1E4E8C]">
                          {item.exchangeType}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            item.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/30'
                              : 'bg-stone-100 text-stone-500 border border-stone-200'
                          }`}
                        >
                          {item.status === 'ACTIVE' ? 'Active' : 'Removed'}
                        </span>
                        <span className="ml-auto text-xs font-semibold text-stone-500">
                          Block {item.hostelBlock}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold text-stone-900 line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-stone-600 line-clamp-2">{item.description}</p>

                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-stone-600">
                        <span className="rounded-md bg-[#F0F7FD] border border-[#88BDF2]/30 px-2 py-0.5 text-[#1E4E8C] font-semibold">{item.category}</span>
                        <span className="rounded-md bg-[#F0F7FD] border border-[#88BDF2]/30 px-2 py-0.5 text-stone-700">{item.condition}</span>
                        {item.price !== null && (
                          <span className="rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 font-bold text-emerald-700">
                            ₹{item.price}
                          </span>
                        )}
                        {item.borrowDays !== null && (
                          <span className="rounded-md bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 font-bold text-[#1E4E8C]">
                            {item.borrowDays}d borrow
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 text-xs text-stone-500">
                        <CalendarDays size={14} className="text-[#2D72C4]" />
                        <span>Expires {new Date(item.expiresAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#88BDF2]/20 bg-[#F8FAFC] p-4 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={item.status === 'ACTIVE' ? 'outline' : 'primary'}
                        size="sm"
                        onClick={() =>
                          void onStatusChange(item, item.status === 'ACTIVE' ? 'REMOVED' : 'ACTIVE')
                        }
                        className="text-xs flex-1"
                      >
                        {item.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}
                      </Button>

                      {item.status === 'ACTIVE' &&
                        Date.parse(item.expiresAt) < Date.now() + 7 * 86400_000 &&
                        Date.parse(item.availableUntil) > Date.now() && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void onExtendExpiry(item)}
                            className="text-xs"
                          >
                            Extend +7d
                          </Button>
                        )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: STUDENT INTERESTS */}
      {subTab === 'requests' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">Student Interests & Pickups</h2>
              <p className="mt-1 text-sm text-stone-600">
                Review students interested in your campus listings, approve requests, and set safe pickup times and locations.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onRefresh()}
              className="text-xs font-bold"
            >
              <RefreshCw size={14} /> Refresh Requests
            </Button>
          </div>

          {/* Feedback alerts */}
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

          {/* Status Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setRequestFilter('ALL')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                requestFilter === 'ALL'
                  ? 'bg-[#2D72C4] text-white shadow-sm'
                  : 'bg-white border border-[#88BDF2]/40 text-stone-700 hover:bg-[#F0F7FD]'
              }`}
            >
              All Requests ({interestRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setRequestFilter('PENDING')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                requestFilter === 'PENDING'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white border border-amber-300 text-amber-800 hover:bg-amber-50'
              }`}
            >
              <Clock size={13} /> Pending Review ({pendingRequestsCount})
            </button>
            <button
              type="button"
              onClick={() => setRequestFilter('APPROVED')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                requestFilter === 'APPROVED'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              <CheckCircle2 size={13} /> Scheduled Pickups ({approvedRequestsCount})
            </button>
            <button
              type="button"
              onClick={() => setRequestFilter('COMPLETED')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                requestFilter === 'COMPLETED'
                  ? 'bg-[#1E4E8C] text-white shadow-sm'
                  : 'bg-white border border-[#88BDF2]/40 text-stone-700 hover:bg-[#F0F7FD]'
              }`}
            >
              <Check size={13} /> Completed ({completedRequestsCount})
            </button>
          </div>

          {loading ? (
            <div className="flex min-h-40 items-center justify-center text-stone-500 text-sm">
              Loading student interests…
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="glass-panel rounded-3xl border-2 border-dashed border-[#88BDF2]/40 bg-white px-6 py-12 text-center shadow-sm">
              <Mail className="mx-auto text-[#2D72C4]" size={34} />
              <h3 className="mt-3 font-display text-lg font-bold text-stone-900">
                {requestFilter === 'ALL'
                  ? 'No student interests yet'
                  : `No ${requestFilter.toLowerCase()} requests`}
              </h3>
              <p className="mt-1 text-sm text-stone-600">
                {requestFilter === 'ALL'
                  ? 'Requests from verified students for your active listings will appear here.'
                  : 'Try selecting a different filter above.'}
              </p>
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

                          <h3 className="font-display text-lg font-bold text-stone-900">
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

      {/* TAB 2: POST LISTING FORM */}
      {subTab === 'create' && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border-2 border-[#88BDF2]/40 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(136,189,242,0.15)]"
        >
          <div className="flex items-center justify-between border-b border-[#88BDF2]/20 pb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-stone-900">List an Item on Campus</h3>
              <p className="mt-1 text-xs text-stone-600">
                Visible to verified VIT students across Vellore campus hostels.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSubTab('listings')}>
              Cancel
            </Button>
          </div>

          {formError && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
              {formError}
            </div>
          )}

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Item title</span>
              <input
                className={fieldClass}
                type="text"
                required
                minLength={3}
                maxLength={90}
                placeholder="e.g. Engineering Physics Textbook & Notes"
                value={form.title}
                onChange={(e) => updateForm('title', e.target.value)}
              />
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Category</span>
              <select
                className={fieldClass}
                value={form.category}
                onChange={(e) => updateForm('category', e.target.value)}
              >
                {VIT_ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-white text-[#0F172A] font-semibold py-1.5">{cat}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Condition</span>
              <select
                className={fieldClass}
                value={form.condition}
                onChange={(e) => updateForm('condition', e.target.value)}
              >
                {VIT_ITEM_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond} className="bg-white text-[#0F172A] font-semibold py-1.5">{cond}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Quantity</span>
              <input
                className={fieldClass}
                type="number"
                required
                min={1}
                max={100}
                value={form.quantity}
                onChange={(e) => updateForm('quantity', e.target.value)}
              />
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">How are you sharing it?</span>
              <select
                className={fieldClass}
                value={form.exchangeType}
                onChange={(e) => updateForm('exchangeType', e.target.value)}
              >
                {VIT_EXCHANGE_TYPES.map((type) => (
                  <option key={type} value={type} className="bg-white text-[#0F172A] font-semibold py-1.5">{type}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Your hostel block</span>
              <select
                className={fieldClass}
                value={form.hostelBlock}
                onChange={(e) => updateForm('hostelBlock', e.target.value)}
              >
                {VIT_HOSTEL_BLOCKS.map((block) => (
                  <option key={block} value={block} className="bg-white text-[#0F172A] font-semibold py-1.5">
                    Block {block}
                  </option>
                ))}
              </select>
            </label>

            {form.exchangeType === 'Sale' && (
              <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
                <span className="text-stone-800 font-bold">Sale price (INR ₹)</span>
                <input
                  className={fieldClass}
                  type="number"
                  required
                  min={1}
                  step="1"
                  placeholder="e.g. 250"
                  value={form.price}
                  onChange={(e) => updateForm('price', e.target.value)}
                />
              </label>
            )}

            {form.exchangeType === 'Borrow' && (
              <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
                <span className="text-stone-800 font-bold">Borrow duration (days)</span>
                <input
                  className={fieldClass}
                  type="number"
                  required
                  min={1}
                  max={90}
                  value={form.borrowDays}
                  onChange={(e) => updateForm('borrowDays', e.target.value)}
                />
              </label>
            )}

            {form.exchangeType === 'Exchange' && (
              <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
                <span className="text-stone-800 font-bold">Exchange wishlist (optional)</span>
                <input
                  className={fieldClass}
                  type="text"
                  maxLength={300}
                  placeholder="e.g. Looking for semester 4 CSE notes or drafter"
                  value={form.exchangeDetails}
                  onChange={(e) => updateForm('exchangeDetails', e.target.value)}
                />
              </label>
            )}

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Available from</span>
              <input
                className={fieldClass}
                type="date"
                required
                value={form.availableFrom}
                onChange={(e) => updateForm('availableFrom', e.target.value)}
              />
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Available until</span>
              <input
                className={fieldClass}
                type="date"
                required
                value={form.availableUntil}
                onChange={(e) => updateForm('availableUntil', e.target.value)}
              />
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700">
              <span className="text-stone-800 font-bold">Listing expiry</span>
              <input
                className={fieldClass}
                type="date"
                required
                value={form.expiresAt}
                onChange={(e) => updateForm('expiresAt', e.target.value)}
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-sm font-bold text-stone-800">
                Item photo <span className="text-xs font-normal text-stone-500">(Optional)</span>
              </span>
              {imageDataUrl ? (
                <div className="relative rounded-2xl border-2 border-[#88BDF2] p-2.5 bg-[#F0F7FD] flex flex-wrap items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setLightboxImage({ url: imageDataUrl, title: form.title || 'Attached photo' })}
                      className="group relative h-14 w-14 rounded-xl overflow-hidden border-2 border-[#88BDF2] shadow-sm cursor-zoom-in transition-transform hover:scale-105 shrink-0 bg-white"
                      title="Click to view full image"
                    >
                      <img
                        src={imageDataUrl}
                        alt="Listing preview"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Maximize2 size={16} />
                      </div>
                    </button>
                    <div>
                      <p className="text-xs font-bold text-stone-900">Photo attached</p>
                      <button
                        type="button"
                        onClick={() => setLightboxImage({ url: imageDataUrl, title: form.title || 'Attached photo' })}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#1E4E8C] hover:text-[#2D72C4] hover:underline mt-0.5"
                      >
                        <Eye size={13} />
                        <span>View Full Image</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLightboxImage({ url: imageDataUrl, title: form.title || 'Attached photo' })}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#88BDF2] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E4E8C] hover:bg-[#E1EFFB] shadow-sm transition"
                    >
                      <Eye size={14} className="text-[#2D72C4]" />
                      <span>View Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageDataUrl(null)}
                      className="rounded-xl p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 transition"
                      title="Remove photo"
                      aria-label="Remove photo"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#88BDF2]/60 bg-white px-3.5 py-3 font-semibold text-xs text-[#1E4E8C] hover:border-[#88BDF2] hover:bg-[#F0F7FD] transition">
                  <ImagePlus size={18} className="text-[#2D72C4]" />
                  <span>Select image (JPEG, PNG, WebP up to 5MB)</span>
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleImage(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700 md:col-span-2">
              <span className="text-stone-800 font-bold">Public description</span>
              <textarea
                className={`${fieldClass} min-h-24`}
                required
                minLength={5}
                maxLength={1200}
                placeholder="Describe edition, condition, accessories included, and suitability."
                value={form.description}
                onChange={(e) => updateForm('description', e.target.value)}
              />
            </label>

            <label className="block space-y-1.5 text-sm font-semibold text-stone-700 md:col-span-2">
              <span className="flex items-center gap-1.5 text-stone-800 font-bold">
                <Lock size={15} className="text-amber-500" /> Private pickup guidance
                <span className="text-xs font-normal text-amber-700">
                  (Kept secure; do NOT include your room number)
                </span>
              </span>
              <textarea
                className={`${fieldClass} min-h-20`}
                required
                maxLength={500}
                placeholder="e.g. Can meet at Foodys, Central Library foyer, or outside Block Security gate after 5:30 PM."
                value={form.privateInstructions}
                onChange={(e) => updateForm('privateInstructions', e.target.value)}
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#88BDF2]/20 pt-4">
            <Button
              type="submit"
              loading={saving}
              className="bg-[#88BDF2] text-[#0F172A] font-extrabold hover:bg-[#6BAAEB]"
            >
              <Plus size={16} /> Publish Campus Listing
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSubTab('listings')}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: LISTER GUIDELINES */}
      {subTab === 'guidelines' && (
        <div className="rounded-3xl border-2 border-[#88BDF2]/40 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-[#88BDF2]/20 pb-4">
            <h3 className="font-display text-xl font-bold text-stone-900">
              Campus Lister Guide & Safe Exchange Protocol
            </h3>
            <p className="mt-1 text-xs text-stone-600">
              Best practices for passing useful things along safely across VIT Vellore.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#88BDF2]/30 bg-[#F0F7FD] p-4">
              <span className="text-xl">📚</span>
              <h4 className="mt-2 font-bold text-sm text-[#1E4E8C]">Study Materials</h4>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                Textbooks, reference books, CAT/FAT notes, drafters, and scientific calculators are in high demand during semester starts and exam periods.
              </p>
            </div>
            <div className="rounded-2xl border border-[#88BDF2]/30 bg-[#F0F7FD] p-4">
              <span className="text-xl">🛡️</span>
              <h4 className="mt-2 font-bold text-sm text-[#1E4E8C]">Room Privacy</h4>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                Never post room numbers or hostel room doors publicly. Arrange handovers in public ground-floor common areas or hostel gates.
              </p>
            </div>
            <div className="rounded-2xl border border-[#88BDF2]/30 bg-[#F0F7FD] p-4">
              <span className="text-xl">🚲</span>
              <h4 className="mt-2 font-bold text-sm text-[#1E4E8C]">Bicycles & Appliances</h4>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                Passing along bicycles, cycle locks, monitors, or electric kettles when vacating hostels prevents good equipment from being discarded.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F0F7FD] p-4 border border-[#88BDF2]/30 text-xs text-stone-700 space-y-2">
            <p className="font-bold text-stone-900">Recommended Public Handover Spots at VIT Vellore:</p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong className="text-stone-900">Foodys / Gazebo</strong>: High student traffic, open tables, daylight hours.</li>
              <li><strong className="text-stone-900">SJT (Silver Jubilee Tower) Ground Floor</strong>: Ample seating, central academic landmark.</li>
              <li><strong className="text-stone-900">Technology Tower (TT) Foyer</strong>: Spacious academic concourse.</li>
              <li><strong className="text-stone-900">Central Library Foyer</strong>: Quiet, secure exchange point during academic hours.</li>
              <li><strong className="text-stone-900">Hostel Block Turnstiles</strong>: Turnstile security security desk for within-block handoffs.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Full Image Lightbox Modal */}
      {/* APPROVE REQUEST & SCHEDULE PICKUP MODAL */}
      {approvingRequest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => {
            if (!approvalSubmitting) setApprovingRequest(null);
          }}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-[#88BDF2]/50 bg-white p-6 sm:p-8 shadow-2xl text-stone-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={approvalSubmitting}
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
                  disabled={approvalSubmitting}
                  onClick={() => setApprovingRequest(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={approvalSubmitting}
                  className="bg-[#2D72C4] hover:bg-[#1E4E8C] text-white font-bold shadow-md"
                >
                  <CheckCircle2 size={16} /> Confirm & Approve Request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-h-[95vh] max-w-[95vw] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between mb-3 px-2 text-white">
              <span className="font-bold text-sm truncate max-w-[70vw]">
                {lightboxImage.title || 'Image Preview'}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="rounded-full bg-white/20 p-2 text-white hover:bg-white/30 transition-colors"
                aria-label="Close image preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-black/60 shadow-2xl border border-white/20 max-h-[82vh] max-w-[90vw] flex items-center justify-center p-2">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title || 'Preview'}
                className="max-h-[78vh] max-w-[88vw] object-contain rounded-xl"
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLightboxImage(null)}
                className="border-white/30 text-white hover:bg-white/20"
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
