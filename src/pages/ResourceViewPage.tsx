import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Maximize2,
  ExternalLink,
  X,
  Camera,
  MapPin,
  Calendar,
  Tag,
  ShieldCheck,
  Package,
  Navigation,
  User,
  Send,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getResource, getResourcePrivateLocation } from '@/lib/resourceService';
import {
  createResourceInterest,
  getResourceInterestRequestsForReceiver,
} from '@/lib/requestService';
import { isValidCoordinates } from '@/lib/location';
import type { Resource } from '@/lib/types';
import LocationMap from '@/components/LazyLocationMap';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';

export default function ResourceViewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user, profile, enableRole } = useAuth();

  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showInterestForm, setShowInterestForm] = useState(false);
  const [formData, setFormData] = useState({
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [acceptedRequest, setAcceptedRequest] = useState(false);
  const [privateLocation, setPrivateLocation] = useState<{ address: string; latitude: number; longitude: number } | null>(null);
  const [showFullImageModal, setShowFullImageModal] = useState(false);
  const [imageFitMode, setImageFitMode] = useState<'contain' | 'cover'>('contain');

  const isOwner = Boolean(user?.id && resource?.provider_id && user.id === resource.provider_id);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowFullImageModal(false);
      }
    };
    if (showFullImageModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFullImageModal]);

  useEffect(() => {
    if (!id) return;

    const fetchResource = async () => {
      try {
        const [data, receiverRequests] = await Promise.all([
          getResource(id),
          user?.id ? getResourceInterestRequestsForReceiver(user.id) : Promise.resolve([]),
        ]);
        const requestIsAccepted = receiverRequests.some(
          (request) => request.resourceId === id && request.status === 'ACCEPTED'
        );
        if (!data) {
          setError('Resource not found');
        } else if (data.status !== 'AVAILABLE' && !requestIsAccepted) {
          setError('This resource is no longer available');
        } else if (data.verification?.status !== 'VERIFIED') {
          setError('This resource is awaiting verification and cannot enter the matching flow yet.');
        } else {
          setResource(data);
          setAcceptedRequest(requestIsAccepted);
          if (requestIsAccepted) {
            setPrivateLocation(await getResourcePrivateLocation(data.id));
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load resource');
      } finally {
        setLoading(false);
      }
    };

    fetchResource();
  }, [id, user?.id]);

  const handleSubmitInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (!resource) {
      setError('This resource is no longer available.');
      setSubmitting(false);
      return;
    }

    if (!user?.id) {
      setError('Please sign in before sending a resource request.');
      setSubmitting(false);
      return;
    }

    if (isOwner) {
      setError('You are the lister of this listing. You cannot request your own resource.');
      setSubmitting(false);
      return;
    }

    if (profile && !profile.roles?.includes('receiver') && profile.role !== 'admin') {
      try {
        await enableRole('receiver');
      } catch (err) {
        console.warn('Could not auto-enable receiver role:', err);
      }
    }

    try {
      await createResourceInterest({
        resourceId: resource.id,
        resourceTitle: resource.title,
        providerId: resource.provider_id,
        receiverId: user.id,
        message: formData.message.trim() || 'I am interested in picking up or exchanging this resource on campus.',
      });

      setSuccessMessage('Your request has been submitted! The lister will review and share the exact pickup details.');
      setShowInterestForm(false);
      setFormData({ message: '' });
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send request');
    } finally {
      setSubmitting(false);
    }
  };

  if (!resource && !loading && !error) {
    return null;
  }

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Top Navigation */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => navigate('/receiver/discover')}
            className="inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft size={20} />
            Back to Resources
          </button>
          <span className="text-xs font-semibold text-stone-500 bg-white/80 border border-stone-200 px-3 py-1 rounded-full shadow-xs">
            🎓 Campus Discover Item
          </span>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}
        {successMessage && <Alert type="success" message={successMessage} className="mb-6" />}

        {!loading && resource && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            
            {/* ============================================================== */}
            {/* LEFT HALF: Image Gallery & Campus Pickup Location Area         */}
            {/* ============================================================== */}
            <div className="space-y-6">
              
              {/* Photo Card */}
              {resource.image_url ? (
                <Card className="p-6 panel-glow">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-forest-100 text-forest-700">
                        <Camera size={20} />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-stone-900">Resource Photo</h2>
                        <p className="text-xs text-stone-500">Verified condition photograph</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setImageFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition cursor-pointer"
                        title={imageFitMode === 'contain' ? 'Fill frame' : 'Fit entire photo'}
                      >
                        {imageFitMode === 'contain' ? 'Fill' : 'Fit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowFullImageModal(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#1E4E8C] bg-[#F0F7FD] hover:bg-[#E0EFFB] rounded-lg transition cursor-pointer border border-[#88BDF2]/40"
                      >
                        <Maximize2 size={13} />
                        Zoom
                      </button>
                    </div>
                  </div>

                  <div className="relative group rounded-2xl overflow-hidden border border-stone-200 bg-stone-950 flex items-center justify-center min-h-[300px] max-h-[460px] shadow-inner">
                    <img
                      src={resource.image_url}
                      alt={resource.title}
                      onClick={() => setShowFullImageModal(true)}
                      className={`w-full transition-transform duration-300 group-hover:scale-[1.01] cursor-pointer ${
                        imageFitMode === 'contain'
                          ? 'max-h-[440px] object-contain p-2'
                          : 'h-[400px] object-cover'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowFullImageModal(true)}
                      className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-semibold text-sm backdrop-blur-xs cursor-pointer"
                    >
                      <Maximize2 size={20} />
                      Click to Inspect Full Photo
                    </button>
                  </div>
                </Card>
              ) : (
                <Card className="p-8 panel-glow text-center border-dashed border-stone-300 bg-stone-50">
                  <Camera size={40} className="mx-auto text-stone-300 mb-2" />
                  <p className="text-sm font-bold text-stone-700">No Image Uploaded</p>
                  <p className="text-xs text-stone-500 mt-1">This lister has listed this resource without an attached photo.</p>
                </Card>
              )}

              {/* Pickup Area / Map Card */}
              {resource.location_confirmed &&
              resource.latitude !== null &&
              resource.longitude !== null &&
              isValidCoordinates({ latitude: resource.latitude, longitude: resource.longitude }) && (
                <Card className="p-6 panel-glow">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-forest-100 text-forest-700">
                        <MapPin size={20} />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-stone-900">Pickup Area</h2>
                        <p className="text-xs text-stone-500">
                          {acceptedRequest && privateLocation
                            ? privateLocation.address
                            : `${resource.area ? `${resource.area}, ` : ''}${resource.city} (approximate campus area)`}
                        </p>
                      </div>
                    </div>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                        acceptedRequest && privateLocation
                          ? `${privateLocation.latitude},${privateLocation.longitude}`
                          : `${resource.latitude},${resource.longitude}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 transition"
                    >
                      <Navigation size={13} />
                      Get Directions
                    </a>
                  </div>

                  <LocationMap
                    value={privateLocation}
                    markerInfo={{
                      title: resource.title,
                      category: resource.category,
                      city: `${resource.area ? `${resource.area}, ` : ''}${resource.city}`,
                    }}
                    resources={!privateLocation ? [{
                      id: resource.id,
                      title: resource.title,
                      category: resource.category,
                      city: `${resource.area ? `${resource.area}, ` : ''}${resource.city} (approximate)`,
                      latitude: resource.latitude,
                      longitude: resource.longitude,
                    }] : []}
                  />

                  {!acceptedRequest && (
                    <p className="mt-3 text-xs text-stone-500 bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                      🔒 The exact pickup room / spot address is shared only after the lister approves your request.
                    </p>
                  )}
                </Card>
              )}

            </div>

            {/* ============================================================== */}
            {/* RIGHT HALF: Resource Overview, Key Specs, & Request Hub       */}
            {/* ============================================================== */}
            <div className="lg:sticky lg:top-8 space-y-6">

              {/* Title & Key Specs Card */}
              <Card className="p-6 sm:p-8 panel-glow space-y-5">
                
                {/* Title */}
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 leading-tight">
                    {resource.title}
                  </h1>
                  <p className="mt-1 text-xs text-stone-500 font-medium">
                    Posted on {new Date(resource.created_at).toLocaleDateString()}
                  </p>
                </div>

                {/* Exchange Mode Callout Banner */}
                <div>
                  {(!resource.exchange_type || resource.exchange_type === 'Giveaway') && (
                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200">
                      <span className="text-2xl">🎁</span>
                      <div>
                        <p className="text-sm font-extrabold text-emerald-900">Free Giveaway (₹0)</p>
                        <p className="text-xs text-emerald-700">Offered freely by campus peer for reuse</p>
                      </div>
                    </div>
                  )}
                  {resource.exchange_type === 'Borrow' && (
                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-sky-50/90 border border-sky-200">
                      <span className="text-2xl">🔄</span>
                      <div>
                        <p className="text-sm font-extrabold text-[#1E4E8C]">
                          Available to Borrow · Up to {resource.borrow_days || 7} days
                        </p>
                        <p className="text-xs text-[#2D72C4]">Temporary student loan with agreed return</p>
                      </div>
                    </div>
                  )}
                  {resource.exchange_type === 'Sale' && (
                    <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50/90 border border-amber-300">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">💰</span>
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-amber-800">For Sale</p>
                          <p className="text-xs text-amber-700">Second-hand fair reclaimed price</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-black text-amber-950 font-display">₹{resource.price ?? 0}</span>
                      </div>
                    </div>
                  )}
                  {resource.exchange_type === 'Exchange' && (
                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-purple-50/90 border border-purple-200">
                      <span className="text-2xl">🔁</span>
                      <div>
                        <p className="text-sm font-extrabold text-purple-900">Item Exchange / Swap</p>
                        <p className="text-xs text-purple-700 font-semibold">
                          Wanted: {resource.exchange_item || 'Direct item barter'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4-Tile Key Specs Grid */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                      <Tag size={13} />
                      Category
                    </div>
                    <p className="font-extrabold text-sm text-stone-900 truncate">{resource.category}</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                      <ShieldCheck size={13} />
                      Condition
                    </div>
                    <p className="font-extrabold text-sm text-stone-900 truncate">{resource.condition}</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                      <Package size={13} />
                      Quantity
                    </div>
                    <p className="font-extrabold text-sm text-stone-900 truncate">
                      {resource.quantity} {resource.unit}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                      <Calendar size={13} />
                      Availability
                    </div>
                    <p className="font-extrabold text-xs text-stone-900 leading-tight">
                      {new Date(resource.available_from).toLocaleDateString()}
                      <br />
                      <span className="text-stone-500 font-normal">until </span>
                      {new Date(resource.available_until).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div className="pt-2">
                  <p className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">Description</p>
                  <p className="text-sm text-stone-700 leading-relaxed bg-stone-50/60 p-3.5 rounded-xl border border-stone-100">
                    {resource.description || 'No detailed description provided by the lister.'}
                  </p>
                </div>
              </Card>

              {/* Express Interest / Lister Action Card */}
              <Card className="p-6 panel-glow">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-forest-100 text-forest-700">
                      <User size={18} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-stone-900">Campus Lister</h3>
                      <p className="text-xs text-stone-500">ID: {resource.provider_id.slice(0, 14)}...</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold bg-forest-50 text-forest-800 border border-forest-200 px-2.5 py-0.5 rounded-full">
                    Verified Provider
                  </span>
                </div>

                {isOwner ? (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-stone-900 space-y-2">
                    <p className="font-bold text-amber-900 text-sm">Your Listing</p>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      You are the provider who posted this item. You cannot request your own resource.
                    </p>
                    <Button
                      onClick={() => navigate('/provider/dashboard')}
                      className="w-full mt-2 bg-primaryPink hover:bg-hotPink text-white font-bold text-xs py-2.5 shadow-md"
                    >
                      Manage in Lister Dashboard
                    </Button>
                  </div>
                ) : acceptedRequest ? (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-sm text-emerald-900">
                      <span>✓</span> Request Accepted!
                    </div>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      The lister has approved your request. Check the confirmed pickup map above to navigate to the location.
                    </p>
                  </div>
                ) : showInterestForm ? (
                  <form onSubmit={handleSubmitInterest} className="space-y-4">
                    <h4 className="text-sm font-bold text-stone-900">
                      Send Request Message
                    </h4>
                    <textarea
                      value={formData.message}
                      onChange={(e) => setFormData({ message: e.target.value })}
                      placeholder="Hi! I am interested in picking up or exchanging this item. Can we coordinate on campus?"
                      rows={3}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 font-medium text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-primaryPink"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 bg-primaryPink hover:bg-hotPink text-white font-bold text-xs py-2.5"
                      >
                        {submitting ? 'Sending Request...' : 'Send Request'}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setShowInterestForm(false)}
                        disabled={submitting}
                        className="bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-semibold px-4"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Interested in this resource? Send a request to the lister to arrange pickup and coordinate the exchange.
                    </p>
                    <Button
                      onClick={() => setShowInterestForm(true)}
                      className="w-full bg-primaryPink hover:bg-hotPink text-white font-bold text-sm py-3 shadow-lg shadow-primaryPink/25 flex items-center justify-center gap-2"
                    >
                      <Send size={15} />
                      Express Interest / Request Resource
                    </Button>
                  </div>
                )}
              </Card>

            </div>

          </div>
        )}

        {/* Full Image Lightbox Modal */}
        {showFullImageModal && resource?.image_url && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn"
            onClick={() => setShowFullImageModal(false)}
          >
            <div
              className="relative max-h-[95vh] max-w-[95vw] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex w-full items-center justify-between mb-3 px-2 text-white">
                <span className="font-semibold text-sm truncate max-w-[70vw]">{resource.title}</span>
                <div className="flex items-center gap-2">
                  <a
                    href={resource.image_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    <ExternalLink size={14} /> Open Original
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowFullImageModal(false)}
                    className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition-colors cursor-pointer"
                    aria-label="Close full image view"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              <img
                src={resource.image_url}
                alt={resource.title}
                className="max-h-[85vh] max-w-[92vw] object-contain rounded-2xl shadow-2xl bg-black/40"
              />
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading resource...</p>
          </div>
        )}
      </div>
    </div>
  );
}
