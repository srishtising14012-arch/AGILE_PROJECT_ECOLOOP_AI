import { useState } from 'react';
import {
  X,
  Maximize2,
  ExternalLink,
  MapPin,
  CalendarDays,
  Tag,
  Clock,
  Box,
  ShieldCheck,
  CheckCircle2,
  Heart,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import type { VITCampusInterestRequest, VITCampusItem } from '@/lib/vitCampusService';

interface VITItemModalProps {
  item: VITCampusItem | null;
  currentUserId?: string;
  isOwner?: boolean;
  requesterEmail?: string;
  isSaved?: boolean;
  interestSent?: boolean;
  interestRequest?: VITCampusInterestRequest;
  onClose: () => void;
  onExpressInterest?: () => Promise<void>;
  onToggleSave?: (itemId: string) => void;
}

export default function VITItemModal({
  item,
  currentUserId,
  isOwner,
  requesterEmail,
  isSaved = false,
  interestSent = false,
  interestRequest,
  onClose,
  onExpressInterest,
  onToggleSave,
}: VITItemModalProps) {
  const [sendingInterest, setSendingInterest] = useState(false);
  const [interestError, setInterestError] = useState('');
  const [showFullImageModal, setShowFullImageModal] = useState(false);
  const [imageFitMode, setImageFitMode] = useState<'contain' | 'cover'>('contain');

  if (!item) return null;
  const owner = isOwner ?? (currentUserId ? item.ownerId === currentUserId : false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-item-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass-panel relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#88BDF2]/40 bg-white p-6 shadow-2xl sm:p-8 text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-5 top-5 rounded-full p-2 text-stone-400 hover:bg-[#F0F7FD] hover:text-stone-800 transition"
        >
          <X size={20} />
        </button>

        {/* Media / Photo */}
        <div className="relative overflow-hidden rounded-2xl bg-stone-50 mb-6 border border-[#88BDF2]/30">
          {item.imageDataUrl ? (
            <div className="relative group">
              <img
                src={item.imageDataUrl}
                alt={item.title}
                onClick={() => setShowFullImageModal(true)}
                className={`w-full transition-all cursor-pointer ${
                  imageFitMode === 'contain'
                    ? 'max-h-[460px] object-contain p-2'
                    : 'h-64 sm:h-72 object-cover'
                }`}
              />
              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImageFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/95 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-stone-700 shadow-sm border border-[#88BDF2]/40 hover:bg-[#88BDF2] hover:text-[#0F172A] transition-all"
                >
                  <span>{imageFitMode === 'contain' ? 'Fill Frame' : 'Fit Entire'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullImageModal(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/95 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-stone-800 shadow-sm border border-[#88BDF2]/40 hover:bg-[#88BDF2] hover:text-[#0F172A] transition-all"
                >
                  <Maximize2 size={13} className="text-[#2D72C4]" />
                  <span>Full View</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-48 w-full items-center justify-center bg-gradient-to-br from-[#F0F7FD] to-[#E1EFFB] text-[#2D72C4]">
              <Box size={52} />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#88BDF2] border border-[#88BDF2] px-3 py-1 text-xs font-bold text-[#0F172A] shadow backdrop-blur-sm">
              {item.exchangeType}
            </span>
            <span className="rounded-full bg-white/90 border border-[#88BDF2]/40 px-3 py-1 text-xs font-bold text-stone-800 shadow backdrop-blur-sm">
              Block {item.hostelBlock}
            </span>
          </div>
        </div>

        {/* Header Info */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2D72C4]">
              {item.category} · {item.condition}
            </span>
            <h2 id="modal-item-title" className="mt-1 font-display text-2xl font-extrabold text-stone-900">
              {item.title}
            </h2>
          </div>
          {onToggleSave && !owner && (
            <button
              type="button"
              onClick={() => onToggleSave(item.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                isSaved
                  ? 'bg-rose-500/20 text-rose-600 border border-rose-500/40'
                  : 'bg-[#F0F7FD] text-stone-600 hover:text-stone-900 border border-[#88BDF2]/30'
              }`}
            >
              <Heart size={16} className={isSaved ? 'fill-rose-500 text-rose-500' : ''} />
              {isSaved ? 'Saved' : 'Save Item'}
            </button>
          )}
        </div>

        {/* Price / Borrow Details */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {item.price !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-sm font-extrabold text-emerald-700">
              <Tag size={15} /> ₹{item.price}
            </span>
          )}
          {item.borrowDays !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/10 border border-sky-500/30 px-3 py-1.5 text-sm font-bold text-sky-700">
              <Clock size={15} /> Borrow duration: {item.borrowDays} days
            </span>
          )}
          {item.exchangeDetails && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 text-xs font-semibold text-amber-800">
              In exchange for: {item.exchangeDetails}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-stone-500">
            <Box size={14} /> {item.quantity} available
          </span>
        </div>

        {/* Description */}
        <div className="mt-5 border-t border-[#88BDF2]/20 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">Description</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 whitespace-pre-line">
            {item.description}
          </p>
        </div>

        {/* Dates */}
        <div className="mt-5 flex flex-wrap gap-4 rounded-2xl bg-[#F8FAFC] p-3.5 text-xs text-stone-600 border border-[#88BDF2]/20">
          <div className="flex items-center gap-1.5">
            <MapPin size={15} className="text-[#2D72C4]" />
            <span>Hostel: <strong className="text-stone-900">Block {item.hostelBlock}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarDays size={15} className="text-[#2D72C4]" />
            <span>Listing expires: <strong className="text-stone-900">{new Date(item.expiresAt).toLocaleDateString()}</strong></span>
          </div>
        </div>

        {/* Approved Pickup Details Box (Shown to Seeker if Approved) */}
        {interestRequest?.status === 'APPROVED' && (
          <div className="mt-5 rounded-2xl border-2 border-emerald-400 bg-emerald-50/80 p-4 space-y-2.5 animate-fade-in shadow-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <CheckCircle2 size={18} className="text-emerald-600" />
              <span>Request Approved! Pickup Scheduled by Lister</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-white p-3 border border-emerald-200">
                <span className="block font-bold text-stone-500 mb-0.5">📅 When to Pick:</span>
                <span className="font-bold text-stone-900 text-sm">
                  {interestRequest.pickupTime || 'Check your email for details'}
                </span>
              </div>
              <div className="rounded-xl bg-white p-3 border border-emerald-200">
                <span className="block font-bold text-stone-500 mb-0.5">📍 Campus Pickup Spot:</span>
                <span className="font-bold text-stone-900 text-sm">
                  {interestRequest.pickupLocation || 'Campus Hub'}
                </span>
              </div>
            </div>
            {interestRequest.pickupNotes && (
              <div className="rounded-xl bg-white p-3 border border-emerald-200 text-xs">
                <span className="block font-bold text-stone-500 mb-0.5">📝 Lister's Instructions:</span>
                <p className="text-stone-700 whitespace-pre-wrap">{interestRequest.pickupNotes}</p>
              </div>
            )}
          </div>
        )}

        {/* Safe Handover Guidance Box */}
        <div className="mt-5 rounded-2xl border border-[#88BDF2]/35 bg-[#F0F7FD] p-4 text-xs leading-relaxed text-stone-600">
          <div className="flex items-center gap-2 font-bold text-[#1E4E8C] mb-1.5">
            <ShieldCheck size={17} className="text-[#2D72C4]" />
            <span>Campus Privacy & Safe Handover</span>
          </div>
          <p className="text-stone-600">
            For student safety and privacy, room numbers and personal contact info are never posted publicly.
            Meet at central campus locations (such as <strong className="text-stone-900">Foodys</strong>, <strong className="text-stone-900">Gazebo</strong>, <strong className="text-stone-900">SJT Ground Floor</strong>, <strong className="text-stone-900">Central Library Foyer</strong>, or <strong className="text-stone-900">Hostel Main Security Desks</strong>) during daylight hours.
          </p>
        </div>

        {/* Full Image Lightbox Modal */}
        {showFullImageModal && item.imageDataUrl && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in"
            onClick={(e) => {
              e.stopPropagation();
              setShowFullImageModal(false);
            }}
          >
            <div
              className="relative max-h-[95vh] max-w-[95vw] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex w-full items-center justify-between mb-3 px-2 text-white">
                <span className="font-semibold text-sm truncate max-w-[70vw]">{item.title}</span>
                <div className="flex items-center gap-2">
                  <a
                    href={item.imageDataUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    <ExternalLink size={14} /> Open Original
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowFullImageModal(false)}
                    className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition-colors"
                    aria-label="Close full image view"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              <img
                src={item.imageDataUrl}
                alt={item.title}
                className="max-h-[85vh] max-w-[92vw] object-contain rounded-2xl shadow-2xl bg-black/40"
              />
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#88BDF2]/20 pt-4">
          <Button variant="outline" size="sm" onClick={onClose}>
            Back to listings
          </Button>

          {owner ? (
            <p className="text-xs text-stone-500">This is your listing. You cannot express interest in your own item.</p>
          ) : (
            interestSent ? (
              interestRequest?.status === 'APPROVED' ? (
                <div className="flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 px-4 py-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 size={16} /> Request Approved · Pickup Scheduled!
                </div>
              ) : interestRequest?.status === 'COMPLETED' ? (
                <div className="flex items-center gap-1.5 rounded-xl bg-blue-500/10 border border-blue-500/40 px-4 py-2 text-xs font-bold text-[#1E4E8C]">
                  <CheckCircle2 size={16} /> Completed / Handed Over
                </div>
              ) : interestRequest?.status === 'DECLINED' ? (
                <div className="flex items-center gap-1.5 rounded-xl bg-stone-100 border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-600">
                  Request Declined
                </div>
              ) : (
                <div className="flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-500/40 px-4 py-2 text-xs font-bold text-amber-700">
                  <Clock size={16} /> Interest Sent · Awaiting Lister Review
                </div>
              )
            ) : (
              <div className="flex flex-col items-end gap-2">
                {interestError && (
                  <p role="alert" className="max-w-xs text-right text-xs text-rose-500">{interestError}</p>
                )}
                <p className="max-w-xs text-right text-xs text-stone-500">
                  Expressing interest shares your VIT email ({requesterEmail}) with the listing owner.
                </p>
                <Button
                  size="sm"
                  loading={sendingInterest}
                  disabled={!onExpressInterest || !requesterEmail}
                  onClick={async () => {
                    if (!onExpressInterest) return;
                    setSendingInterest(true);
                    setInterestError('');
                    try {
                      await onExpressInterest();
                    } catch (reason) {
                      setInterestError(reason instanceof Error ? reason.message : 'Could not send your interest.');
                    } finally {
                      setSendingInterest(false);
                    }
                  }}
                >
                  Express Interest
                </Button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
