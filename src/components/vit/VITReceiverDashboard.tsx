import { useState, useMemo, useEffect } from 'react';
import {
  Box,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Filter,
  Heart,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import {
  VIT_EXCHANGE_TYPES,
  VIT_HOSTEL_BLOCKS,
  VIT_ITEM_CATEGORIES,
  VIT_ITEM_CONDITIONS,
  rankVITCampusMatches,
  type VITMatchPreferences,
} from '@/lib/vitCampus';
import type { VITCampusInterestRequest, VITCampusItem } from '@/lib/vitCampusService';
import VITItemModal from '@/components/vit/VITItemModal';

interface VITReceiverDashboardProps {
  items: VITCampusItem[];
  userId: string;
  requesterEmail: string;
  interestRequests: VITCampusInterestRequest[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onExpressInterest: (item: VITCampusItem) => Promise<void>;
  onSwitchToProvider: () => void;
}

type ReceiverSubTab = 'discover' | 'matches' | 'saved' | 'hubs';
type FilterKey = 'category' | 'hostelBlock' | 'condition' | 'exchangeType';

const fieldClass =
  'w-full rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm outline-none transition placeholder:text-stone-400 hover:border-[#88BDF2] focus:border-[#88BDF2] focus:ring-2 focus:ring-[#88BDF2]/30';
const emptyMatchPreferences: VITMatchPreferences = {
  interests: '',
  category: '',
  exchangeType: '',
  hostelBlock: '',
};

export default function VITReceiverDashboard({
  items,
  userId,
  requesterEmail,
  interestRequests,
  loading,
  onRefresh,
  onExpressInterest,
  onSwitchToProvider,
}: VITReceiverDashboardProps) {
  const [subTab, setSubTab] = useState<ReceiverSubTab>('discover');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    category: '',
    hostelBlock: '',
    condition: '',
    exchangeType: '',
  });
  const [quickChip, setQuickChip] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<VITCampusItem | null>(null);
  const [interestInProgress, setInterestInProgress] = useState<string | null>(null);
  const [interestActionError, setInterestActionError] = useState('');
  const [matchPreferences, setMatchPreferences] = useState<VITMatchPreferences>(emptyMatchPreferences);
  const [matchPreferencesSaved, setMatchPreferencesSaved] = useState(false);
  const [matchPreferencesError, setMatchPreferencesError] = useState('');

  // Saved items stored in localStorage for receiver convenience
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('vit_saved_items');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setMatchPreferences(emptyMatchPreferences);
    setMatchPreferencesSaved(false);
    setMatchPreferencesError('');
    try {
      const stored = localStorage.getItem(`vit_match_preferences_${userId}`);
      if (stored) {
        const value: unknown = JSON.parse(stored);
        if (
          typeof value === 'object' && value !== null &&
          'interests' in value && typeof value.interests === 'string' &&
          'category' in value && typeof value.category === 'string' &&
          'exchangeType' in value && typeof value.exchangeType === 'string' &&
          'hostelBlock' in value && typeof value.hostelBlock === 'string'
        ) {
          setMatchPreferences({
            interests: value.interests,
            category: value.category,
            exchangeType: value.exchangeType,
            hostelBlock: value.hostelBlock,
          });
          setMatchPreferencesSaved(true);
        }
      }
    } catch {
      setMatchPreferencesError('Could not load your saved match preferences from this browser.');
    }
  }, [userId]);

  const saveMatchPreferences = () => {
    setMatchPreferencesError('');
    const normalized: VITMatchPreferences = {
      interests: matchPreferences.interests.slice(0, 200),
      category: matchPreferences.category,
      exchangeType: matchPreferences.exchangeType,
      hostelBlock: matchPreferences.hostelBlock,
    };
    if (
      (normalized.category && !(VIT_ITEM_CATEGORIES as readonly string[]).includes(normalized.category)) ||
      (normalized.exchangeType && !['Giveaway', 'Borrow', 'Exchange', 'Sale'].includes(normalized.exchangeType)) ||
      (normalized.hostelBlock && !(VIT_HOSTEL_BLOCKS as readonly string[]).includes(normalized.hostelBlock))
    ) {
      setMatchPreferencesError('Choose valid category, exchange type, and hostel block preferences.');
      return;
    }
    try {
      localStorage.setItem(`vit_match_preferences_${userId}`, JSON.stringify(normalized));
      setMatchPreferences(normalized);
      setMatchPreferencesSaved(true);
    } catch {
      setMatchPreferencesError('Could not save match preferences in this browser. Check browser storage and try again.');
    }
  };

  const toggleSave = (itemId: string) => {
    setSavedIds((current) => {
      const updated = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      try {
        localStorage.setItem('vit_saved_items', JSON.stringify(updated));
      } catch {
        // Ignore quota/private mode errors
      }
      return updated;
    });
  };

  // Metrics
  const activeItems = useMemo(() => items.filter((i) => i.status === 'ACTIVE'), [items]);
  const giveawayCount = useMemo(
    () => activeItems.filter((i) => i.exchangeType === 'Giveaway').length,
    [activeItems]
  );
  const borrowCount = useMemo(
    () => activeItems.filter((i) => i.exchangeType === 'Borrow').length,
    [activeItems]
  );
  const uniqueBlocks = useMemo(
    () => new Set(activeItems.map((i) => i.hostelBlock)).size,
    [activeItems]
  );

  // Filtered Items for Discovery
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return activeItems.filter((item) => {
      const matchesSearch =
        !query ||
        `${item.title} ${item.description} ${item.category} ${item.hostelBlock}`
          .toLowerCase()
          .includes(query);

      const matchesCategory = !filters.category || item.category === filters.category;
      const matchesBlock = !filters.hostelBlock || item.hostelBlock === filters.hostelBlock;
      const matchesCondition = !filters.condition || item.condition === filters.condition;
      const matchesExchange = !filters.exchangeType || item.exchangeType === filters.exchangeType;

      let matchesChip = true;
      if (quickChip === 'giveaway') matchesChip = item.exchangeType === 'Giveaway';
      if (quickChip === 'books') matchesChip = item.category === 'Books & stationery';
      if (quickChip === 'electronics') matchesChip = item.category === 'Electronics';
      if (quickChip === 'borrow') matchesChip = item.exchangeType === 'Borrow';
      if (quickChip === 'sale') matchesChip = item.exchangeType === 'Sale';

      return (
        matchesSearch &&
        matchesCategory &&
        matchesBlock &&
        matchesCondition &&
        matchesExchange &&
        matchesChip
      );
    });
  }, [activeItems, search, filters, quickChip]);

  const savedItems = useMemo(() => {
    return items.filter((item) => savedIds.includes(item.id));
  }, [items, savedIds]);

  const matchedItems = useMemo(
    () => rankVITCampusMatches(activeItems, matchPreferences, userId),
    [activeItems, matchPreferences, userId]
  );

  const expressInterest = async (item: VITCampusItem) => {
    setInterestInProgress(item.id);
    setInterestActionError('');
    try {
      await onExpressInterest(item);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not send your interest.';
      setInterestActionError(message);
      throw reason;
    } finally {
      setInterestInProgress(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Receiver Workspace Action Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-primaryPink/40 bg-surface/90 p-4 sm:p-5 shadow-lg shadow-black/40 backdrop-blur-md">
        <div className="inline-flex items-center gap-2 rounded-full bg-primaryPink/20 border border-primaryPink/40 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-glowPink">
          <Compass size={14} /> Campus Seeker Workspace
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={onSwitchToProvider}
            className="font-bold shadow-lg"
          >
            <Plus size={16} /> Have Something to Share?
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onRefresh()}
          >
            <RefreshCw size={15} /> Refresh
          </Button>
        </div>
      </div>

      {/* Receiver Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5 border border-primaryPink/30 bg-surface/85">
          <p className="text-xs font-bold uppercase tracking-wider text-textSecondary">Available on Campus</p>
          <p className="mt-2 text-3xl font-extrabold text-glowPink">{activeItems.length}</p>
          <p className="mt-1 text-xs text-textSecondary">Active student listings</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-primaryPink/30 bg-surface/85">
          <p className="text-xs font-bold uppercase tracking-wider text-textSecondary">Free Giveaways</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400">{giveawayCount}</p>
          <p className="mt-1 text-xs text-textSecondary">Available at ₹0</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-primaryPink/30 bg-surface/85">
          <p className="text-xs font-bold uppercase tracking-wider text-textSecondary">Available to Borrow</p>
          <p className="mt-2 text-3xl font-extrabold text-sky-400">{borrowCount}</p>
          <p className="mt-1 text-xs text-textSecondary">Ideal for exam prep & CATs</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-primaryPink/30 bg-surface/85">
          <p className="text-xs font-bold uppercase tracking-wider text-textSecondary">Hostel Blocks Active</p>
          <p className="mt-2 text-3xl font-extrabold text-white">{uniqueBlocks}</p>
          <p className="mt-1 text-xs text-textSecondary">Across Blocks A through S</p>
        </div>
      </div>

      {/* Sub Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#88BDF2]/30 pb-3">
        <div className="flex flex-wrap gap-2">
          {([
            ['discover', `Discover Items (${activeItems.length})`],
            ['matches', `Matches (${matchedItems.length})`],
            ['saved', `Saved Items (${savedItems.length})`],
            ['hubs', 'Campus Pickup Hubs'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                subTab === key
                  ? 'bg-[#88BDF2] text-[#0F172A] shadow-[0_2px_12px_rgba(136,189,242,0.4)] border border-[#88BDF2]'
                  : 'text-stone-600 hover:bg-[#F0F7FD] hover:text-stone-900 border border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Filter Dropdown (All Items, Free Giveaways, etc.) in the same line */}
        <div className="flex items-center gap-2">
          <label htmlFor="quick-chip-filter" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700">
            <Filter size={14} className="text-[#2D72C4]" />
            <span>Filter:</span>
          </label>
          <select
            id="quick-chip-filter"
            aria-label="Filter items by category or exchange type"
            value={quickChip}
            onChange={(e) => {
              setQuickChip(e.target.value);
              if (subTab !== 'discover') {
                setSubTab('discover');
              }
            }}
            className="rounded-2xl border-2 border-[#88BDF2]/50 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-[#0F172A] shadow-sm hover:border-[#88BDF2] focus:border-[#88BDF2] focus:ring-2 focus:ring-[#88BDF2]/30 outline-none transition cursor-pointer"
          >
            <option value="all" className="bg-white text-[#0F172A] font-bold py-1.5">
              All Items
            </option>
            <option value="giveaway" className="bg-white text-[#0F172A] font-semibold py-1.5">
              🎁 Free Giveaways
            </option>
            <option value="books" className="bg-white text-[#0F172A] font-semibold py-1.5">
              📚 Books & Stationery
            </option>
            <option value="electronics" className="bg-white text-[#0F172A] font-semibold py-1.5">
              ⚡ Electronics
            </option>
            <option value="borrow" className="bg-white text-[#0F172A] font-semibold py-1.5">
              🔄 For Borrow
            </option>
            <option value="sale" className="bg-white text-[#0F172A] font-semibold py-1.5">
              💰 Student Sales
            </option>
          </select>
        </div>
      </div>

      {interestActionError && (
        <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
          {interestActionError}
        </p>
      )}

      {subTab === 'matches' && (
        <div className="space-y-5">
          <section className="glass-panel space-y-4 rounded-2xl border border-primaryPink/35 bg-surface/85 p-5">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
                <Target size={20} className="text-primaryPink" /> Your campus match preferences
              </h2>
              <p className="mt-1 text-sm text-textSecondary">
                Recommendations are ranked against the interests, category, exchange type, and hostel block you choose. Preferences are saved in this browser.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className={fieldClass}
                aria-label="Interests for matching"
                placeholder="Interests, comma separated"
                maxLength={200}
                value={matchPreferences.interests}
                onChange={(event) => {
                  setMatchPreferences((current) => ({ ...current, interests: event.target.value }));
                  setMatchPreferencesSaved(false);
                }}
              />
              <select
                className={fieldClass}
                aria-label="Preferred item category"
                value={matchPreferences.category}
                onChange={(event) => {
                  setMatchPreferences((current) => ({ ...current, category: event.target.value }));
                  setMatchPreferencesSaved(false);
                }}
              >
                <option value="">Any category</option>
                {VIT_ITEM_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <select
                className={fieldClass}
                aria-label="Preferred exchange type"
                value={matchPreferences.exchangeType}
                onChange={(event) => {
                  setMatchPreferences((current) => ({ ...current, exchangeType: event.target.value }));
                  setMatchPreferencesSaved(false);
                }}
              >
                <option value="">Any exchange type</option>
                {VIT_EXCHANGE_TYPES.map((exchangeType) => (
                  <option key={exchangeType} value={exchangeType}>{exchangeType}</option>
                ))}
              </select>
              <select
                className={fieldClass}
                aria-label="Preferred hostel block"
                value={matchPreferences.hostelBlock}
                onChange={(event) => {
                  setMatchPreferences((current) => ({ ...current, hostelBlock: event.target.value }));
                  setMatchPreferencesSaved(false);
                }}
              >
                <option value="">Any hostel block</option>
                {VIT_HOSTEL_BLOCKS.map((block) => (
                  <option key={block} value={block}>Block {block}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" onClick={saveMatchPreferences}>Save preferences</Button>
              {matchPreferencesSaved && (
                <p role="status" className="text-sm text-emerald-400">Preferences saved. Matches updated.</p>
              )}
              {matchPreferencesError && (
                <p role="alert" className="text-sm text-rose-400">{matchPreferencesError}</p>
              )}
            </div>
          </section>

          {matchedItems.length === 0 ? (
            <div className="glass-panel rounded-3xl border border-dashed border-primaryPink/35 bg-surface/75 px-6 py-12 text-center">
              <Sparkles className="mx-auto text-primaryPink" size={34} />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                {Object.values(matchPreferences).some(Boolean)
                  ? 'No campus listings match those preferences yet'
                  : 'Choose what you are looking for'}
              </h3>
              <p className="mt-1 text-sm text-textSecondary">
                {Object.values(matchPreferences).some(Boolean)
                  ? 'Try broadening your interests or clearing one of the preferences.'
                  : 'Set one or more preferences above to see ranked campus listings.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matchedItems.map(({ item, score, reasons }) => (
                <article
                  key={item.id}
                  className="glass-panel rounded-2xl border border-primaryPink/35 bg-surface/85 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display font-bold text-white">{item.title}</h3>
                      <p className="mt-1 text-xs text-textSecondary">
                        {item.category} · {item.exchangeType} · Block {item.hostelBlock}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-primaryPink/40 bg-primaryPink/15 px-2.5 py-1 text-xs font-bold text-glowPink">
                      {score}% match
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-textSecondary line-clamp-2">{item.description}</p>
                  <p className="mt-3 text-xs text-emerald-300">{reasons.join(' · ')}</p>
                  <div className="mt-4 grid gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedItem(item)}
                    >
                      View Details & Pickup Info
                    </Button>
                    {item.ownerId === userId ? (
                      <p className="text-center text-xs text-textSecondary">Your listing</p>
                    ) : (() => {
                      const userReq = interestRequests.find((request) => request.listingId === item.id);
                      if (!userReq) {
                        return (
                          <Button
                            size="sm"
                            loading={interestInProgress === item.id}
                            disabled={interestInProgress !== null || !requesterEmail}
                            onClick={() => {
                              void expressInterest(item).catch((reason: unknown) => {
                                setInterestActionError(
                                  reason instanceof Error ? reason.message : 'Could not send your interest.'
                                );
                              });
                            }}
                          >
                            Express Interest
                          </Button>
                        );
                      }
                      if (userReq.status === 'APPROVED') {
                        return (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-2 text-xs font-bold text-emerald-300">
                            <CheckCircle2 size={14} className="text-emerald-400" /> Approved · Pickup Scheduled!
                          </div>
                        );
                      }
                      if (userReq.status === 'COMPLETED') {
                        return (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-500/15 border border-blue-400/40 p-2 text-xs font-bold text-sky-300">
                            <Check size={14} className="text-sky-400" /> Handed Over
                          </div>
                        );
                      }
                      if (userReq.status === 'DECLINED') {
                        return <p className="text-center text-xs font-semibold text-stone-400">Request Declined</p>;
                      }
                      return (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 p-2 text-xs font-bold text-amber-300">
                          <Clock size={14} className="text-amber-400" /> Interest Sent · Pending
                        </div>
                      );
                    })()}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: DISCOVER ITEMS */}
      {subTab === 'discover' && (
        <div className="space-y-5">
          {/* Search & Multi-Filter Card */}
          <div className="glass-panel rounded-2xl border border-primaryPink/35 bg-surface/85 p-4 shadow-sm grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search size={16} className="absolute left-3 top-3 text-primaryPink" />
              <input
                type="text"
                aria-label="Search campus items"
                placeholder="Search items or blocks…"
                className={`${fieldClass} pl-9`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by hostel block"
              className={fieldClass}
              value={filters.hostelBlock}
              onChange={(e) => setFilters((prev) => ({ ...prev, hostelBlock: e.target.value }))}
            >
              <option value="" className="bg-white text-[#0F172A] font-semibold py-1.5">All Hostel Blocks</option>
              {VIT_HOSTEL_BLOCKS.map((block) => (
                <option key={block} value={block} className="bg-white text-[#0F172A] font-medium py-1.5">
                  Block {block}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              className={fieldClass}
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
            >
              <option value="" className="bg-white text-[#0F172A] font-semibold py-1.5">All Categories</option>
              {VIT_ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-white text-[#0F172A] font-medium py-1.5">
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by condition"
              className={fieldClass}
              value={filters.condition}
              onChange={(e) => setFilters((prev) => ({ ...prev, condition: e.target.value }))}
            >
              <option value="" className="bg-white text-[#0F172A] font-semibold py-1.5">Any Condition</option>
              {VIT_ITEM_CONDITIONS.map((cond) => (
                <option key={cond} value={cond} className="bg-white text-[#0F172A] font-medium py-1.5">
                  {cond}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by exchange type"
              className={fieldClass}
              value={filters.exchangeType}
              onChange={(e) => setFilters((prev) => ({ ...prev, exchangeType: e.target.value }))}
            >
              <option value="" className="bg-white text-[#0F172A] font-semibold py-1.5">All Exchange Types</option>
              {VIT_EXCHANGE_TYPES.map((type) => (
                <option key={type} value={type} className="bg-white text-[#0F172A] font-medium py-1.5">
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Results Grid */}
          {loading ? (
            <div className="flex min-h-48 items-center justify-center text-textSecondary">
              Loading campus listings…
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="glass-panel rounded-3xl border border-dashed border-primaryPink/35 bg-surface/75 px-6 py-14 text-center">
              <Box className="mx-auto text-primaryPink" size={36} />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                No items match your criteria
              </h3>
              <p className="mt-1 text-sm text-textSecondary">
                Try adjusting your search terms or clearing some filters.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setFilters({ category: '', hostelBlock: '', condition: '', exchangeType: '' });
                    setQuickChip('all');
                  }}
                >
                  Clear all filters
                </Button>
                <Button size="sm" onClick={onSwitchToProvider}>
                  <Plus size={15} /> List an item yourself
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="glass-panel group flex flex-col justify-between overflow-hidden rounded-3xl border border-primaryPink/30 bg-surface/85 hover:border-primaryPink/60 transition cursor-pointer"
                  onClick={() => setSelectedItem(item)}
                >
                  <div>
                    <div className="relative overflow-hidden bg-[#F0F7FD] border-b border-[#88BDF2]/20">
                      {item.imageDataUrl ? (
                        <img
                          src={item.imageDataUrl}
                          alt={item.title}
                          className="h-44 w-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="flex h-44 w-full items-center justify-center bg-gradient-to-br from-[#F0F7FD] to-[#E1EFFB] text-[#2D72C4]">
                          <Box size={38} />
                        </div>
                      )}

                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-[#88BDF2] border border-[#88BDF2] px-2.5 py-0.5 text-xs font-bold text-[#0F172A] shadow backdrop-blur-sm">
                          {item.exchangeType}
                        </span>
                        <span className="rounded-full bg-white/90 border border-[#88BDF2]/40 px-2.5 py-0.5 text-xs font-bold text-stone-800 shadow">
                          Block {item.hostelBlock}
                        </span>
                      </div>

                      <button
                        type="button"
                        aria-label={savedIds.includes(item.id) ? 'Unsave item' : 'Save item'}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSave(item.id);
                        }}
                        className={`absolute right-3 top-3 rounded-full p-2 backdrop-blur-sm transition ${
                          savedIds.includes(item.id)
                            ? 'bg-rose-500 text-white shadow-md'
                            : 'bg-white/80 text-stone-600 hover:bg-[#88BDF2] hover:text-[#0F172A] shadow'
                        }`}
                      >
                        <Heart
                          size={16}
                          className={savedIds.includes(item.id) ? 'fill-white' : ''}
                        />
                      </button>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between text-xs text-textSecondary mb-1">
                        <span>{item.category}</span>
                        <span>{item.condition}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-stone-900 line-clamp-1 group-hover:text-[#2D72C4] transition">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-textSecondary line-clamp-2">{item.description}</p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {item.price !== null && (
                          <span className="rounded-lg bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-1 text-xs font-extrabold text-emerald-400">
                            ₹{item.price}
                          </span>
                        )}
                        {item.borrowDays !== null && (
                          <span className="rounded-lg bg-sky-500/20 border border-sky-500/30 px-2.5 py-1 text-xs font-bold text-sky-300">
                            {item.borrowDays}d borrow
                          </span>
                        )}
                        {item.exchangeType === 'Giveaway' && (
                          <span className="rounded-lg bg-primaryPink/20 border border-primaryPink/40 px-2.5 py-1 text-xs font-bold text-glowPink">
                            Free Giveaway
                          </span>
                        )}
                        <span className="ml-auto text-xs text-textSecondary">
                          Qty: {item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#88BDF2]/20 bg-[#F8FAFC] p-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="mb-2 w-full text-xs font-bold"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItem(item);
                      }}
                    >
                      View Details & Pickup Info
                    </Button>
                    {item.ownerId === userId ? (
                      <p className="text-center text-xs text-textSecondary">Your listing</p>
                    ) : (() => {
                      const userReq = interestRequests.find((request) => request.listingId === item.id);
                      if (!userReq) {
                        return (
                          <Button
                            size="sm"
                            className="w-full text-xs font-bold"
                            loading={interestInProgress === item.id}
                            disabled={interestInProgress !== null || !requesterEmail}
                            onClick={(e) => {
                              e.stopPropagation();
                              void expressInterest(item).catch((reason: unknown) => {
                                setInterestActionError(
                                  reason instanceof Error ? reason.message : 'Could not send your interest.'
                                );
                              });
                            }}
                          >
                            Express Interest
                          </Button>
                        );
                      }
                      if (userReq.status === 'APPROVED') {
                        return (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-2 text-xs font-bold text-emerald-300">
                            <CheckCircle2 size={14} className="text-emerald-400" /> Approved · Pickup Scheduled!
                          </div>
                        );
                      }
                      if (userReq.status === 'COMPLETED') {
                        return (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-500/15 border border-blue-400/40 p-2 text-xs font-bold text-sky-300">
                            <Check size={14} className="text-sky-400" /> Handed Over
                          </div>
                        );
                      }
                      if (userReq.status === 'DECLINED') {
                        return <p className="text-center text-xs font-semibold text-stone-400">Request Declined</p>;
                      }
                      return (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 p-2 text-xs font-bold text-amber-300">
                          <Clock size={14} className="text-amber-400" /> Interest Sent · Pending
                        </div>
                      );
                    })()}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SAVED ITEMS / WISHLIST */}
      {subTab === 'saved' && (
        <div className="space-y-4">
          {savedItems.length === 0 ? (
            <div className="glass-panel rounded-3xl border border-dashed border-primaryPink/35 bg-surface/75 px-6 py-14 text-center">
              <Heart className="mx-auto text-primaryPink" size={36} />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                No saved items yet
              </h3>
              <p className="mt-1 text-sm text-textSecondary">
                Click the heart icon on any campus listing to bookmark items you need.
              </p>
              <Button
                onClick={() => setSubTab('discover')}
                className="mt-4"
              >
                Browse campus listings
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedItems.map((item) => (
                <article
                  key={item.id}
                  className="glass-panel flex flex-col justify-between overflow-hidden rounded-3xl border border-primaryPink/30 bg-surface/85 shadow-sm"
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs text-textSecondary mb-1">
                      <span>Block {item.hostelBlock}</span>
                      <button
                        type="button"
                        onClick={() => toggleSave(item.id)}
                        className="text-xs text-rose-400 hover:underline font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                    <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
                    <p className="mt-1 text-xs text-textSecondary line-clamp-2">{item.description}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="rounded-md bg-primaryPink/25 border border-primaryPink/40 px-2 py-0.5 text-xs font-bold text-glowPink">
                        {item.exchangeType}
                      </span>
                      {item.price !== null && (
                        <span className="text-xs font-bold text-emerald-400">₹{item.price}</span>
                      )}
                    </div>
                  </div>
                  <div className="border-t border-primaryPink/20 p-4">
                    <Button
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => setSelectedItem(item)}
                    >
                      View Details
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CAMPUS PICKUP HUBS */}
      {subTab === 'hubs' && (
        <div className="glass-panel rounded-3xl border border-primaryPink/35 bg-surface/90 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-primaryPink/20 pb-4">
            <h3 className="font-display text-xl font-bold text-white">
              VIT Vellore Campus Safe Pickup Hubs
            </h3>
            <p className="mt-1 text-xs text-textSecondary">
              Public, well-lit campus landmarks recommended for exchanging items.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                title: 'Foodys / Main Gazebo',
                description: 'The most popular central gathering area between academic blocks and hostels. Excellent for daylight handovers.',
                timing: '9:00 AM – 8:30 PM',
                blockZone: 'Central Campus',
              },
              {
                title: 'Silver Jubilee Tower (SJT) Ground Floor',
                description: 'Large open foyer with student seating near academic labs and auditoriums.',
                timing: '8:30 AM – 7:00 PM',
                blockZone: 'Academic Area',
              },
              {
                title: 'Central Library Lawn & Foyer',
                description: 'Convenient middle ground between Men’s and Ladies’ hostel complexes.',
                timing: '9:00 AM – 9:00 PM',
                blockZone: 'Library Quadrangle',
              },
              {
                title: 'Technology Tower (TT) Foyer',
                description: 'Spacious concourse with security staff and active student traffic.',
                timing: '8:30 AM – 7:00 PM',
                blockZone: 'Academic Area',
              },
              {
                title: 'Men’s Hostel Main Gate Security',
                description: 'Guarded external checkpoint serving Men’s hostel blocks A, B, C, D, E, F, G, J, S.',
                timing: '6:00 AM – 9:30 PM',
                blockZone: 'Men’s Hostel Zone',
              },
              {
                title: 'Ladies’ Hostel Main Gate Security',
                description: 'Designated external visitor and handover desk at the LH complex perimeter.',
                timing: '6:00 AM – 8:30 PM',
                blockZone: 'Ladies’ Hostel Zone',
              },
            ].map((hub) => (
              <div
                key={hub.title}
                className="rounded-2xl border border-primaryPink/30 bg-surfaceRaised p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                    <MapPin size={16} className="text-primaryPink" />
                    {hub.title}
                  </h4>
                  <span className="rounded-full bg-primaryPink/20 border border-primaryPink/40 px-2.5 py-0.5 text-xs font-semibold text-glowPink">
                    {hub.blockZone}
                  </span>
                </div>
                <p className="text-xs text-textSecondary leading-relaxed">{hub.description}</p>
                <div className="flex items-center gap-1 text-xs text-textSecondary pt-1">
                  <Clock size={13} className="text-primaryPink" />
                  <span>Recommended hours: {hub.timing}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-primaryPink/15 p-4 border border-primaryPink/30 text-xs text-textSecondary flex items-start gap-2.5">
            <ShieldCheck size={18} className="text-primaryPink shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Important Campus Safety Rule:</p>
              <p className="mt-0.5 text-textSecondary">
                Never enter another student’s hostel room or disclose room numbers. All EVIT handovers should take place at these designated public campus points.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Item Modal */}
      {selectedItem && (
        <VITItemModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          isSaved={savedIds.includes(selectedItem.id)}
          onToggleSave={toggleSave}
          isOwner={selectedItem.ownerId === userId}
          requesterEmail={requesterEmail}
          interestSent={interestRequests.some((request) => request.listingId === selectedItem.id)}
          interestRequest={interestRequests.find((request) => request.listingId === selectedItem.id)}
          onExpressInterest={() => expressInterest(selectedItem)}
        />
      )}
    </div>
  );
}
