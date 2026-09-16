import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getResource } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';

export default function ResourceViewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showInterestForm, setShowInterestForm] = useState(false);
  const [formData, setFormData] = useState({
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchResource = async () => {
      try {
        const data = await getResource(id);
        if (!data) {
          setError('Resource not found');
        } else if (data.status !== 'AVAILABLE') {
          setError('This resource is no longer available');
        } else if (data.verification?.status !== 'VERIFIED') {
          setError('This resource is awaiting verification and cannot enter the matching flow yet.');
        } else {
          setResource(data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load resource');
      } finally {
        setLoading(false);
      }
    };

    fetchResource();
  }, [id]);

  const handleSubmitInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      // TODO: Implement request/interest functionality in Module 4
      // For now, just show a success message
      setSuccessMessage('Your interest has been sent successfully.');
      setShowInterestForm(false);
      setTimeout(() => {
        navigate('/receiver/dashboard');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit interest');
    } finally {
      setSubmitting(false);
    }
  };

  if (!resource && !loading && !error) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate('/receiver/discover')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Resources
        </button>

        {error && <Alert type="error" message={error} className="mb-6" />}
        {successMessage && (
          <Alert type="success" message={successMessage} className="mb-6" />
        )}

        {!loading && resource && (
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

              {/* Title and Basic Info */}
              <Card className="p-6 mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  {resource.title}
                </h1>
                <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Quantity</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {resource.quantity} {resource.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Available</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {new Date(resource.available_from).toLocaleDateString()} -
                      <br />
                      {new Date(resource.available_until).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Description */}
              <Card className="p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  Description
                </h2>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {resource.description || 'No description provided'}
                </p>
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
                    <p className="text-sm text-gray-600 mb-1">Location</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {resource.city}
                      {resource.area && `, ${resource.area}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Coordinates</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {resource.latitude && resource.longitude ? (
                        <>
                          {resource.latitude.toFixed(4)},{' '}
                          {resource.longitude.toFixed(4)}
                        </>
                      ) : (
                        'Not specified'
                      )}
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Sidebar */}
            <div>
              {/* Provider Info */}
              <Card className="p-6 mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Provider
                </h3>
                <p className="text-gray-600 mb-4">
                  Provider ID: {resource.provider_id}
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Listed on{' '}
                  {new Date(resource.created_at).toLocaleDateString()}
                </p>
              </Card>

              {/* Interest Form */}
              <Card className="p-6">
                {showInterestForm ? (
                  <form onSubmit={handleSubmitInterest} className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-900">
                      Express Interest
                    </h3>
                    <textarea
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ message: e.target.value })
                      }
                      placeholder="Tell the provider why you're interested in this resource..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      >
                        {submitting ? 'Sending...' : 'Send Interest'}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setShowInterestForm(false)}
                        disabled={submitting}
                        className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-900"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Button
                    onClick={() => setShowInterestForm(true)}
                    className="w-full bg-green-600 hover:bg-green-700 text-white mb-2"
                  >
                    Express Interest
                  </Button>
                )}
                <p className="text-xs text-gray-500 text-center mt-4">
                  Module 4 will enable direct requests
                </p>
              </Card>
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
