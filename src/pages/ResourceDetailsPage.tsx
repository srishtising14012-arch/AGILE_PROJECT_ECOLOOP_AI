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
  Sparkles,
  Edit,
  Trash2,
  RefreshCw,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getResource,
  updateResource,
  deleteResource,
  updateResourceStatus,
  analyzeResourceListing,
  saveAiFeedback,
  getResourcePrivateLocation,
  saveResourceLocation,
  saveVerification,
} from '@/lib/resourceService';
import {
  buildFinalReviewSummary,
  getConfidenceStatus,
  getVerificationStatus,
  getVerificationStatusClasses,
  getVerificationStatusLabel,
  resolveVerificationOutcome,
} from '@/lib/aiAnalysis';
import { compressImageFile } from '@/lib/imageUtils';
import type {
  Resource,
  ResourceAiAnalysis,
  ResourceCategory,
  ResourceCondition,
  ResourceStatus,
  ResourceUnit,
  VerificationDecision,
} from '@/lib/types';
import { approximateCoordinates, type ResourceLocation } from '@/lib/location';
import LocationMap from '@/components/LazyLocationMap';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';

const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Plastic',
  'Paper',
  'Cardboard',
  'Glass',
  'Metal',
  'Food Waste',
  'Garden Waste',
  'E-Waste',
  'Batteries',
  'Furniture',
  'Clothes/Textiles',
  'Books',
  'Appliances',
  'Other',
];

const RESOURCE_CONDITIONS: ResourceCondition[] = [
  'New',
  'Good',
  'Used - Reusable',
  'Damaged',
  'For Recycling',
  'For Disposal',
];

const RESOURCE_UNITS: ResourceUnit[] = ['kg', 'grams', 'litres', 'pieces', 'units'];

