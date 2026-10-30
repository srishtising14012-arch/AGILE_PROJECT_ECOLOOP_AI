import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  ImagePlus,
  LoaderCircle,
  Lock,
  Maximize2,
  Package,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { compressImageFile } from '@/lib/imageUtils';
import {
  VIT_EXCHANGE_TYPES,
  VIT_HOSTEL_BLOCKS,
  VIT_ITEM_CATEGORIES,
  VIT_ITEM_CONDITIONS,
  type VITExchangeType,
  type VITHostelBlock,
} from '@/lib/vitCampus';
import {
  activateVITCampusMembership,
  createVITCampusItem,
} from '@/lib/vitCampusService';

const dateInput = (date: Date) => date.toISOString().slice(0, 10);

const inputClass =
  'w-full rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-4 py-3 text-sm font-semibold text-[#0F172A] shadow-sm transition-all duration-200 placeholder:text-stone-400 hover:border-[#88BDF2] focus:border-[#88BDF2] focus:ring-2 focus:ring-[#88BDF2]/30 focus:outline-none';

export default function VITListItemPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loadingMember, setLoadingMember] = useState(true);
  const [memberReady, setMemberReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);

  // Form State
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    category: VIT_ITEM_CATEGORIES[0] as string,
    condition: VIT_ITEM_CONDITIONS[2] as string, // 'Good'
    quantity: '1',
    description: '',
    exchangeType: VIT_EXCHANGE_TYPES[0] as VITExchangeType, // 'Giveaway'
    hostelBlock: VIT_HOSTEL_BLOCKS[0] as VITHostelBlock, // 'A'
    availableFrom: dateInput(new Date()),
    availableUntil: dateInput(new Date(Date.now() + 14 * 86400000)),
    expiresAt: dateInput(new Date(Date.now() + 7 * 86400000)),
    price: '',
    borrowDays: '7',
    exchangeDetails: '',
    privateInstructions: '',
  });

  useEffect(() => {
    let active = true;
    const verifyMember = async () => {
      try {
        await activateVITCampusMembership();
        if (active) {
          setMemberReady(true);
          setLoadingMember(false);
        }
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Unable to verify campus membership. Sign in with your @vitstudent.ac.in account.'
          );
          setLoadingMember(false);
        }
      }
    };
    void verifyMember();
    return () => {
      active = false;
    };
  }, []);

  const updateForm = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleImage = async (file?: File) => {
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
      setError('Choose a JPEG, PNG, or WebP image no larger than 5 MB.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 900, 0.65);
      if (compressed.length > 700_000) {
        setError('This image is still too large after compression. Choose a smaller image.');
        return;
      }
      setImageDataUrl(compressed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not process the image.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !memberReady) {
      setError('You must be verified as a VIT student to publish a listing.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await createVITCampusItem(user.id, {
        ...form,
        quantity: Number(form.quantity),
        availableFrom: new Date(`${form.availableFrom}T00:00:00`),
        availableUntil: new Date(`${form.availableUntil}T23:59:59`),
        expiresAt: new Date(`${form.expiresAt}T23:59:59`),
        imageDataUrl,
        price: form.exchangeType === 'Sale' ? Number(form.price) : null,
        borrowDays: form.exchangeType === 'Borrow' ? Number(form.borrowDays) : null,
      });

      navigate('/vit/provider', {
        state: { notice: `"${form.title}" is now published and live in campus discovery!` },
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not publish campus listing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white mesh-pattern text-stone-900 pb-16">
      <Navbar />

      <main className="w-full px-4 py-8 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/vit/provider"
            className="inline-flex items-center gap-2 rounded-2xl border border-[#88BDF2]/40 bg-[#F0F7FD] px-4 py-2 text-xs font-bold text-stone-700 hover:bg-[#88BDF2]/20 hover:text-stone-900 transition group"
          >
            <ArrowLeft
              size={15}
              className="text-[#2D72C4] transition-transform group-hover:-translate-x-1"
            />
            <span>Back to Campus Lister</span>
          </Link>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#88BDF2]/40 bg-[#E1EFFB] px-3.5 py-1 text-xs font-bold text-[#1E4E8C]">
            <Package size={14} className="text-[#2D72C4]" />
            <span>Campus Lister Workspace</span>
          </div>
        </div>

        {/* Global Loading / Error State */}
        {loadingMember && (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-[#88BDF2]/30 bg-white p-8 text-center shadow-sm">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#88BDF2] mb-3" />
            <p className="text-sm font-semibold text-stone-900">Verifying student credentials…</p>
          </div>
        )}

        {!loadingMember && !memberReady && (
          <div className="rounded-3xl border-2 border-red-200 bg-red-50/70 p-8 text-center shadow-sm">
            <ShieldCheck size={44} className="mx-auto text-red-500 mb-3" />
            <h2 className="font-display text-2xl font-bold text-stone-900">Campus access not verified</h2>
            <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">{error}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Link to="/vit/access">
                <Button size="sm">Go to Student Sign In</Button>
              </Link>
              <Link to="/vit/dashboard">
                <Button variant="outline" size="sm">Return to Choice</Button>
              </Link>
            </div>
          </div>
        )}

        {/* Form Container */}
        {!loadingMember && memberReady && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-3xl border-2 border-[#88BDF2]/40 bg-white p-6 sm:p-9 shadow-[0_8px_30px_rgba(136,189,242,0.15)]">
              {/* Header */}
              <div className="border-b border-[#88BDF2]/20 pb-5">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900">
                  List an Item on Campus
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-stone-600">
                  Visible to verified VIT students across Mens & Ladies hostel blocks.
                </p>
              </div>

              {error && <Alert type="error" message={error} className="mt-5" />}

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {/* 1. Item Title */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-title" className="block text-sm font-bold text-stone-800">
                    Item title <span className="text-[#2D72C4]">*</span>
                  </label>
                  <input
                    id="vit-title"
                    className={inputClass}
                    type="text"
                    required
                    minLength={3}
                    maxLength={90}
                    placeholder="e.g. Engineering Physics Textbook & Notes"
                    value={form.title}
                    onChange={(e) => updateForm('title', e.target.value)}
                  />
                  <p className="text-xs text-stone-500">Provide an exact name and subject/model.</p>
                </div>

                {/* 2. Category Dropdown */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-category" className="block text-sm font-bold text-stone-800">
                    Category <span className="text-[#2D72C4]">*</span>
                  </label>
                  <select
                    id="vit-category"
                    className={inputClass}
                    value={form.category}
                    onChange={(e) => updateForm('category', e.target.value)}
                  >
                    {VIT_ITEM_CATEGORIES.map((cat) => (
                      <option
                        key={cat}
                        value={cat}
                        className="bg-white text-[#0F172A] font-medium py-1.5"
                      >
                        {cat}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-stone-500">Choose the best fit for student search.</p>
                </div>

                {/* 3. Condition Dropdown */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-condition" className="block text-sm font-bold text-stone-800">
                    Condition <span className="text-[#2D72C4]">*</span>
                  </label>
                  <select
                    id="vit-condition"
                    className={inputClass}
                    value={form.condition}
                    onChange={(e) => updateForm('condition', e.target.value)}
                  >
                    {VIT_ITEM_CONDITIONS.map((cond) => (
                      <option
                        key={cond}
                        value={cond}
                        className="bg-white text-[#0F172A] font-medium py-1.5"
                      >
                        {cond}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-stone-500">Rate honestly: New, Like new, Good, or Fair.</p>
                </div>

                {/* 4. Quantity */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-quantity" className="block text-sm font-bold text-stone-800">
                    Quantity <span className="text-[#2D72C4]">*</span>
                  </label>
                  <input
                    id="vit-quantity"
                    className={inputClass}
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={form.quantity}
                    onChange={(e) => updateForm('quantity', e.target.value)}
                  />
                  <p className="text-xs text-stone-500">Number of units available.</p>
                </div>

                {/* 5. Sharing Method (Exchange Type Dropdown) */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-exchangeType" className="block text-sm font-bold text-stone-800">
                    How are you sharing it? <span className="text-[#2D72C4]">*</span>
                  </label>
                  <select
                    id="vit-exchangeType"
                    className={inputClass}
                    value={form.exchangeType}
                    onChange={(e) => updateForm('exchangeType', e.target.value)}
                  >
                    {VIT_EXCHANGE_TYPES.map((type) => (
                      <option
                        key={type}
                        value={type}
                        className="bg-white text-[#0F172A] font-medium py-1.5"
                      >
                        {type}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-stone-500">
                    Options: Giveaway (Free), Borrow (Lend), Exchange (Swap), or Sale.
                  </p>
                </div>

                {/* 6. Hostel Block Dropdown */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-hostelBlock" className="block text-sm font-bold text-stone-800">
                    Your hostel block <span className="text-[#2D72C4]">*</span>
                  </label>
                  <select
                    id="vit-hostelBlock"
                    className={inputClass}
                    value={form.hostelBlock}
                    onChange={(e) => updateForm('hostelBlock', e.target.value)}
                  >
                    {VIT_HOSTEL_BLOCKS.map((block) => (
                      <option
                        key={block}
                        value={block}
                        className="bg-white text-[#0F172A] font-medium py-1.5"
                      >
                        Block {block}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-stone-500">Pickup vicinity for fellow VITians.</p>
                </div>

                {/* Dynamic Field: Sale Price */}
                {form.exchangeType === 'Sale' && (
                  <div className="space-y-1.5 md:col-span-2 rounded-2xl bg-[#F0F7FD] border border-[#88BDF2]/40 p-4">
                    <label htmlFor="vit-price" className="block text-sm font-bold text-[#1E4E8C]">
                      Sale price (INR ₹) <span className="text-[#2D72C4]">*</span>
                    </label>
                    <input
                      id="vit-price"
                      className={inputClass}
                      type="number"
                      required
                      min={1}
                      step="1"
                      placeholder="e.g. 250"
                      value={form.price}
                      onChange={(e) => updateForm('price', e.target.value)}
                    />
                    <p className="text-xs text-stone-600">Fair student-to-student price in rupees.</p>
                  </div>
                )}

                {/* Dynamic Field: Borrow Duration */}
                {form.exchangeType === 'Borrow' && (
                  <div className="space-y-1.5 md:col-span-2 rounded-2xl bg-[#F0F7FD] border border-[#88BDF2]/40 p-4">
                    <label htmlFor="vit-borrowDays" className="block text-sm font-bold text-[#1E4E8C]">
                      Borrow duration (days) <span className="text-[#2D72C4]">*</span>
                    </label>
                    <input
                      id="vit-borrowDays"
                      className={inputClass}
                      type="number"
                      required
                      min={1}
                      max={90}
                      value={form.borrowDays}
                      onChange={(e) => updateForm('borrowDays', e.target.value)}
                    />
                    <p className="text-xs text-stone-600">How long can a peer borrow this item before returning?</p>
                  </div>
                )}

                {/* Dynamic Field: Exchange Wishlist */}
                {form.exchangeType === 'Exchange' && (
                  <div className="space-y-1.5 md:col-span-2 rounded-2xl bg-[#F0F7FD] border border-[#88BDF2]/40 p-4">
                    <label htmlFor="vit-exchangeDetails" className="block text-sm font-bold text-[#1E4E8C]">
                      Exchange wishlist (optional)
                    </label>
                    <input
                      id="vit-exchangeDetails"
                      className={inputClass}
                      type="text"
                      maxLength={300}
                      placeholder="e.g. Looking for semester 4 CSE notes or mini drafter"
                      value={form.exchangeDetails}
                      onChange={(e) => updateForm('exchangeDetails', e.target.value)}
                    />
                    <p className="text-xs text-stone-600">What would you like in return?</p>
                  </div>
                )}

                {/* 7. Available From */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-availableFrom" className="block text-sm font-bold text-stone-800">
                    Available from <span className="text-[#2D72C4]">*</span>
                  </label>
                  <input
                    id="vit-availableFrom"
                    className={inputClass}
                    type="date"
                    required
                    value={form.availableFrom}
                    onChange={(e) => updateForm('availableFrom', e.target.value)}
                  />
                </div>

                {/* 8. Available Until */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-availableUntil" className="block text-sm font-bold text-stone-800">
                    Available until <span className="text-[#2D72C4]">*</span>
                  </label>
                  <input
                    id="vit-availableUntil"
                    className={inputClass}
                    type="date"
                    required
                    value={form.availableUntil}
                    onChange={(e) => updateForm('availableUntil', e.target.value)}
                  />
                </div>

                {/* 9. Listing Expiry */}
                <div className="space-y-1.5">
                  <label htmlFor="vit-expiresAt" className="block text-sm font-bold text-stone-800">
                    Listing expiry <span className="text-[#2D72C4]">*</span>
                  </label>
                  <input
                    id="vit-expiresAt"
                    className={inputClass}
                    type="date"
                    required
                    value={form.expiresAt}
                    onChange={(e) => updateForm('expiresAt', e.target.value)}
                  />
                  <p className="text-xs text-stone-500">Auto-expires if unclaimed.</p>
                </div>

                {/* 10. Photo Upload */}
                <div className="space-y-1.5">
                  <span className="block text-sm font-bold text-stone-800">
                    Item photo <span className="text-xs font-normal text-stone-500">(Optional)</span>
                  </span>
                  {imageDataUrl ? (
                    <div className="relative rounded-2xl border-2 border-[#88BDF2] p-2.5 bg-[#F0F7FD] flex flex-wrap items-center justify-between gap-3 shadow-sm">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setShowImageModal(true)}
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
                            onClick={() => setShowImageModal(true)}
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
                          onClick={() => setShowImageModal(true)}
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
                    <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#88BDF2]/60 bg-white px-4 py-3 font-semibold text-xs text-[#1E4E8C] hover:border-[#88BDF2] hover:bg-[#F0F7FD] transition">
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

                {/* 11. Public Description */}
                <div className="space-y-1.5 md:col-span-2">
                  <label htmlFor="vit-description" className="block text-sm font-bold text-stone-800">
                    Public description <span className="text-[#2D72C4]">*</span>
                  </label>
                  <textarea
                    id="vit-description"
                    className={`${inputClass} min-h-24`}
                    required
                    minLength={5}
                    maxLength={1200}
                    placeholder="Describe book edition, author, condition, accessories included, and suitability."
                    value={form.description}
                    onChange={(e) => updateForm('description', e.target.value)}
                  />
                  <p className="text-xs text-stone-500">5 to 1,200 characters.</p>
                </div>

                {/* 12. Private Pickup Guidance */}
                <div className="space-y-1.5 md:col-span-2">
                  <label htmlFor="vit-instructions" className="flex items-center gap-1.5 text-sm font-bold text-stone-800">
                    <Lock size={15} className="text-amber-500" />
                    <span>Private pickup guidance</span>
                    <span className="text-xs font-normal text-amber-700 ml-1">
                      (Kept secure; do NOT include your room number)
                    </span>
                  </label>
                  <textarea
                    id="vit-instructions"
                    className={`${inputClass} min-h-20`}
                    required
                    maxLength={500}
                    placeholder="e.g. Can meet at Foodys, Central Library foyer, or outside Block Security gate after 5:30 PM."
                    value={form.privateInstructions}
                    onChange={(e) => updateForm('privateInstructions', e.target.value)}
                  />
                  <p className="text-xs text-stone-500">
                    Only shared with a verified student after you accept their interest request.
                  </p>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-[#88BDF2]/20 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/vit/provider')}
                  disabled={saving}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  loading={saving}
                  className="bg-[#88BDF2] text-[#0F172A] font-extrabold hover:bg-[#6BAAEB] shadow-[0_4px_16px_rgba(136,189,242,0.4)] px-8 py-3 rounded-2xl"
                >
                  <Plus size={18} />
                  <span>Publish Campus Listing</span>
                </Button>
              </div>
            </div>
          </form>
        )}
      </main>

      {/* Full Image Lightbox Modal */}
      {showImageModal && imageDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Item photo preview"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in"
          onClick={() => setShowImageModal(false)}
        >
          <div
            className="relative max-h-[95vh] max-w-[95vw] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between mb-3 px-2 text-white">
              <span className="font-bold text-sm truncate max-w-[70vw]">
                {form.title ? `${form.title} — Photo Preview` : 'Item Photo Preview'}
              </span>
              <button
                type="button"
                onClick={() => setShowImageModal(false)}
                className="rounded-full bg-white/20 p-2 text-white hover:bg-white/30 transition-colors"
                aria-label="Close image preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-black/60 shadow-2xl border border-white/20 max-h-[82vh] max-w-[90vw] flex items-center justify-center p-2">
              <img
                src={imageDataUrl}
                alt="Full listing preview"
                className="max-h-[78vh] max-w-[88vw] object-contain rounded-xl"
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowImageModal(false)}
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
