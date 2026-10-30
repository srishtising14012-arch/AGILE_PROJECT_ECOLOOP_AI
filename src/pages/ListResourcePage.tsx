import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  UploadCloud,
  Eye,
  Maximize2,
  Trash2,
  RefreshCw,
  Sparkles,
  MapPin,
  Calendar,
  X,
  Package,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { createResource, createResourceSubmissionId } from '@/lib/resourceService';
import { compressImageFile } from '@/lib/imageUtils';
import type { ExchangeType, ResourceCategory, ResourceCondition, ResourceUnit } from '@/lib/types';
import type { ResourceLocation } from '@/lib/location';
import LocationMap from '@/components/LazyLocationMap';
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
  const [submissionId] = useState(createResourceSubmissionId);
  const submitting = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<ResourceLocation | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showFullImageModal, setShowFullImageModal] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: 'Other' as ResourceCategory,
    quantity: '',
    unit: 'kg' as ResourceUnit,
    condition: 'Good' as ResourceCondition,
    exchange_type: 'Giveaway' as ExchangeType,
    price: '',
    borrow_days: '7',
    exchange_item: '',
    description: '',
    city: profile?.city || '',
    area: '',
    available_from: new Date().toISOString().split('T')[0],
    available_until: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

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

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const processImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, WEBP, etc.)');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 1200, 0.72);
      setPreviewImage(compressed);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processImageFile(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processImageFile(file);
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

    if (formData.exchange_type === 'Sale') {
      const priceVal = parseFloat(formData.price);
      if (isNaN(priceVal) || priceVal < 0) {
        setError('Please enter a valid price for Sale.');
        return false;
      }
    }

    if (formData.exchange_type === 'Borrow') {
      const borrowVal = parseInt(formData.borrow_days, 10);
      if (isNaN(borrowVal) || borrowVal < 1 || borrowVal > 90) {
        setError('Borrow duration must be between 1 and 90 days.');
        return false;
      }
    }

    if (formData.exchange_type === 'Exchange' && !formData.exchange_item.trim()) {
      setError('Please specify what item you want in exchange.');
      return false;
    }

    if (!formData.city.trim()) {
      setError('City is required');
      return false;
    }

    if (!selectedLocation) {
      setError('Search for or select a confirmed pickup location on the map.');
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
    if (submitting.current) return;

    if (!user || !profile) {
      setError('You must be logged in');
      return;
    }

    if (!validateForm()) {
      return;
    }
    const location = selectedLocation;
    if (!location) {
      setError('Search for or select a confirmed pickup location on the map.');
      return;
    }

    submitting.current = true;
    setLoading(true);
    setError(null);
    let created = false;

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
        address: location.address,
        latitude: location.latitude,
        longitude: location.longitude,
        available_from: formData.available_from,
        available_until: formData.available_until,
        exchange_type: formData.exchange_type,
        price: formData.exchange_type === 'Sale' ? parseFloat(formData.price) : null,
        borrow_days: formData.exchange_type === 'Borrow' ? parseInt(formData.borrow_days, 10) : null,
        exchange_item: formData.exchange_type === 'Exchange' ? formData.exchange_item.trim() : null,
      };

      const resource = await createResource(user.id, resourceData, submissionId);

      created = true;
      setSuccess(true);
      setTimeout(() => {
        navigate(`/provider/listings/${resource.id}`);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create listing');
    } finally {
      setLoading(false);
      if (!created) submitting.current = false;
    }
  };

  // Helper for exchange type badge in preview
  const renderPreviewExchangeBadge = () => {
    switch (formData.exchange_type) {
      case 'Giveaway':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs">
            🎁 Free Giveaway
          </span>
        );
      case 'Borrow':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#1E4E8C] border border-[#88BDF2] shadow-xs">
            🔄 Borrow · {formData.borrow_days || 7}d max
          </span>
        );
      case 'Sale':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 shadow-xs">
            💰 Sale · ₹{formData.price || '0'}
          </span>
        );
      case 'Exchange':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-900 border border-purple-300 shadow-xs">
            🔁 Exchange · {formData.exchange_item ? formData.exchange_item.slice(0, 20) + (formData.exchange_item.length > 20 ? '...' : '') : 'Item Swap'}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen mesh-pattern py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate('/provider')}
          className="mb-6 inline-flex items-center gap-2 text-forest-700 hover:text-forest-800 font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        {/* Header Banner */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-extrabold text-stone-900 mb-1 kinetic-word">
                List a Resource
              </h1>
              <p className="text-stone-600">
                Share surplus items, materials, or equipment with fellow students and campus members
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-semibold">
              <Sparkles size={14} className="text-forest-600" />
              Split Studio & Preview
            </div>
          </div>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}
        {success && (
          <Alert
            type="success"
            message="Resource listing created successfully! Redirecting..."
            className="mb-6"
          />
        )}

        {/* 50/50 Split Grid Form */}
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            
            {/* ============================================================== */}
            {/* LEFT HALF: Resource Details Form                               */}
            {/* ============================================================== */}
            <Card className="p-6 sm:p-8 panel-glow space-y-6">
              <div className="border-b border-stone-200 pb-4">
                <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Package size={20} className="text-forest-600" />
                  Resource Specifications
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Fill in the details about what material or item you are providing
                </p>
              </div>

              {/* Resource Name */}
              <div>
                <label className="block text-sm font-bold text-stone-800 mb-1">
                  Resource Name <span className="text-forest-600">*</span>
                </label>
                <Input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="e.g., Engineering Drafting Board, Cardboard Boxes, Lab Coat"
                  disabled={loading}
                  className="bg-white text-[#0F172A] font-semibold"
                />
              </div>

              {/* Category and Condition */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1">
                    Category <span className="text-forest-600">*</span>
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
                  <label className="block text-sm font-bold text-stone-800 mb-1">
                    Condition <span className="text-forest-600">*</span>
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

              {/* Exchange / Listing Type */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-stone-900">
                  Listing Type (Exchange Mode) <span className="text-forest-600">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { type: 'Giveaway', label: 'Giveaway', icon: '🎁', desc: 'Free at ₹0' },
                    { type: 'Borrow', label: 'Borrow', icon: '🔄', desc: 'Temporary loan' },
                    { type: 'Sale', label: 'Sale', icon: '💰', desc: 'Fair price' },
                    { type: 'Exchange', label: 'Exchange', icon: '🔁', desc: 'Item swap' },
                  ].map((opt) => (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, exchange_type: opt.type as ExchangeType }))}
                      className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition text-center cursor-pointer ${
                        formData.exchange_type === opt.type
                          ? 'border-[#2D72C4] bg-[#F0F7FD] shadow-md shadow-[#88BDF2]/20 font-bold'
                          : 'border-stone-200 bg-white hover:border-stone-300 font-medium'
                      }`}
                    >
                      <span className="text-2xl">{opt.icon}</span>
                      <span className="mt-1 text-sm text-stone-900 font-bold">{opt.label}</span>
                      <span className="text-[11px] text-stone-500">{opt.desc}</span>
                    </button>
                  ))}
                </div>

                {/* Conditional fields based on exchange type */}
                {formData.exchange_type === 'Borrow' && (
                  <div className="p-4 rounded-2xl bg-[#F0F7FD] border border-[#88BDF2]/50 animate-fadeIn">
                    <label htmlFor="list-borrowDays" className="block text-sm font-bold text-[#1E4E8C] mb-1">
                      Borrow Duration (days) <span className="text-[#2D72C4]">*</span>
                    </label>
                    <Input
                      id="list-borrowDays"
                      type="number"
                      name="borrow_days"
                      value={formData.borrow_days}
                      onChange={handleInputChange}
                      placeholder="e.g. 7"
                      min="1"
                      max="90"
                      disabled={loading}
                      className="bg-white text-[#0F172A] font-semibold"
                    />
                    <p className="mt-1 text-xs text-stone-600">How long can someone borrow this item before returning?</p>
                  </div>
                )}

                {formData.exchange_type === 'Sale' && (
                  <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300/80 animate-fadeIn">
                    <label htmlFor="list-price" className="block text-sm font-bold text-amber-900 mb-1">
                      Sale Price (₹) <span className="text-amber-600">*</span>
                    </label>
                    <Input
                      id="list-price"
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleInputChange}
                      placeholder="e.g. 150"
                      min="0"
                      step="1"
                      disabled={loading}
                      className="bg-white text-[#0F172A] font-semibold"
                    />
                    <p className="mt-1 text-xs text-amber-800">Enter fair second-hand or reclaimed price in Indian Rupees (₹).</p>
                  </div>
                )}

                {formData.exchange_type === 'Exchange' && (
                  <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-300/80 animate-fadeIn">
                    <label htmlFor="list-exchangeItem" className="block text-sm font-bold text-purple-900 mb-1">
                      Item Wanted in Exchange <span className="text-purple-600">*</span>
                    </label>
                    <Input
                      id="list-exchangeItem"
                      type="text"
                      name="exchange_item"
                      value={formData.exchange_item}
                      onChange={handleInputChange}
                      placeholder="e.g. Looking for packing cardboard, electronics, or books..."
                      maxLength={150}
                      disabled={loading}
                      className="bg-white text-[#0F172A] font-semibold"
                    />
                    <p className="mt-1 text-xs text-purple-800">Specify what items or materials you would like to swap with.</p>
                  </div>
                )}
              </div>

              {/* Quantity and Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1">
                    Quantity <span className="text-forest-600">*</span>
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
                    className="bg-white text-[#0F172A] font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1">
                    Unit <span className="text-forest-600">*</span>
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
                <label className="block text-sm font-bold text-stone-800 mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe the material, dimensions, condition notes, and any other relevant details..."
                  rows={3}
                  disabled={loading}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-forest-500 focus:border-forest-500 disabled:bg-gray-50 disabled:text-gray-500 bg-white text-[#0F172A] font-medium placeholder:text-stone-400"
                />
              </div>

              {/* Pickup location */}
              <div className="space-y-2 pt-2">
                <div>
                  <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                    <MapPin size={16} className="text-forest-600" />
                    Pickup Location <span className="text-forest-600">*</span>
                  </h3>
                  <p className="text-xs text-stone-500">
                    Search or pin the pickup location on the campus map. Approximate marker is shown publicly.
                  </p>
                </div>
                <LocationMap value={selectedLocation} onChange={setSelectedLocation} />
              </div>

              {/* Public city and area */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1">
                    City <span className="text-forest-600">*</span>
                  </label>
                  <Input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="e.g., Vellore"
                    disabled={loading}
                    className="bg-white text-[#0F172A] font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1">
                    Area / Locality / Hostel
                  </label>
                  <Input
                    type="text"
                    name="area"
                    value={formData.area}
                    onChange={handleInputChange}
                    placeholder="e.g., Mens Hostel Block D"
                    disabled={loading}
                    className="bg-white text-[#0F172A] font-semibold"
                  />
                </div>
              </div>

              {/* Availability Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1 flex items-center gap-1">
                    <Calendar size={14} className="text-stone-500" />
                    Available From <span className="text-forest-600">*</span>
                  </label>
                  <Input
                    type="date"
                    name="available_from"
                    value={formData.available_from}
                    onChange={handleInputChange}
                    disabled={loading}
                    className="bg-white text-[#0F172A] font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1 flex items-center gap-1">
                    <Calendar size={14} className="text-stone-500" />
                    Available Until <span className="text-forest-600">*</span>
                  </label>
                  <Input
                    type="date"
                    name="available_until"
                    value={formData.available_until}
                    onChange={handleInputChange}
                    disabled={loading}
                    className="bg-white text-[#0F172A] font-semibold"
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex gap-4 pt-4 border-t border-stone-200">
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-forest-600 hover:bg-forest-700 text-white font-bold py-3 text-base shadow-lg shadow-forest-600/20"
                >
                  {loading ? 'Creating Listing...' : 'Publish Listing'}
                </Button>
                <Button
                  type="button"
                  onClick={() => navigate('/provider')}
                  disabled={loading}
                  className="px-6 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold"
                >
                  Cancel
                </Button>
              </div>
            </Card>

            {/* ============================================================== */}
            {/* RIGHT HALF: Dedicated Image Studio & Live Seeker Preview       */}
            {/* ============================================================== */}
            <div className="lg:sticky lg:top-8 space-y-6">

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={loading}
                className="hidden"
              />

              {/* 1. Image Upload Studio Card */}
              <Card className="p-6 panel-glow border-2 border-forest-100">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-forest-100 text-forest-700">
                      <Camera size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-stone-900">Resource Photo Studio</h2>
                      <p className="text-xs text-stone-500">Add a clear photo to increase student pickup & swap interest</p>
                    </div>
                  </div>
                  {previewImage ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 size={13} />
                      Photo Attached
                    </span>
                  ) : (
                    <span className="text-xs text-stone-400 font-medium">Recommended</span>
                  )}
                </div>

                {previewImage ? (
                  /* Uploaded Image View with Tools */
                  <div className="space-y-4">
                    <div className="relative group rounded-2xl overflow-hidden border border-stone-200 shadow-inner bg-stone-950 flex items-center justify-center min-h-[260px] max-h-[380px]">
                      <img
                        src={previewImage}
                        alt="Resource item"
                        className="w-full h-full object-contain max-h-[360px] transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      
                      {/* Hover Overlay Button to View Full Size */}
                      <button
                        type="button"
                        onClick={() => setShowFullImageModal(true)}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-semibold text-sm backdrop-blur-xs cursor-pointer"
                      >
                        <Maximize2 size={20} />
                        Click to Zoom & Inspect
                      </button>
                    </div>

                    {/* Image Action Buttons */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowFullImageModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl transition cursor-pointer"
                      >
                        <Eye size={14} />
                        View Full Screen
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={loading}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#1E4E8C] bg-[#F0F7FD] hover:bg-[#E0EFFB] border border-[#88BDF2]/40 rounded-xl transition cursor-pointer"
                        >
                          <RefreshCw size={14} />
                          Change Photo
                        </button>
                        <button
                          type="button"
                          onClick={removeImage}
                          disabled={loading}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Empty State: Large Dropzone Box */
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3 ${
                      isDragging
                        ? 'border-forest-500 bg-forest-50 scale-[1.01]'
                        : 'border-[#88BDF2]/70 bg-[#F0F7FD]/50 hover:bg-[#F0F7FD] hover:border-[#2D72C4]'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-white shadow-md shadow-[#88BDF2]/30 flex items-center justify-center text-[#2D72C4] group-hover:scale-110 transition-transform">
                      <UploadCloud size={32} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        Drop photo here or <span className="text-[#2D72C4] underline">browse files</span>
                      </p>
                      <p className="text-xs text-stone-500 mt-1 max-w-xs">
                        Supports JPG, PNG, WEBP. Images are automatically optimized and compressed for fast campus browsing.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#2D72C4] text-white shadow-sm hover:bg-[#1E4E8C] transition">
                      <Camera size={14} />
                      Choose Photo
                    </div>
                  </div>
                )}
              </Card>

              {/* 2. Live Seeker Preview Card */}
              <Card className="p-6 panel-glow">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-stone-900">Preview</h3>
                      <p className="text-xs text-stone-500">How seekers see this item in the Discover Feed</p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Preview
                  </div>
                </div>

                {/* Simulated Seeker Card */}
                <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition">
                  {/* Card Image Banner */}
                  <div className="relative h-44 bg-gradient-to-br from-stone-100 to-stone-200 flex items-center justify-center overflow-hidden">
                    {previewImage ? (
                      <img
                        src={previewImage}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-stone-400 gap-1 p-4 text-center">
                        <Camera size={36} className="text-stone-300" />
                        <span className="text-xs font-semibold text-stone-500">Photo will appear here</span>
                        <span className="text-[10px] text-stone-400">Add an image above to stand out</span>
                      </div>
                    )}
                    
                    {/* Top Exchange Badge Overlay */}
                    <div className="absolute top-3 left-3">
                      {renderPreviewExchangeBadge()}
                    </div>

                    {/* Condition Badge Overlay */}
                    <div className="absolute top-3 right-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/90 backdrop-blur-xs text-stone-800 shadow-sm border border-stone-200">
                        {formData.condition}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-forest-600">
                          {formData.category}
                        </span>
                        <h4 className="text-base font-bold text-stone-900 line-clamp-1">
                          {formData.title.trim() || 'Untitled Resource Name'}
                        </h4>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-extrabold text-stone-900">
                          {formData.quantity || '0'} {formData.unit}
                        </span>
                      </div>
                    </div>

                    {formData.description ? (
                      <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                        {formData.description}
                      </p>
                    ) : (
                      <p className="text-xs text-stone-400 italic">
                        No description provided yet.
                      </p>
                    )}

                    {/* Tags / Metadata */}
                    <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-y-1.5 gap-x-3 text-[11px] text-stone-500">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <MapPin size={12} className="text-stone-400" />
                        {formData.area ? `${formData.area}, ` : ''}{formData.city || 'Campus'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Calendar size={12} className="text-stone-400" />
                        Until {formData.available_until || 'Date'}
                      </span>
                    </div>

                    {/* Mock Action */}
                    <div className="pt-1">
                      <div className="w-full py-2 px-3 rounded-xl bg-stone-100 text-stone-400 text-xs font-semibold text-center border border-dashed border-stone-200">
                        Campus Seeker Action Button (View & Request)
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

            </div>

          </div>
        </form>

        {/* ============================================================== */}
        {/* Full Image Zoom Modal Lightbox                                */}
        {/* ============================================================== */}
        {showFullImageModal && previewImage && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
            onClick={() => setShowFullImageModal(false)}
          >
            <div
              className="relative max-w-4xl w-full bg-stone-900 rounded-3xl overflow-hidden shadow-2xl border border-stone-700 flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="w-full flex items-center justify-between px-6 py-4 bg-stone-900/90 border-b border-stone-800 text-white">
                <div className="flex items-center gap-2">
                  <Camera size={18} className="text-forest-400" />
                  <span className="font-bold text-sm">
                    {formData.title || 'Resource Photo Preview'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFullImageModal(false)}
                  className="p-1.5 rounded-full hover:bg-stone-800 text-stone-400 hover:text-white transition cursor-pointer"
                  title="Close (Esc)"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Full Image View */}
              <div className="w-full p-4 flex items-center justify-center bg-black/50 min-h-[300px] max-h-[75vh] overflow-auto">
                <img
                  src={previewImage}
                  alt={formData.title || 'Resource'}
                  className="max-h-[70vh] max-w-full object-contain rounded-xl"
                />
              </div>

              {/* Modal Footer */}
              <div className="w-full px-6 py-3 bg-stone-900/90 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
                <span>Press <kbd className="px-1.5 py-0.5 rounded bg-stone-800 border border-stone-700 text-stone-200">ESC</kbd> or click outside to close</span>
                <button
                  type="button"
                  onClick={() => setShowFullImageModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold transition cursor-pointer"
                >
                  Done Viewing
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
