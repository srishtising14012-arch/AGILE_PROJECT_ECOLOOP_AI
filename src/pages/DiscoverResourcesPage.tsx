import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import { getAvailableResources } from '@/lib/resourceService';
import type { Resource, ResourceCategory } from '@/lib/types';
import {
  distanceBetweenCoordinates,
  filterByDistance,
  getCurrentPosition,
  isValidCoordinates,
  type Coordinates,
} from '@/lib/location';
import LocationMap from '@/components/LazyLocationMap';
import type { MapResource } from '@/components/LocationMap';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { getSavedResourceIds, removeSavedResource, saveResource } from '@/lib/savedResourceService';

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
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]);
  const [filteredResources, setFilteredResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Coordinates | null>(null);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [savedResourceIds, setSavedResourceIds] = useState<Set<string>>(new Set());
  const [savingResourceId, setSavingResourceId] = useState<string | null>(null);
  const supplierId = searchParams.get('supplier');

  const [filters, setFilters] = useState({
    category: '',
    city: '',
    condition: '',
    exchangeType: '',
    searchQuery: '',
    maxDistance: '',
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
    if (!user) {
      setSavedResourceIds(new Set());
      return;
    }
    getSavedResourceIds(user.id)
      .then((ids) => setSavedResourceIds(new Set(ids)))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not load saved-item status.'));
  }, [user]);

  useEffect(() => {
    let result = resources.filter((resource) => resource.provider_id !== user?.id);
    if (supplierId) result = result.filter((resource) => resource.provider_id === supplierId);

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

    if (filters.exchangeType) {
      result = result.filter((r) => (r.exchange_type || 'Giveaway') === filters.exchangeType);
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

    if (filters.maxDistance && currentLocation) {
      const maximumDistance = Number(filters.maxDistance);
      result = filterByDistance(result, currentLocation, maximumDistance);
    }

    setFilteredResources(result);
  }, [currentLocation, filters, resources, supplierId, user?.id]);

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
      exchangeType: '',
      searchQuery: '',
      maxDistance: '',
    });
  };

  const handleViewDetails = (resourceId: string) => {
    navigate(`/receiver/resource/${resourceId}`);
  };

  const handleToggleSaved = async (resource: Resource) => {
    if (!user || savingResourceId) return;
    setSavingResourceId(resource.id);
    setError(null);
    try {
      if (savedResourceIds.has(resource.id)) {
        await removeSavedResource(user.id, resource.id);
        setSavedResourceIds((current) => {
          const next = new Set(current);
          next.delete(resource.id);
          return next;
        });
      } else {
        await saveResource(user.id, resource);
        setSavedResourceIds((current) => new Set(current).add(resource.id));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update saved items.');
    } finally {
      setSavingResourceId(null);
    }
  };

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      setCurrentLocation(await getCurrentPosition());
    } catch (err) {
      setLocationError(err instanceof Error ? err.message : 'Could not determine your location.');
    } finally {
      setLocating(false);
    }
  };

  const mappedResources: MapResource[] = filteredResources.flatMap((resource) => {
    if (
      !resource.location_confirmed ||
      resource.latitude === null ||
      resource.longitude === null ||
      !isValidCoordinates({ latitude: resource.latitude, longitude: resource.longitude })
    ) return [];
    return [{
      id: resource.id,
      title: resource.title,
      category: resource.category,
      city: `${resource.area ? `${resource.area}, ` : ''}${resource.city} (approximate)`,
      latitude: resource.latitude,
      longitude: resource.longitude,
    }];
  });

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full">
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
            <h1 className="font-display text-3xl font-extrabold text-stone-900 mb-2 kinetic-word">
            {supplierId ? 'Supplier Resources' : 'Discover Resources'}
          </h1>
          <p className="text-stone-600">
            Browse available waste and surplus resources from listers
          </p>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Filters */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-4 panel-glow">
              <h3 className="font-display text-lg font-bold text-stone-900 mb-4">Filters</h3>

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

              {/* Exchange / Listing Type */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Exchange / Listing Type
                </label>
                <Select
                  name="exchangeType"
                  value={filters.exchangeType}
                  onChange={handleFilterChange}
                  options={[
                    { value: '', label: 'All Listing Types' },
                    { value: 'Giveaway', label: '🎁 Free Giveaways' },
                    { value: 'Borrow', label: '🔄 For Borrow' },
                    { value: 'Sale', label: '💰 For Sale' },
                    { value: 'Exchange', label: '🔁 For Exchange' },
                  ]}
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Maximum distance
                </label>
                <Select
                  name="maxDistance"
                  value={filters.maxDistance}
                  onChange={handleFilterChange}
                  options={[
                    { value: '', label: 'Any distance' },
                    { value: '5', label: 'Within 5 km' },
                    { value: '10', label: 'Within 10 km' },
                    { value: '25', label: 'Within 25 km' },
                    { value: '50', label: 'Within 50 km' },
                    { value: '100', label: 'Within 100 km' },
                  ]}
                />
                <Button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={locating}
                  className="mt-2 w-full"
                >
                  {locating ? 'Finding location...' : currentLocation ? 'Update My Location' : 'Use My Location'}
                </Button>
                {locationError && <p role="alert" className="mt-2 text-xs text-red-700">{locationError}</p>}
                {filters.maxDistance && !currentLocation && (
                  <p className="mt-2 text-xs text-amber-800">Allow location access to filter by distance.</p>
                )}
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
                {mappedResources.length > 0 && (
                  <Card className="mb-6 p-4 sm:p-6">
                    <div className="mb-4">
                      <h2 className="text-xl font-bold text-gray-900">Nearby resources</h2>
                      <p className="text-sm text-gray-600">
                        Lister pins are approximate. Your location is visible only in this browser session.
                      </p>
                    </div>
                    <LocationMap
                      resources={mappedResources}
                      currentLocation={currentLocation}
                      selectedResourceId={selectedResourceId}
                      onSelectResource={setSelectedResourceId}
                    />
                  </Card>
                )}
                {/* Horizontal Quick Filter Pills */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { key: '', label: 'All Items' },
                      { key: 'Giveaway', label: '🎁 Free Giveaways' },
                      { key: 'Borrow', label: '🔄 For Borrow' },
                      { key: 'Sale', label: '💰 For Sale' },
                      { key: 'Exchange', label: '🔁 Exchanges' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setFilters((prev) => ({ ...prev, exchangeType: tab.key }))}
                        className={`rounded-full px-5 py-2 text-sm font-bold transition-all cursor-pointer shadow-xs ${
                          filters.exchangeType === tab.key
                            ? 'bg-[#5B9FE6] text-white shadow-md shadow-[#5B9FE6]/30'
                            : 'bg-[#F8FAFC] text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-stone-200/80'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-stone-500 font-medium">
                    Found {filteredResources.length} resource{filteredResources.length !== 1 ? 's' : ''}
                  </p>
                </div>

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

                        {/* Exchange Type Badge */}
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          {(!resource.exchange_type || resource.exchange_type === 'Giveaway') && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                              🎁 Free Giveaway
                            </span>
                          )}
                          {resource.exchange_type === 'Borrow' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700 border border-sky-200">
                              🔄 For Borrow · {resource.borrow_days || 7} days
                            </span>
                          )}
                          {resource.exchange_type === 'Sale' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
                              💰 Sale · ₹{resource.price ?? 0}
                            </span>
                          )}
                          {resource.exchange_type === 'Exchange' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-700 border border-purple-200">
                              🔁 For Exchange
                            </span>
                          )}
                        </div>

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
                          {resource.exchange_type === 'Borrow' && (
                            <div className="text-sky-700 font-semibold">
                              <span className="font-medium text-gray-700">Borrow Duration:</span> up to {resource.borrow_days || 7} days
                            </div>
                          )}
                          {resource.exchange_type === 'Sale' && (
                            <div className="text-amber-800 font-semibold">
                              <span className="font-medium text-gray-700">Price:</span> ₹{resource.price ?? 0}
                            </div>
                          )}
                          {resource.exchange_type === 'Exchange' && resource.exchange_item && (
                            <div className="text-purple-700 font-semibold">
                              <span className="font-medium text-gray-700">Wanted in Exchange:</span> {resource.exchange_item}
                            </div>
                          )}
                          <div>
                            <span className="font-medium">Condition:</span>{' '}
                            {resource.condition}
                          </div>
                          <div>
                            <span className="font-medium">Location:</span>{' '}
                            {resource.city}
                            {resource.area && `, ${resource.area}`}
                          </div>
                          {currentLocation && resource.location_confirmed &&
                            resource.latitude !== null && resource.longitude !== null &&
                            isValidCoordinates({ latitude: resource.latitude, longitude: resource.longitude }) && (
                              <div>
                                <span className="font-medium">Approx. distance:</span>{' '}
                                {distanceBetweenCoordinates(currentLocation, {
                                  latitude: resource.latitude,
                                  longitude: resource.longitude,
                                }).toFixed(1)} km
                              </div>
                            )}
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
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleViewDetails(resource.id)}
                              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              View Details
                            </Button>
                            <Button
                              variant="outline"
                              aria-label={savedResourceIds.has(resource.id) ? `Unsave ${resource.title}` : `Save ${resource.title}`}
                              loading={savingResourceId === resource.id}
                              onClick={() => void handleToggleSaved(resource)}
                            >
                              <Heart size={17} className={savedResourceIds.has(resource.id) ? 'fill-rose-500 text-rose-500' : ''} />
                              <span className="hidden sm:inline">{savedResourceIds.has(resource.id) ? 'Saved' : 'Save item'}</span>
                            </Button>
                          </div>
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
