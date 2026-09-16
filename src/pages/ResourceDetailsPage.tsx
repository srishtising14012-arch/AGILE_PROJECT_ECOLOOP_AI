import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getResource,
  updateResource,
  deleteResource,
  updateResourceStatus,
  analyzeResourceListing,
  saveAiFeedback,
} from '@/lib/resourceService';
import {
  buildFinalReviewSummary,
  getConfidenceStatus,
  getVerificationStatus,
  getVerificationStatusClasses,
  getVerificationStatusLabel,
  resolveVerificationOutcome,
} from '@/lib/aiAnalysis';
import { saveVerification } from '@/lib/resourceService';
import type {
  Resource,
  ResourceAiAnalysis,
  ResourceStatus,
  VerificationDecision,
} from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import Input from '@/components/ui/Input';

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
  const [notifications, setNotifications] = useState<Array<{ id: string; type: 'success' | 'info' | 'warning'; message: string }>>([]);

  const pushNotification = (type: 'success' | 'info' | 'warning', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setNotifications((prev) => [{ id, type, message }, ...prev].slice(0, 5));
  };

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
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load resource');
      } finally {
        setLoading(false);
      }
    };

    fetchResource();
  }, [id]);

  if (loading) {
    return <div className="min-h-screen bg-gray-50"></div>;
  }

  if (!resource || !user) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate('/provider/listings')}
            className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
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
  const canDelete = isOwner && ['DRAFT', 'AVAILABLE'].includes(resource.status);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      case 'AVAILABLE':
        return 'bg-blue-100 text-blue-800';
      case 'MATCHED':
        return 'bg-yellow-100 text-yellow-800';
      case 'PICKUP_REQUESTED':
        return 'bg-purple-100 text-purple-800';
      case 'COLLECTED':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'EXPIRED':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getConfidenceStyles = (confidence: number) => {
    const status = getConfidenceStatus(confidence);
    if (status === 'high') return 'bg-green-100 text-green-800';
    if (status === 'medium') return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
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

      if (editData.description !== resource.description) {
        updates.description = editData.description;
      }
      if (editData.quantity !== resource.quantity) {
        updates.quantity = editData.quantity;
      }
      if (
        editData.available_from !== resource.available_from
      ) {
        updates.available_from = editData.available_from;
      }
      if (editData.available_until !== resource.available_until) {
        updates.available_until = editData.available_until;
      }

      if (Object.keys(updates).length > 0) {
        await updateResource(id, updates as any);
        setSuccess(true);
        const updated = await getResource(id);
        if (updated) {
          setResource(updated);
          setEditData(updated);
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

    if (!canVerify) {
      setError('You are not authorized to verify this resource.');
      return;
    }

    if (resource.verification?.status === 'VERIFIED' && decision !== 'REJECTED') {
      setError('This resource is already verified and cannot be modified.');
      return;
    }

    if (decision === 'CONFIRMED' && !showFinalReview && !verificationState?.status) {
      setShowFinalReview(true);
      return;
    }

    if (decision === 'CONFIRMED' && lowConfidence) {
      setError('Low-confidence AI result requires manual review. Please select the correct category.');
      setShowCorrectionPanel(true);
      return;
    }

    if (decision === 'CORRECTED') {
      const correctedValue = (aiCorrection || aiAnalysis.material || resource.category || '').trim();
      if (!correctedValue) {
        setError('Please select the correct material before saving the correction.');
        return;
      }
      setAiCorrection(correctedValue);
    }

    setIsVerifying(true);
    setError(null);

    try {
      const correctedValue = decision === 'CORRECTED' ? (aiCorrection || aiAnalysis.material || resource.category || '').trim() : aiAnalysis.material;
      const outcome = resolveVerificationOutcome({
        userDecision: decision,
        confidence: aiAnalysis.confidence,
        aiMaterial: aiAnalysis.material,
        aiCategory: aiAnalysis.category,
        aiCondition: aiAnalysis.condition,
        aiAction: aiAnalysis.recommendedAction,
        userMaterial: decision === 'CORRECTED' ? correctedValue : aiAnalysis.material,
        userCategory: decision === 'CORRECTED' ? correctedValue : aiAnalysis.category,
        userCondition: decision === 'CORRECTED' ? correctionCondition : aiAnalysis.condition,
        userAction: decision === 'CORRECTED' ? correctionAction : aiAnalysis.recommendedAction,
      });

      const verificationPayload: Resource['verification'] = {
        status: decision === 'REJECTED' ? 'REJECTED' : 'VERIFIED',
        verifiedBy: user?.id ?? null,
        verifiedAt: decision === 'REJECTED' ? null : new Date().toISOString(),
        userDecision: decision,
        correction: decision === 'REJECTED' ? null : outcome.correction,
        correctionReason: decision === 'CORRECTED' ? (verificationReason || 'User corrected AI prediction') : null,
      };

      const nextResource: Resource = {
        ...resource,
        category: decision === 'REJECTED' ? resource.category : (outcome.finalCategory as Resource['category']),
        condition: decision === 'REJECTED' ? resource.condition : (outcome.finalCondition as Resource['condition']),
        ai_analysis: { ...aiAnalysis, aiConfirmed: decision !== 'REJECTED' },
        ai_confirmed: decision !== 'REJECTED',
        verification: verificationPayload,
      };

      setResource(nextResource);
      setEditData(nextResource);
      setSuccess(true);
      setSuccessMessage(
        decision === 'REJECTED'
          ? '⚠️ Resource rejected. Please update the listing details and re-run AI analysis.'
          : decision === 'CORRECTED'
          ? '✅ Resource classification corrected and verified successfully.'
          : '✅ Resource verified. Finding suitable receivers...'
      );
      if (decision === 'CONFIRMED') {
        pushNotification('success', '✅ Your resource has been verified and is ready for matching.');
      }
      if (decision === 'CORRECTED') {
        pushNotification('success', '✏️ Your corrected resource classification has been saved.');
      }
      setAiCorrection('');
      setVerificationReason('');
      setShowCorrectionPanel(false);
      setFeedbackMode(null);

      await saveVerification(id, verificationPayload, resource.provider_id);
      await updateResource(id, {
        category: decision === 'REJECTED' ? resource.category : (outcome.finalCategory as Resource['category']),
        condition: decision === 'REJECTED' ? resource.condition : (outcome.finalCondition as Resource['condition']),
        ai_analysis: { ...aiAnalysis, aiConfirmed: decision !== 'REJECTED' },
        ai_confirmed: decision !== 'REJECTED',
        verification: verificationPayload,
      });

      const refreshed = await getResource(id);
      if (refreshed) {
        setResource(refreshed);
        setEditData(refreshed);
      }
      setShowFinalReview(false);
      if (decision === 'CONFIRMED') {
        setTimeout(() => {
          navigate('/receiver/discover');
        }, 1200);
      } else {
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate('/provider/listings')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Listings
        </button>

        {error && <Alert type="error" message={error} className="mb-6" />}
        {success && (
          <Alert
            type="success"
            message={successMessage}
            className="mb-6"
          />
        )}

        {notifications.length > 0 && (
          <div className="mb-6 space-y-2">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`rounded-md border px-4 py-3 text-sm font-medium ${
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

        {!loading && resource && (
          <>
            {/* Header */}
            <div className="flex justify-between items-start mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {resource.title}
                </h1>
                <div className="flex items-center gap-4">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                      resource.status
                    )}`}
                  >
                    {resource.status}
                  </span>
                  <p className="text-gray-600">
                    Created {new Date(resource.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              {isOwner && (
                <div className="flex gap-2">
                  {canEdit && (
                    <Button
                      onClick={() => setIsEditing(!isEditing)}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white"
                    >
                      {isEditing ? 'Cancel' : 'Edit'}
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Delete
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Content */}
              <div className="lg:col-span-2">
                {/* Image */}
                {resource.image_url && (
                  <Card className="p-6 mb-6">
                    <img
                      src={resource.image_url}
                      alt={resource.title}
                      className="w-full h-96 object-cover rounded-md"
                    />
                  </Card>
                )}

                {/* Description */}
                <Card className="p-6 mb-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Description
                  </h2>
                  {isEditing ? (
                    <textarea
                      value={editData?.description || ''}
                      onChange={(e) =>
                        setEditData({ ...editData, description: e.target.value })
                      }
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    />
                  ) : (
                    <p className="text-gray-700">
                      {resource.description || 'No description provided'}
                    </p>
                  )}
                </Card>

                {/* Details */}
                <Card className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Details</h2>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Category</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {resource.category}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Condition</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {resource.condition}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Quantity</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {isEditing ? (
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              value={editData?.quantity || ''}
                              onChange={(e) =>
                                setEditData({
                                  ...editData,
                                  quantity: parseFloat(e.target.value) || 0,
                                })
                              }
                              className="flex-1 max-w-xs"
                            />
                            <span className="text-gray-600">
                              {resource.unit}
                            </span>
                          </div>
                        ) : (
                          <>
                            {resource.quantity} {resource.unit}
                          </>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Location</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {resource.city}
                        {resource.area && `, ${resource.area}`}
                      </p>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Sidebar */}
              <div>
                {/* Availability */}
                <Card className="p-6 mb-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">
                    Availability
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
                        From
                      </p>
                      {isEditing ? (
                        <Input
                          type="date"
                          value={editData?.available_from?.split('T')[0] || ''}
                          onChange={(e) =>
                            setEditData({
                              ...editData,
                              available_from: new Date(e.target.value)
                                .toISOString()
                                .split('T')[0],
                            })
                          }
                        />
                      ) : (
                        <p className="text-gray-900 font-semibold">
                          {new Date(
                            resource.available_from
                          ).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
                        Until
                      </p>
                      {isEditing ? (
                        <Input
                          type="date"
                          value={editData?.available_until?.split('T')[0] || ''}
                          onChange={(e) =>
                            setEditData({
                              ...editData,
                              available_until: new Date(e.target.value)
                                .toISOString()
                                .split('T')[0],
                            })
                          }
                        />
                      ) : (
                        <p className="text-gray-900 font-semibold">
                          {new Date(
                            resource.available_until
                          ).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                <Card className="p-6 mb-6">
                  {!canVerify && (
                    <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
                      Access denied: You are not authorized to verify this resource.
                    </div>
                  )}
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">AI Resource Analysis</h3>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        aiAnalysis
                          ? getConfidenceStyles(aiAnalysis.confidence)
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {aiAnalysis ? `${Math.round(aiAnalysis.confidence * 100)}%` : 'Not analyzed'}
                    </span>
                  </div>

                  {aiAnalysis ? (
                    <div className="space-y-3 text-sm text-gray-700">
                      {!resource.image_url && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          ⚠️ No image uploaded. AI confidence is low. Please review or classify manually.
                        </div>
                      )}
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Material</p>
                        <p className="text-base font-semibold text-gray-900">{aiAnalysis.material}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Category</p>
                        <p className="text-base font-semibold text-gray-900">{aiAnalysis.category}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Condition</p>
                        <p className="text-base font-semibold text-gray-900">{aiAnalysis.condition}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Recommended Action</p>
                        <p className="text-base font-semibold text-gray-900">{aiAnalysis.recommendedAction}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Confidence</p>
                        <p className="text-base font-semibold text-gray-900">
                          {Math.round(aiAnalysis.confidence * 100)}%
                        </p>
                      </div>

                      {canVerify && <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowFinalReview(true);
                          }}
                          disabled={isVerifying}
                          className="bg-green-600 hover:bg-green-700 text-white text-sm"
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
                          className="bg-yellow-600 hover:bg-yellow-700 text-white text-sm"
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
                          className="bg-red-600 hover:bg-red-700 text-white text-sm"
                        >
                          Reject
                        </Button>
                      </div>}

                      {showCorrectionPanel && (
                        <div className="mt-3 space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Material</label>
                            <select
                              value={aiCorrection || aiAnalysis.material}
                              onChange={(e) => setAiCorrection(e.target.value)}
                              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                            >
                              <option value="Plastic">Plastic</option>
                              <option value="Cardboard">Cardboard</option>
                              <option value="Paper">Paper</option>
                              <option value="Glass">Glass</option>
                              <option value="Metal">Metal</option>
                              <option value="Food Waste">Food Waste</option>
                              <option value="E-Waste">E-Waste</option>
                              <option value="Textile">Textile</option>
                              <option value="Furniture">Furniture</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Reason for Correction</label>
                            <textarea
                              value={verificationReason}
                              onChange={(e) => setVerificationReason(e.target.value)}
                              rows={3}
                              placeholder="Explain the correction..."
                              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Condition</label>
                            <select
                              value={correctionCondition}
                              onChange={(e) => setCorrectionCondition(e.target.value)}
                              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                            >
                              <option value="New">New</option>
                              <option value="Reusable">Reusable</option>
                              <option value="Recyclable">Recyclable</option>
                              <option value="Damaged">Damaged</option>
                              <option value="Non-recyclable">Non-recyclable</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Recommended Action</label>
                            <select
                              value={correctionAction}
                              onChange={(e) => setCorrectionAction(e.target.value)}
                              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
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
                            className="w-full bg-slate-800 hover:bg-slate-900 text-white text-sm"
                          >
                            {isVerifying ? 'Saving...' : 'Save Correction'}
                          </Button>
                        </div>
                      )}

                      {canVerify && <div className="mt-4 border-t border-stone-200 pt-3">
                        <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">
                          Was this AI classification correct?
                        </p>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setShowFinalReview(true);
                            }}
                            disabled={isVerifying}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm"
                          >
                            👍 Yes
                          </Button>
                          <Button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setFeedbackMode('no');
                              setShowCorrectionPanel(true);
                              setAiCorrection(aiAnalysis.material || resource.category);
                            }}
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm"
                          >
                            👎 No
                          </Button>
                        </div>
                      </div>}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-gray-600">
                        This resource has not been analyzed yet. The AI can suggest the material, condition, and recommended action using the image and description.
                      </p>
                      <Button
                        onClick={handleAnalyzeAi}
                        disabled={analyzingAi}
                        className="w-full bg-green-600 hover:bg-green-700 text-white"
                      >
                        {analyzingAi ? 'Analyzing Resource...' : 'Analyze with AI'}
                      </Button>
                    </div>
                  )}
                </Card>

                {/* Verification status */}
                {isOwner && aiAnalysis && (
                  <Card className="p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Verification Status</h3>
                    <div className="space-y-2 text-sm text-gray-700">
                      <div className="flex items-center justify-between">
                        <span>AI confidence</span>
                        <span className={`font-semibold ${getConfidenceStyles(aiAnalysis.confidence)}`}>
                          {Math.round(aiAnalysis.confidence * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Verification state</span>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getVerificationStatusClasses(verificationState?.status ?? getVerificationStatus(aiAnalysis.confidence))}`}
                        >
                          {getVerificationStatusLabel(verificationState?.status ?? getVerificationStatus(aiAnalysis.confidence))}
                        </span>
                      </div>
                      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800 text-xs">
                        {aiAnalysis.confidence < 0.6
                          ? '⚠️ Low confidence: manual verification required before matching.'
                          : aiAnalysis.confidence < 0.85
                          ? '⚠️ Medium confidence: please review carefully before continuing.'
                          : '✓ High confidence: confirm or correct classification then continue.'}
                      </div>
                      {lowConfidence && (
                        <Button
                          onClick={() => setShowCorrectionPanel(true)}
                          className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                        >
                          Select Correct Category
                        </Button>
                      )}
                      {canProceedToMatching ? (
                        <Button
                          onClick={() => navigate('/receiver/discover')}
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                        >
                          Find Suitable Receivers
                        </Button>
                      ) : (
                        <div className="space-y-2">
                          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                            ⚠️ Please verify the resource classification before finding suitable receivers.
                          </div>
                          <Button
                            onClick={() => setShowCorrectionPanel(true)}
                            disabled={isUnverified}
                            className="w-full bg-slate-800 hover:bg-slate-900 text-white disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            Find Suitable Receivers
                            <span className="ml-2">🔒</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                )}

                {/* Status Actions */}
                {isOwner && (
                  <Card className="p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">
                      Status Actions
                    </h3>
                    <div className="space-y-2">
                      {resource.status === 'DRAFT' && (
                        <Button
                          onClick={() =>
                            handleStatusChange('AVAILABLE' as ResourceStatus)
                          }
                          disabled={loading}
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                        >
                          Publish Listing
                        </Button>
                      )}
                      {resource.status === 'AVAILABLE' && (
                        <>
                          <Button
                            onClick={() =>
                              handleStatusChange('CANCELLED' as ResourceStatus)
                            }
                            disabled={loading}
                            className="w-full bg-red-600 hover:bg-red-700 text-white"
                          >
                            Cancel Listing
                          </Button>
                        </>
                      )}
                      {['MATCHED', 'PICKUP_REQUESTED'].includes(
                        resource.status
                      ) && (
                        <Button
                          onClick={() =>
                            handleStatusChange('COLLECTED' as ResourceStatus)
                          }
                          disabled={loading}
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                        >
                          Mark as Collected
                        </Button>
                      )}
                      {resource.status === 'COLLECTED' && (
                        <Button
                          onClick={() =>
                            handleStatusChange('COMPLETED' as ResourceStatus)
                          }
                          disabled={loading}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Complete Exchange
                        </Button>
                      )}
                    </div>
                  </Card>
                )}

                {/* Edit Save Button */}
                {isEditing && (
                  <Card className="p-6">
                    <Button
                      onClick={handleEdit}
                      disabled={loading}
                      className="w-full bg-green-600 hover:bg-green-700 text-white mb-2"
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </Card>
                )}
              </div>
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <Card className="max-w-md p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    Delete Listing?
                  </h3>
                  <p className="text-gray-600 mb-6">
                    This action cannot be undone. Are you sure you want to delete
                    this listing?
                  </p>
                  <div className="flex gap-4">
                    <Button
                      onClick={() => setShowDeleteConfirm(false)}
                      disabled={loading}
                      className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-900"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleDelete}
                      disabled={loading}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                    >
                      {loading ? 'Deleting...' : 'Delete'}
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </>
        )}

        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading resource...</p>
          </div>
        )}
      </div>

      {showFinalReview && finalReviewSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white shadow-2xl">
            <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-4 text-center">
              <p className="text-xl font-bold text-emerald-900">FINAL RESOURCE REVIEW</p>
            </div>
            <div className="space-y-3 px-6 py-5 text-sm text-gray-700">
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">Resource:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.resourceTitle}</span></div>
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">Quantity:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.quantity}</span></div>
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">Location:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.location}</span></div>
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">Availability:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.availability}</span></div>
              <div className="my-3 border-t border-dashed border-gray-200" />
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">AI Material:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.aiMaterial}</span></div>
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">AI Condition:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.aiCondition}</span></div>
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">AI Action:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.aiAction}</span></div>
              <div className="flex justify-between gap-3"><span className="font-medium text-gray-500">Confidence:</span><span className="text-right font-semibold text-gray-900">{finalReviewSummary.confidencePercent}%</span></div>
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm font-medium text-amber-900">
                Everything looks correct?
              </div>
            </div>
            <div className="flex gap-3 border-t border-gray-200 px-5 py-4">
              <Button
                type="button"
                onClick={() => setShowFinalReview(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800"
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
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isVerifying ? 'Verifying...' : 'VERIFY & CONTINUE'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