export default function ResourceDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();

  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('Resource updated successfully!');
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<Resource> | null>(null);
  const [editImagePreview, setEditImagePreview] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiCorrection, setAiCorrection] = useState<string>('');
  const [showCorrectionPanel, setShowCorrectionPanel] = useState(false);
  const [feedbackMode, setFeedbackMode] = useState<'yes' | 'no' | null>(null);
  const [verificationReason, setVerificationReason] = useState('');
  const [correctionCondition, setCorrectionCondition] = useState('Reusable');
  const [correctionAction, setCorrectionAction] = useState('Reuse');
  const [isVerifying, setIsVerifying] = useState(false);
  const [showFinalReview, setShowFinalReview] = useState(false);
  const [showFullImageModal, setShowFullImageModal] = useState(false);
  const [imageFitMode, setImageFitMode] = useState<'contain' | 'cover'>('contain');
  const [privateLocation, setPrivateLocation] = useState<ResourceLocation | null>(null);
  const [draftLocation, setDraftLocation] = useState<ResourceLocation | null>(null);
  const [savingLocation, setSavingLocation] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: string; type: 'success' | 'info' | 'warning'; message: string }>>([]);

  const pushNotification = (type: 'success' | 'info' | 'warning', message: string) => {
    const notifId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setNotifications((prev) => [{ id: notifId, type, message }, ...prev].slice(0, 5));
  };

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
        const data = await getResource(id);
        if (!data) {
          setError('Resource not found');
        } else {
          setResource(data);
          setEditData(data);
          if (data.provider_id === user?.id || profile?.role === 'admin') {
            const location = await getResourcePrivateLocation(data.id);
            setPrivateLocation(location);
            setDraftLocation(location);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load resource');
      } finally {
        setLoading(false);
      }
    };

    fetchResource();
  }, [id, profile?.role, user?.id]);

  if (loading) {
    return <div className="min-h-screen mesh-pattern"></div>;
  }

  if (!resource || !user) {
    return (
      <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => navigate('/provider/listings')}
            className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft size={20} />
            Back to Listings
          </button>
          <Alert type="error" message={error || 'Resource not found'} />
        </div>
      </div>
    );
  }

  const isOwner = resource.provider_id === user.id;
  const isAdmin = profile?.role === 'admin';
  const canVerify = isOwner || isAdmin;
  const canEdit = isOwner && ['DRAFT', 'AVAILABLE'].includes(resource.status) && resource.verification?.status !== 'VERIFIED';
  const canEditLocation = isOwner && resource.verification?.status !== 'VERIFIED';
  const canDelete = isOwner && ['DRAFT', 'AVAILABLE'].includes(resource.status);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'AVAILABLE':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'MATCHED':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'PICKUP_REQUESTED':
        return 'bg-violet-100 text-violet-800 border-violet-300';
      case 'COLLECTED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'CANCELLED':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'EXPIRED':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const getConfidenceStyles = (confidence: number) => {
    const status = getConfidenceStatus(confidence);
    if (status === 'high') return 'bg-green-100 text-green-800 border-green-300';
    if (status === 'medium') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-red-100 text-red-800 border-red-300';
  };

  const aiAnalysis = resource?.ai_analysis ?? null;
  const verificationState = resource?.verification;
  const lowConfidence = !!aiAnalysis && aiAnalysis.confidence < 0.6;
  const isUnverified = !verificationState || verificationState.status !== 'VERIFIED';
  const canProceedToMatching = verificationState?.status === 'VERIFIED';
  const finalReviewSummary = aiAnalysis
    ? buildFinalReviewSummary({
        resourceTitle: resource.title,
        quantity: resource.quantity,
        unit: resource.unit,
        city: resource.city,
        area: resource.area,
        availableFrom: resource.available_from,
        availableUntil: resource.available_until,
        aiMaterial: aiAnalysis.material,
        aiCategory: aiAnalysis.category,
        aiCondition: aiAnalysis.condition,
        aiAction: aiAnalysis.recommendedAction,
        confidence: aiAnalysis.confidence,
      })
    : null;

  const handleSaveLocation = async () => {
    if (!id || !user || !isOwner || !draftLocation) {
      setError('Select a valid pickup location before saving.');
      return;
    }
    setSavingLocation(true);
    setError(null);
    try {
      await saveResourceLocation(id, user.id, draftLocation);
      setPrivateLocation(draftLocation);
      const publicCoordinates = approximateCoordinates(draftLocation);
      setResource((current) => current ? {
        ...current,
        location_confirmed: true,
        latitude: publicCoordinates.latitude,
        longitude: publicCoordinates.longitude,
      } : current);
      setSuccessMessage('Pickup location saved securely.');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save pickup location');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleAnalyzeAi = async () => {
    if (!resource || !id || !canVerify) return;

    setAnalyzingAi(true);
    setError(null);

    try {
      const analysis = await analyzeResourceListing(id, resource);
      const refreshed = await getResource(id);
      if (refreshed) {
        setResource(refreshed);
        setEditData(refreshed);
      }
      setSuccess(true);
      pushNotification('info', '🔔 Your resource is ready for verification.');
      setTimeout(() => setSuccess(false), 2500);
      setFeedbackMode(null);
      setAiCorrection(analysis.material || resource.category);
      setCorrectionCondition(analysis.condition || resource.condition);
      setCorrectionAction(analysis.recommendedAction || 'Reuse');
      setShowCorrectionPanel(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI analysis failed');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleUseAiSuggestion = async () => {
    if (!resource || !aiAnalysis || !id) return;

    if (resource.verification?.status === 'VERIFIED') {
      setError('This resource is already verified and cannot be modified.');
      return;
    }

    const decision: VerificationDecision = 'CONFIRMED';
    const outcome = resolveVerificationOutcome({
      userDecision: decision,
      confidence: aiAnalysis.confidence,
      aiMaterial: aiAnalysis.material,
      aiCategory: aiAnalysis.category,
      aiCondition: aiAnalysis.condition,
      aiAction: aiAnalysis.recommendedAction,
      userMaterial: aiAnalysis.material,
      userCategory: aiAnalysis.category,
      userCondition: aiAnalysis.condition,
      userAction: aiAnalysis.recommendedAction,
    });

    try {
      await updateResource(id, {
        category: outcome.finalCategory as Resource['category'],
        condition: outcome.finalCondition as Resource['condition'],
        ai_analysis: { ...aiAnalysis, aiConfirmed: true },
        ai_confirmed: true,
      });
      await saveVerification(id, {
        status: 'VERIFIED',
        verifiedBy: user?.id ?? null,
        verifiedAt: new Date().toISOString(),
        userDecision: decision,
        correction: outcome.correction,
        correctionReason: outcome.correction ? 'AI classification corrected by user' : null,
      });

      const refreshed = await getResource(id);
      if (refreshed) {
        setResource(refreshed);
        setEditData(refreshed);
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply AI suggestion');
    }
  };

  const handleCorrectAi = async () => {
    if (!resource || !id || !aiAnalysis) return;

    if (resource.verification?.status === 'VERIFIED') {
      setError('This resource is already verified and cannot be modified.');
      return;
    }

    const nextCategory = aiCorrection || resource.category;
    const decision: VerificationDecision = 'CORRECTED';
    const outcome = resolveVerificationOutcome({
      userDecision: decision,
      confidence: aiAnalysis.confidence,
      aiMaterial: aiAnalysis.material,
      aiCategory: aiAnalysis.category,
      aiCondition: aiAnalysis.condition,
      aiAction: aiAnalysis.recommendedAction,
      userMaterial: nextCategory,
      userCategory: nextCategory,
      userCondition: resource.condition,
      userAction: 'Reuse',
    });

    try {
      await updateResource(id, {
        category: nextCategory as Resource['category'],
        condition: outcome.finalCondition as Resource['condition'],
        ai_analysis: {
          ...(aiAnalysis ?? {
            material: nextCategory,
            category: nextCategory,
            condition: resource.condition,
            recommendedAction: 'Reuse',
            confidence: 0.5,
            requiresManualReview: true,
            analyzedAt: new Date().toISOString(),
          }),
          aiConfirmed: false,
        },
        ai_confirmed: false,
      });

      await saveAiFeedback(id, {
        wasCorrect: false,
        predictedMaterial: aiAnalysis?.material ?? resource.category,
        actualUserSelection: nextCategory,
        recordedAt: new Date().toISOString(),
      });
      await saveVerification(id, {
        status: 'VERIFIED',
        verifiedBy: user?.id ?? null,
        verifiedAt: new Date().toISOString(),
        userDecision: decision,
        correction: outcome.correction,
        correctionReason: verificationReason || 'AI classification corrected by user',
      });

      const refreshed = await getResource(id);
      if (refreshed) {
        setResource(refreshed);
        setEditData(refreshed);
      }
      setSuccess(true);
      setShowCorrectionPanel(false);
      setAiCorrection('');
      setVerificationReason('');
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to correct AI result');
    }
  };

  const handleFeedback = async (wasCorrect: boolean) => {
    if (!resource || !id || !aiAnalysis) return;

    const actualValue = wasCorrect ? aiAnalysis.material : (aiCorrection || resource.category);

    try {
      await saveAiFeedback(id, {
        wasCorrect,
        predictedMaterial: aiAnalysis.material,
        actualUserSelection: actualValue,
        recordedAt: new Date().toISOString(),
      });
      setFeedbackMode(wasCorrect ? 'yes' : 'no');
      if (wasCorrect) {
        const finalVerification = {
          status: 'VERIFIED' as const,
          verifiedBy: user?.id ?? null,
          verifiedAt: new Date().toISOString(),
          userDecision: 'CONFIRMED' as const,
          correction: null,
          correctionReason: null,
        };
        await saveVerification(id, finalVerification);
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record AI feedback');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file, 1200, 0.72);
      setEditImagePreview(compressed);
      setEditData((prev) => ({
        ...prev,
        image_url: compressed,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image');
    }
  };

  const handleRemoveImage = () => {
    setEditImagePreview(null);
    setEditData((prev) => ({
      ...prev,
      image_url: null,
    }));
  };

  const handleEdit = async () => {
    if (!editData || !id) return;

    if (resource.verification?.status === 'VERIFIED') {
      setError('Resource is already verified and cannot be modified.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const updates: Record<string, unknown> = {};

      if (editData.title && editData.title !== resource.title) {
        updates.title = editData.title;
      }
      if (editData.category && editData.category !== resource.category) {
        updates.category = editData.category;
      }
      if (editData.condition && editData.condition !== resource.condition) {
        updates.condition = editData.condition;
      }
      if (editData.description !== resource.description) {
        updates.description = editData.description;
      }
      if (editData.quantity !== resource.quantity) {
        updates.quantity = editData.quantity;
      }
      if (editData.unit && editData.unit !== resource.unit) {
        updates.unit = editData.unit;
      }
      if (editData.image_url !== resource.image_url) {
        updates.image_url = editData.image_url ?? null;
      }
      if (editData.available_from !== resource.available_from) {
        updates.available_from = editData.available_from;
      }
      if (editData.available_until !== resource.available_until) {
        updates.available_until = editData.available_until;
      }
      if (editData.exchange_type !== resource.exchange_type) {
        updates.exchange_type = editData.exchange_type ?? 'Giveaway';
      }
      if (editData.price !== resource.price) {
        updates.price = editData.price ?? null;
      }
      if (editData.borrow_days !== resource.borrow_days) {
        updates.borrow_days = editData.borrow_days ?? null;
      }
      if (editData.exchange_item !== resource.exchange_item) {
        updates.exchange_item = editData.exchange_item ?? null;
      }

      if (Object.keys(updates).length > 0) {
        await updateResource(id, updates as any);
        setSuccess(true);
        const updated = await getResource(id);
        if (updated) {
          setResource(updated);
          setEditData(updated);
          setEditImagePreview(updated.image_url ?? null);
        }
        setTimeout(() => setSuccess(false), 3000);
      }

      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update resource');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      await deleteResource(id);
      setSuccess(true);
      setTimeout(() => {
        navigate('/provider/listings');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete resource');
      setShowDeleteConfirm(false);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: ResourceStatus) => {
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      await updateResourceStatus(id, newStatus);
      const updated = await getResource(id);
      if (updated) {
        setResource(updated);
        setEditData(updated);
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResource = async (decision: VerificationDecision) => {
    if (!resource || !id || !aiAnalysis) return;

    setIsVerifying(true);
    setError(null);

    try {
      if (decision === 'REJECTED') {
        await saveVerification(id, {
          status: 'REJECTED',
          verifiedBy: user?.id ?? null,
          verifiedAt: new Date().toISOString(),
          userDecision: decision,
          correction: null,
          correctionReason: 'Resource rejected by verifier',
        });
      } else if (decision === 'CORRECTED') {
        await handleCorrectAi();
        return;
      } else {
        await handleUseAiSuggestion();
        return;
      }

      const refreshed = await getResource(id);
      if (refreshed) {
        setResource(refreshed);
        setEditData(refreshed);
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Top Navigation Row */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            onClick={() => navigate('/provider/listings')}
            className="inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft size={20} />
            Back to Listings
          </button>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}
        {success && <Alert type="success" message={successMessage} className="mb-6" />}

        {notifications.length > 0 && (
          <div className="mb-6 space-y-2">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`glass-panel rounded-xl border px-4 py-3 text-sm font-medium ${
                  notification.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : notification.type === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-blue-200 bg-blue-50 text-blue-800'
                }`}
              >
                {notification.message}
              </div>
            ))}
          </div>
        )}

        {isEditing && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={18} className="text-amber-700 shrink-0" />
              <span>Editing resource details and image. Save your changes when finished.</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={handleEdit}
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-1.5 px-3"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button
                onClick={() => {
                  setIsEditing(false);
                  setEditData(resource);
                  setEditImagePreview(resource.image_url ?? null);
                }}
                disabled={loading}
                className="bg-stone-200 hover:bg-stone-300 text-stone-700 font-semibold text-xs py-1.5 px-3"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* 50/50 Balanced Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* ================================================================ */}
          {/* LEFT HALF: Media Showcase & Confirmed Pickup Location            */}
          {/* ================================================================ */}
          <div className="space-y-6">
            
            {/* 1. Resource Photo Card */}
            <Card className="p-6 panel-glow">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-forest-100 text-forest-700">
                    <Camera size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-stone-900">Resource Photo</h2>
                    <p className="text-xs text-stone-500">Visual item proof and campus condition view</p>
                  </div>
                </div>

                {!isEditing && resource.image_url && (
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
                )}
              </div>

              {/* Photo Display / Editor */}
              {isEditing ? (
                <div>
                  {editImagePreview ? (
                    <div className="space-y-3">
                      <div className="relative group rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 flex items-center justify-center min-h-[260px] max-h-[380px]">
                        <img
                          src={editImagePreview}
                          alt={resource.title}
                          className="w-full h-full object-contain max-h-[360px]"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1E4E8C] bg-[#F0F7FD] hover:bg-[#E0EFFB] border border-[#88BDF2]/40 rounded-xl transition cursor-pointer">
                          <RefreshCw size={13} />
                          Replace Image
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition cursor-pointer"
                        >
                          <Trash2 size={13} />
                          Remove Image
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-[#88BDF2] bg-[#F0F7FD]/40 p-8 text-center hover:border-[#2D72C4] hover:bg-[#F0F7FD] transition-colors">
                      <div className="flex flex-col items-center justify-center text-stone-600 gap-2">
                        <Camera size={32} className="text-[#2D72C4]" />
                        <p className="text-sm font-bold text-stone-900">Click to upload a new image</p>
                        <p className="text-xs text-stone-500">Supports PNG, JPG, WEBP (auto-compressed)</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              ) : resource.image_url ? (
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
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/60 p-8 text-center">
                  <Camera size={36} className="mx-auto text-amber-400 mb-2" />
                  <p className="text-sm font-bold text-amber-900">No image uploaded yet</p>
                  <p className="text-xs text-amber-700 mt-1">
                    Click "Edit" to add a photo to boost seeker trust and AI classification.
                  </p>
                </div>
              )}
            </Card>

            {/* 2. Pickup Location & Map Card */}
            {((privateLocation && resource.location_confirmed) || canEditLocation) && (
              <Card className="p-6 panel-glow">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-forest-100 text-forest-700">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-stone-900">Pickup Location</h2>
                      <p className="text-xs text-stone-500">
                        {canEditLocation
                          ? 'Confirm or adjust the exact pickup point on the campus map'
                          : privateLocation?.address ?? `${resource.area ? `${resource.area}, ` : ''}${resource.city} (approximate)`}
                      </p>
                    </div>
                  </div>
                  {privateLocation && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${privateLocation.latitude},${privateLocation.longitude}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 transition"
                    >
                      <Navigation size={13} />
                      Get Directions
                    </a>
                  )}
                </div>

                <LocationMap
                  value={canEditLocation ? draftLocation : privateLocation}
                  onChange={canEditLocation ? setDraftLocation : undefined}
                  markerInfo={{
                    title: resource.title,
                    category: resource.category,
                    city: `${resource.area ? `${resource.area}, ` : ''}${resource.city}`,
                  }}
                />

                {canEditLocation && (
                  <Button
                    type="button"
                    onClick={handleSaveLocation}
                    disabled={savingLocation || !draftLocation}
                    className="mt-4 w-full bg-emerald-700 text-white font-bold hover:bg-emerald-800"
                  >
                    {savingLocation ? 'Saving location...' : 'Save & Confirm Pickup Location'}
                  </Button>
                )}
              </Card>
            )}

          </div>

          {/* ================================================================ */}
          {/* RIGHT HALF: Specifications, Pricing, AI Studio & Actions         */}
          {/* ================================================================ */}
          <div className="lg:sticky lg:top-8 space-y-6">

            {/* 1. Listing Overview & Specifications Card */}
            <Card className="p-6 sm:p-8 panel-glow space-y-5">
              
              {/* Header Row: Title & Actions */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1 min-w-[200px]">
                  {isEditing ? (
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">Resource Title</label>
                      <Input
                        type="text"
                        value={editData?.title || ''}
                        onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                        className="font-bold text-lg text-stone-900 bg-white"
                      />
                    </div>
                  ) : (
                    <div>
                      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 leading-tight">
                        {resource.title}
                      </h1>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusColor(resource.status)}`}>
                          {resource.status}
                        </span>
                        <span className="text-xs text-stone-500 font-medium">
                          Created {new Date(resource.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {isOwner && (
                  <div className="flex items-center gap-2">
                    {canEdit && (
                      <Button
                        onClick={() => setIsEditing(!isEditing)}
                        className={`text-xs font-bold px-3.5 py-2 ${
                          isEditing
                            ? 'bg-stone-200 hover:bg-stone-300 text-stone-800'
                            : 'bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-900/15'
                        }`}
                      >
                        {isEditing ? (
                          'Cancel'
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <Edit size={14} />
                            Edit
                          </span>
                        )}
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        onClick={() => setShowDeleteConfirm(true)}
                        className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-2"
                        title="Delete listing"
                      >
                        <Trash2 size={14} />
                        Delete
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Prominent Exchange Mode Callout Banner */}
              <div className="pt-2">
                {isEditing ? (
                  <div className="p-4 rounded-2xl bg-[#F0F7FD] border border-[#88BDF2]/60 space-y-3">
                    <label className="block text-xs font-bold text-[#1E4E8C]">Listing Type (Exchange Mode)</label>
                    <select
                      value={editData?.exchange_type || 'Giveaway'}
                      onChange={(e) => setEditData({ ...editData, exchange_type: e.target.value as any })}
                      className="w-full rounded-xl border border-stone-300 p-2.5 text-sm font-bold text-stone-900 bg-white"
                    >
                      <option value="Giveaway">🎁 Free Giveaway (₹0)</option>
                      <option value="Borrow">🔄 Available to Borrow</option>
                      <option value="Sale">💰 For Sale (Fair Price)</option>
                      <option value="Exchange">🔁 Item Swap / Exchange</option>
                    </select>

                    {editData?.exchange_type === 'Sale' && (
                      <div>
                        <label className="block text-xs font-bold text-amber-900 mb-1">Sale Price in ₹</label>
                        <Input
                          type="number"
                          placeholder="e.g. 199"
                          value={editData?.price ?? ''}
                          onChange={(e) => setEditData({ ...editData, price: parseFloat(e.target.value) || 0 })}
                          className="bg-white text-stone-900 font-bold"
                        />
                      </div>
                    )}

                    {editData?.exchange_type === 'Borrow' && (
                      <div>
                        <label className="block text-xs font-bold text-[#1E4E8C] mb-1">Borrow Duration (Days)</label>
                        <Input
                          type="number"
                          placeholder="e.g. 7"
                          value={editData?.borrow_days || ''}
                          onChange={(e) => setEditData({ ...editData, borrow_days: parseInt(e.target.value, 10) || 7 })}
                          className="bg-white text-stone-900 font-bold"
                        />
                      </div>
                    )}

                    {editData?.exchange_type === 'Exchange' && (
                      <div>
                        <label className="block text-xs font-bold text-purple-900 mb-1">Item Wanted in Exchange</label>
                        <Input
                          type="text"
                          placeholder="What item or material are you looking for?"
                          value={editData?.exchange_item || ''}
                          onChange={(e) => setEditData({ ...editData, exchange_item: e.target.value })}
                          className="bg-white text-stone-900 font-bold"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    {(!resource.exchange_type || resource.exchange_type === 'Giveaway') && (
                      <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200">
                        <span className="text-2xl">🎁</span>
                        <div>
                          <p className="text-sm font-extrabold text-emerald-900">Free Giveaway (₹0)</p>
                          <p className="text-xs text-emerald-700">Offered free to campus peers for circular reuse</p>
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
                            Wanted: {resource.exchange_item || 'Direct item swap'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 4-Tile Key Specifications Grid */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* Category */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                    <Tag size={13} />
                    Category
                  </div>
                  {isEditing ? (
                    <Select
                      name="category"
                      value={editData?.category || resource.category}
                      onChange={(e) => setEditData({ ...editData, category: e.target.value as any })}
                      options={RESOURCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                    />
                  ) : (
                    <p className="font-extrabold text-sm text-stone-900 truncate">{resource.category}</p>
                  )}
                </div>

                {/* Condition */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                    <ShieldCheck size={13} />
                    Condition
                  </div>
                  {isEditing ? (
                    <Select
                      name="condition"
                      value={editData?.condition || resource.condition}
                      onChange={(e) => setEditData({ ...editData, condition: e.target.value as any })}
                      options={RESOURCE_CONDITIONS.map((c) => ({ value: c, label: c }))}
                    />
                  ) : (
                    <p className="font-extrabold text-sm text-stone-900 truncate">{resource.condition}</p>
                  )}
                </div>

                {/* Quantity */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                    <Package size={13} />
                    Quantity
                  </div>
                  {isEditing ? (
                    <div className="flex gap-1.5">
                      <Input
                        type="number"
                        step="0.1"
                        value={editData?.quantity || ''}
                        onChange={(e) => setEditData({ ...editData, quantity: parseFloat(e.target.value) || 0 })}
                        className="bg-white text-xs font-bold"
                      />
                      <Select
                        name="unit"
                        value={editData?.unit || resource.unit}
                        onChange={(e) => setEditData({ ...editData, unit: e.target.value as any })}
                        options={RESOURCE_UNITS.map((u) => ({ value: u, label: u }))}
                      />
                    </div>
                  ) : (
                    <p className="font-extrabold text-sm text-stone-900 truncate">
                      {resource.quantity} {resource.unit}
                    </p>
                  )}
                </div>

                {/* Availability Dates */}
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs font-semibold mb-1">
                    <Calendar size={13} />
                    Availability
                  </div>
                  {isEditing ? (
                    <div className="space-y-1">
                      <Input
                        type="date"
                        value={editData?.available_from?.split('T')[0] || ''}
                        onChange={(e) => setEditData({ ...editData, available_from: new Date(e.target.value).toISOString().split('T')[0] })}
                        className="bg-white text-xs"
                      />
                      <Input
                        type="date"
                        value={editData?.available_until?.split('T')[0] || ''}
                        onChange={(e) => setEditData({ ...editData, available_until: new Date(e.target.value).toISOString().split('T')[0] })}
                        className="bg-white text-xs"
                      />
                    </div>
                  ) : (
                    <p className="font-extrabold text-xs text-stone-900 leading-tight">
                      {new Date(resource.available_from).toLocaleDateString()}
                      <br />
                      <span className="text-stone-500 font-normal">until </span>
                      {new Date(resource.available_until).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="pt-2">
                <p className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">Description</p>
                {isEditing ? (
                  <textarea
                    value={editData?.description || ''}
                    onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                    rows={3}
                    placeholder="Describe the material condition and pickup details..."
                    className="w-full rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-forest-500"
                  />
                ) : (
                  <p className="text-sm text-stone-700 leading-relaxed bg-stone-50/60 p-3.5 rounded-xl border border-stone-100">
                    {resource.description || 'No description provided.'}
                  </p>
                )}
              </div>

              {/* Save / Cancel in edit mode */}
              {isEditing && (
                <div className="flex gap-3 pt-3 border-t border-stone-200">
                  <Button
                    onClick={handleEdit}
                    disabled={loading}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5"
                  >
                    {loading ? 'Saving...' : 'Save Changes'}
                  </Button>
                  <Button
                    onClick={() => {
                      setIsEditing(false);
                      setEditData(resource);
                      setEditImagePreview(resource.image_url ?? null);
                    }}
                    disabled={loading}
                    className="px-6 bg-stone-200 hover:bg-stone-300 text-stone-700 font-semibold"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </Card>

            {/* 2. AI Resource Analysis & Smart Verification Card */}
            <Card className="p-6 panel-glow">
              {!canVerify && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                  Access denied: You are not authorized to verify this resource.
                </div>
              )}

              <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-stone-900">AI Resource Analysis</h3>
                    <p className="text-xs text-stone-500">Autonomous material & condition classification</p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    aiAnalysis ? getConfidenceStyles(aiAnalysis.confidence) : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                >
                  {aiAnalysis ? `${Math.round(aiAnalysis.confidence * 100)}% Match` : 'Not analyzed'}
                </span>
              </div>

              {aiAnalysis ? (
                <div className="space-y-3.5 text-sm text-stone-700">
                  {!resource.image_url && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 font-medium">
                      ⚠️ No image uploaded. AI confidence is lower without visual verification.
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs bg-stone-50 p-3 rounded-xl border border-stone-200">
                    <div>
                      <p className="text-stone-400 font-medium">Material</p>
                      <p className="font-bold text-stone-900 text-sm mt-0.5">{aiAnalysis.material}</p>
                    </div>
                    <div>
                      <p className="text-stone-400 font-medium">Category</p>
                      <p className="font-bold text-stone-900 text-sm mt-0.5">{aiAnalysis.category}</p>
                    </div>
                    <div className="mt-2">
                      <p className="text-stone-400 font-medium">Condition</p>
                      <p className="font-bold text-stone-900 text-sm mt-0.5">{aiAnalysis.condition}</p>
                    </div>
                    <div className="mt-2">
                      <p className="text-stone-400 font-medium">Recommended Action</p>
                      <p className="font-bold text-emerald-800 text-sm mt-0.5">{aiAnalysis.recommendedAction}</p>
                    </div>
                  </div>

                  {canVerify && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowFinalReview(true);
                          }}
                          disabled={isVerifying}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2"
                        >
                          {isVerifying ? 'Verifying...' : 'Verify Resource'}
                        </Button>
                        <Button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowCorrectionPanel((prev) => !prev);
                          }}
                          className="px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-2"
                        >
                          Correct
                        </Button>
                        <Button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleVerifyResource('REJECTED');
                          }}
                          disabled={isVerifying}
                          className="px-4 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2"
                        >
                          Reject
                        </Button>
                      </div>

                      {/* AI Correction Panel */}
                      {showCorrectionPanel && (
                        <div className="mt-3 space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">Material Correction</label>
                            <select
                              value={aiCorrection || aiAnalysis.material}
                              onChange={(e) => setAiCorrection(e.target.value)}
                              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold"
                            >
                              {RESOURCE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">Reason for Correction</label>
                            <textarea
                              value={verificationReason}
                              onChange={(e) => setVerificationReason(e.target.value)}
                              rows={2}
                              placeholder="Explain why this needs correction..."
                              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">Condition</label>
                            <select
                              value={correctionCondition}
                              onChange={(e) => setCorrectionCondition(e.target.value)}
                              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold"
                            >
                              {RESOURCE_CONDITIONS.map((cond) => (
                                <option key={cond} value={cond}>
                                  {cond}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">Recommended Action</label>
                            <select
                              value={correctionAction}
                              onChange={(e) => setCorrectionAction(e.target.value)}
                              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold"
                            >
                              <option value="Reuse">Reuse</option>
                              <option value="Recycle">Recycle</option>
                              <option value="Compost">Compost</option>
                              <option value="Donate">Donate</option>
                              <option value="Specialized Disposal">Specialized Disposal</option>
                            </select>
                          </div>
                          <Button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleVerifyResource('CORRECTED');
                            }}
                            disabled={isVerifying}
                            className="w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2"
                          >
                            {isVerifying ? 'Saving...' : 'Save Correction'}
                          </Button>
                        </div>
                      )}

                      {/* Quick Feedback Bar */}
                      <div className="pt-2 border-t border-stone-200 flex items-center justify-between">
                        <span className="text-xs text-stone-500 font-medium">Was AI analysis accurate?</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleFeedback(true)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition cursor-pointer"
                          >
                            👍 Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackMode('no');
                              setShowCorrectionPanel(true);
                              setAiCorrection(aiAnalysis.material || resource.category);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-red-100 text-red-800 hover:bg-red-200 transition cursor-pointer"
                          >
                            👎 No
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-stone-600 leading-relaxed">
                    This resource has not been analyzed yet. AI will assess image and description to auto-suggest material, condition, and circular recommendations.
                  </p>
                  <Button
                    onClick={handleAnalyzeAi}
                    disabled={analyzingAi}
                    className="w-full bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs py-2.5 shadow-md shadow-forest-600/15"
                  >
                    {analyzingAi ? 'Analyzing Resource...' : 'Analyze with AI'}
                  </Button>
                </div>
              )}
            </Card>

            {/* 3. Status Actions & Matching Hub */}
            {isOwner && (
              <Card className="p-6 panel-glow">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                  <h3 className="text-base font-bold text-stone-900">Listing Status & Actions</h3>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${getVerificationStatusClasses(
                      verificationState?.status ?? getVerificationStatus(aiAnalysis?.confidence ?? 0)
                    )}`}
                  >
                    {getVerificationStatusLabel(
                      verificationState?.status ?? getVerificationStatus(aiAnalysis?.confidence ?? 0)
                    )}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {canProceedToMatching ? (
                    <div className="space-y-2 pb-2">
                      <Button
                        onClick={() => navigate('/receiver/discover')}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 shadow-md shadow-emerald-900/15"
                      >
                        Find Suitable Seekers
                      </Button>
                      {resource.status === 'AVAILABLE' && (
                        <Button
                          onClick={() => navigate(`/provider/listings/${resource.id}/matches`)}
                          className="w-full bg-indigo-700 text-white hover:bg-indigo-800 font-bold text-xs py-2.5"
                        >
                          Find Explainable Matches
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-amber-800 text-xs font-medium mb-2">
                      Verify the resource classification above to unlock matching and discovery.
                    </div>
                  )}

                  {/* Lifecycle actions */}
                  {resource.status === 'DRAFT' && (
                    <Button
                      onClick={() => handleStatusChange('AVAILABLE' as ResourceStatus)}
                      disabled={loading}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5"
                    >
                      Publish Listing
                    </Button>
                  )}

                  {resource.status === 'AVAILABLE' && (
                    <Button
                      onClick={() => handleStatusChange('CANCELLED' as ResourceStatus)}
                      disabled={loading}
                      className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5"
                    >
                      Cancel Listing
                    </Button>
                  )}

                  {['MATCHED', 'PICKUP_REQUESTED'].includes(resource.status) && (
                    <Button
                      onClick={() => handleStatusChange('COLLECTED' as ResourceStatus)}
                      disabled={loading}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5"
                    >
                      Mark as Collected
                    </Button>
                  )}

                  {resource.status === 'COLLECTED' && (
                    <Button
                      onClick={() => handleStatusChange('COMPLETED' as ResourceStatus)}
                      disabled={loading}
                      className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs py-2.5"
                    >
                      Complete Exchange
                    </Button>
                  )}
                </div>
              </Card>
            )}

          </div>

        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <Card className="max-w-md w-full p-6 bg-white rounded-3xl shadow-2xl">
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Delete Listing?
              </h3>
              <p className="text-gray-600 mb-6 text-sm">
                This action cannot be undone. Are you sure you want to permanently delete this listing?
              </p>
              <div className="flex gap-4">
                <Button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={loading}
                  className="flex-1 bg-stone-200 hover:bg-stone-300 text-stone-800 font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={loading}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold"
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </Card>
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

        {/* Final Review Modal */}
        {showFinalReview && finalReviewSummary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <div className="glass-panel w-full max-w-md rounded-[28px] border border-white/70 shadow-2xl bg-white overflow-hidden">
              <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-4 text-center">
                <p className="text-xl font-bold text-emerald-900">FINAL RESOURCE REVIEW</p>
              </div>
              <div className="space-y-3 px-6 py-5 text-sm text-stone-700">
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">Resource:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.resourceTitle}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">Quantity:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.quantity}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">Location:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.location}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">Availability:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.availability}</span>
                </div>
                <div className="my-3 border-t border-dashed border-stone-200" />
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">AI Material:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.aiMaterial}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">AI Condition:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.aiCondition}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">AI Action:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.aiAction}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-medium text-stone-500">Confidence:</span>
                  <span className="text-right font-semibold text-stone-900">{finalReviewSummary.confidencePercent}%</span>
                </div>
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-900">
                  Confirm all details are accurate to proceed with verification.
                </div>
              </div>
              <div className="flex gap-3 border-t border-stone-200 px-5 py-4 bg-stone-50">
                <Button
                  type="button"
                  onClick={() => setShowFinalReview(false)}
                  className="flex-1 bg-stone-200 hover:bg-stone-300 text-stone-800 font-semibold"
                >
                  Edit Details
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setShowFinalReview(false);
                    handleVerifyResource('CONFIRMED');
                  }}
                  disabled={isVerifying}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  {isVerifying ? 'Verifying...' : 'VERIFY & CONTINUE'}
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
