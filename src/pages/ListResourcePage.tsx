import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { createResource } from '@/lib/resourceService';
import type { ResourceCategory, ResourceCondition, ResourceUnit } from '@/lib/types';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Alert from '@/components/ui/Alert';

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

export default function ListResourcePage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    category: 'Other' as ResourceCategory,
    quantity: '',
    unit: 'kg' as ResourceUnit,
    condition: 'Good' as ResourceCondition,
    description: '',
    city: profile?.city || '',
    area: '',
    available_from: new Date().toISOString().split('T')[0],
    available_until: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setPreviewImage(null);
  };

  const validateForm = (): boolean => {
    setError(null);

    if (!formData.title.trim()) {
      setError('Resource name is required');
      return false;
    }

    const quantity = parseFloat(formData.quantity);
    if (isNaN(quantity) || quantity <= 0) {
      setError('Quantity must be a positive number');
      return false;
    }

    if (!formData.condition) {
      setError('Condition is required');
      return false;
    }

    if (!formData.city.trim()) {
      setError('City is required');
      return false;
    }

    const fromDate = new Date(formData.available_from);
    const untilDate = new Date(formData.available_until);

    if (fromDate >= untilDate) {
      setError('Available until date must be after available from date');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !profile) {
      setError('You must be logged in');
      return;
    }

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const resourceData = {
        title: formData.title,
        category: formData.category,
        quantity: parseFloat(formData.quantity),
        unit: formData.unit,
        condition: formData.condition,
        description: formData.description,
        image_url: previewImage || null,
        city: formData.city,
        area: formData.area || null,
        available_from: formData.available_from,
        available_until: formData.available_until,
      };

      const resource = await createResource(user.id, resourceData);
      
      setSuccess(true);
      setTimeout(() => {
        navigate(`/provider/listings/${resource.id}`);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate('/provider')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">List a Resource</h1>
          <p className="text-gray-600">
            Share your waste or surplus resource to help others and earn eco points
          </p>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}
        {success && (
          <Alert
            type="success"
            message="Resource listing created successfully! Redirecting..."
            className="mb-6"
          />
        )}

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Resource Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resource Name *
              </label>
              <Input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Cardboard Boxes, Food Waste, Plastic Bottles"
                disabled={loading}
              />
            </div>

            {/* Category and Condition */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <Select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  disabled={loading}
                  options={RESOURCE_CATEGORIES.map((cat) => ({
                    value: cat,
                    label: cat,
                  }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Condition *
                </label>
                <Select
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                  disabled={loading}
                  options={RESOURCE_CONDITIONS.map((cond) => ({
                    value: cond,
                    label: cond,
                  }))}
                />
              </div>
            </div>

            {/* Quantity and Unit */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity *
                </label>
                <Input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  placeholder="e.g., 25"
                  step="0.1"
                  min="0"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit *
                </label>
                <Select
                  name="unit"
                  value={formData.unit}
                  onChange={handleInputChange}
                  disabled={loading}
                  options={RESOURCE_UNITS.map((unit) => ({
                    value: unit,
                    label: unit,
                  }))}
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Describe the material, condition, and any other relevant details..."
                rows={4}
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Image
              </label>
              {previewImage ? (
                <div className="relative">
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="w-full h-64 object-cover rounded-md border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    disabled={loading}
                    className="mt-2 text-sm text-red-600 hover:text-red-800 disabled:text-gray-400"
                  >
                    Remove Image
                  </button>
                </div>
              ) : (
                <label className="block border-2 border-dashed border-gray-300 rounded-md p-6 text-center cursor-pointer hover:border-green-500 transition-colors">
                  <div className="text-gray-500">
                    <div className="text-2xl mb-2">📷</div>
                    <p className="text-sm">Click to upload a photo</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={loading}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City *
                </label>
                <Input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="e.g., Vellore"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Area/Locality
                </label>
                <Input
                  type="text"
                  name="area"
                  value={formData.area}
                  onChange={handleInputChange}
                  placeholder="e.g., Katpadi"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Availability Dates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Available From *
                </label>
                <Input
                  type="date"
                  name="available_from"
                  value={formData.available_from}
                  onChange={handleInputChange}
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Available Until *
                </label>
                <Input
                  type="date"
                  name="available_until"
                  value={formData.available_until}
                  onChange={handleInputChange}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              >
                {loading ? 'Creating Listing...' : 'Create Listing'}
              </Button>
              <Button
                type="button"
                onClick={() => navigate('/provider/dashboard')}
                disabled={loading}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-900"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
