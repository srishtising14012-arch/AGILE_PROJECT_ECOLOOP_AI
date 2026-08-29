import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAvailableResources } from '@/lib/resourceService';
import type { Resource, ResourceCategory } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';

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

export default function DiscoverResourcesPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [resources, setResources] = useState<Resource[]>([]);
  const [filteredResources, setFilteredResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState({
    category: '',
    city: '',
    condition: '',
    searchQuery: '',
  });

  useEffect(() => {
    const fetchResources = async () => {
      try {
        // Fetch all AVAILABLE resources (no filters for initial load)
        const allResources = await getAvailableResources();
        setResources(allResources);
        setFilteredResources(allResources);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load resources'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchResources();
  }, []);

  useEffect(() => {
    let result = resources;

    if (filters.category) {
      result = result.filter((r) => r.category === filters.category);
    }

    if (filters.city) {
      result = result.filter(
        (r) =>
          r.city.toLowerCase().includes(filters.city.toLowerCase()) ||
          r.area?.toLowerCase().includes(filters.city.toLowerCase())
      );
    }

    if (filters.condition) {
      result = result.filter((r) => r.condition === filters.condition);
    }

    if (filters.searchQuery) {
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(filters.searchQuery.toLowerCase()) ||
          r.description
            .toLowerCase()
            .includes(filters.searchQuery.toLowerCase())
      );
    }

    setFilteredResources(result);
  }, [filters, resources]);

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      city: '',
      condition: '',
      searchQuery: '',
    });
  };

  const handleViewDetails = (resourceId: string) => {
    navigate(`/receiver/resource/${resourceId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate('/receiver')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Discover Resources
          </h1>
          <p className="text-gray-600">
            Browse available waste and surplus resources from providers
          </p>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Filters */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-4">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Filters</h3>

              {/* Search */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Search
                </label>
                <Input
                  type="text"
                  name="searchQuery"
                  value={filters.searchQuery}
                  onChange={handleFilterChange}
                  placeholder="Resource name..."
                />
              </div>

              {/* Category */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <Select
                  name="category"
                  value={filters.category}
                  onChange={handleFilterChange}
                  options={[
                    { value: '', label: 'All Categories' },
                    ...RESOURCE_CATEGORIES.map((cat) => ({
                      value: cat,
                      label: cat,
                    })),
                  ]}
                />
              </div>

              {/* City */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                <Input
                  type="text"
                  name="city"
                  value={filters.city}
                  onChange={handleFilterChange}
                  placeholder="City or area..."
                />
              </div>

              {/* Condition */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Condition
                </label>
                <Select
                  name="condition"
                  value={filters.condition}
                  onChange={handleFilterChange}
                  options={[
                    { value: '', label: 'All Conditions' },
                    { value: 'New', label: 'New' },
                    { value: 'Good', label: 'Good' },
                    { value: 'Used - Reusable', label: 'Used - Reusable' },
                    { value: 'Damaged', label: 'Damaged' },
                    { value: 'For Recycling', label: 'For Recycling' },
                    { value: 'For Disposal', label: 'For Disposal' },
                  ]}
                />
              </div>

              <Button
                onClick={clearFilters}
                className="w-full bg-gray-300 hover:bg-gray-400 text-gray-900"
              >
                Clear Filters
              </Button>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {!loading && (
              <div>
                <p className="text-gray-600 mb-6">
                  Found {filteredResources.length} resource
                  {filteredResources.length !== 1 ? 's' : ''}
                </p>

                {filteredResources.length === 0 ? (
                  <Card className="p-12 text-center">
                    <p className="text-gray-500 mb-4">
                      No resources found matching your filters
                    </p>
                    <Button
                      onClick={clearFilters}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      Clear Filters
                    </Button>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredResources.map((resource) => (
                      <Card
                        key={resource.id}
                        className="p-6 hover:shadow-lg transition-shadow"
                      >
                        {resource.image_url && (
                          <img
                            src={resource.image_url}
                            alt={resource.title}
                            className="w-full h-48 object-cover rounded-md mb-4"
                          />
                        )}

                        <div className="mb-4">
                          <h3 className="text-lg font-bold text-gray-900 mb-2">
                            {resource.title}
                          </h3>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl font-bold text-gray-900">
                              {resource.quantity}
                              <span className="text-sm text-gray-600 ml-1">
                                {resource.unit}
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm text-gray-600 mb-4">
                          <div>
                            <span className="font-medium">Category:</span>{' '}
                            {resource.category}
                          </div>
                          <div>
                            <span className="font-medium">Condition:</span>{' '}
                            {resource.condition}
                          </div>
                          <div>
                            <span className="font-medium">Location:</span>{' '}
                            {resource.city}
                            {resource.area && `, ${resource.area}`}
                          </div>
                          <div>
                            <span className="font-medium">Available:</span>{' '}
                            {new Date(
                              resource.available_from
                            ).toLocaleDateString()}{' '}
                            -{' '}
                            {new Date(
                              resource.available_until
                            ).toLocaleDateString()}
                          </div>
                        </div>

                        <div className="border-t pt-4">
                          <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                            {resource.description || 'No description provided'}
                          </p>
                          <Button
                            onClick={() => handleViewDetails(resource.id)}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            View Details
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {loading && (
              <div className="text-center py-12">
                <p className="text-gray-500">Loading resources...</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
