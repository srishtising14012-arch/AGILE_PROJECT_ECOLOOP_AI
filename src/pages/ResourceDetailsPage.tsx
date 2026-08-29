import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getResource,
  updateResource,
  deleteResource,
  updateResourceStatus,
} from '@/lib/resourceService';
import type { Resource, ResourceStatus } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import Input from '@/components/ui/Input';

export default function ResourceDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<Resource> | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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
  const canEdit = isOwner && ['DRAFT', 'AVAILABLE'].includes(resource.status);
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

  const handleEdit = async () => {
    if (!editData || !id) return;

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
        
        // Refresh resource data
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
      
      // Refresh resource data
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
            message="Resource updated successfully!"
            className="mb-6"
          />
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
    </div>
  );
}
