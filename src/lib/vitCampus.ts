export const VIT_STUDENT_EMAIL_DOMAIN = 'vitstudent.ac.in';
export const VIT_HOSTEL_BLOCKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'J', 'S'] as const;
export const VIT_ITEM_CATEGORIES = [
  'Books & stationery',
  'Clothing',
  'Electronics',
  'Furniture',
  'Kitchen & dining',
  'Sports & outdoors',
  'Home essentials',
  'Other',
] as const;
export const VIT_ITEM_CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
export const VIT_EXCHANGE_TYPES = ['Giveaway', 'Borrow', 'Exchange', 'Sale'] as const;

export type VITHostelBlock = (typeof VIT_HOSTEL_BLOCKS)[number];
export type VITExchangeType = (typeof VIT_EXCHANGE_TYPES)[number];

export interface VITMatchPreferences {
  interests: string;
  category: string;
  exchangeType: string;
  hostelBlock: string;
}

export interface VITMatchCandidate {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: string;
  exchangeType: string;
  hostelBlock: string;
  status: string;
}

export interface VITRankedMatch<T extends VITMatchCandidate = VITMatchCandidate> {
  item: T;
  score: number;
  reasons: string[];
}

export function rankVITCampusMatches<T extends VITMatchCandidate>(
  items: readonly T[],
  preferences: VITMatchPreferences,
  userId: string
): VITRankedMatch<T>[] {
  const keywords = preferences.interests
    .split(',')
    .map((interest) => interest.trim().toLocaleLowerCase())
    .filter(Boolean);
  const configuredCriteria = [
    keywords.length > 0,
    Boolean(preferences.category),
    Boolean(preferences.exchangeType),
    Boolean(preferences.hostelBlock),
  ];
  const criterionCount = configuredCriteria.filter(Boolean).length;
  if (criterionCount === 0) return [];

  return items
    .filter((item) => item.status === 'ACTIVE' && item.ownerId !== userId)
    .map((item) => {
      const searchableText = `${item.title} ${item.description} ${item.category}`.toLocaleLowerCase();
      const reasons: string[] = [];
      let matchedCriteria = 0;

      if (keywords.length > 0 && keywords.some((keyword) => searchableText.includes(keyword))) {
        matchedCriteria += 1;
        reasons.push('Matches your interests');
      }
      if (preferences.category && item.category === preferences.category) {
        matchedCriteria += 1;
        reasons.push(`Category: ${item.category}`);
      }
      if (preferences.exchangeType && item.exchangeType === preferences.exchangeType) {
        matchedCriteria += 1;
        reasons.push(preferences.exchangeType);
      }
      if (preferences.hostelBlock && item.hostelBlock === preferences.hostelBlock) {
        matchedCriteria += 1;
        reasons.push(`Block ${item.hostelBlock}`);
      }

      return {
        item,
        score: Math.round((matchedCriteria / criterionCount) * 100),
        reasons,
      };
    })
    .filter((match) => match.score > 0)
    .sort((first, second) =>
      second.score - first.score || first.item.title.localeCompare(second.item.title)
    );
}

export function isVITStudentEmail(value: string): boolean {
  const clean = value.trim().toLowerCase();
  return /^[^\s@]+@(vitstudent\.ac\.in|student\.vit\.ac\.in)$/i.test(clean);
}

export function validateVITCampusItem(item: {
  title: string;
  description: string;
  category: string;
  condition: string;
  quantity: number;
  exchangeType: string;
  hostelBlock: string;
  expiresAt: Date;
  availableFrom: Date;
  availableUntil: Date;
  price?: number | null;
  borrowDays?: number | null;
  imageDataUrl?: string | null;
}): string | null {
  if (item.title.trim().length < 3 || item.title.trim().length > 90) return 'Title must be 3–90 characters.';
  if (item.description.trim().length < 5 || item.description.trim().length > 1200) return 'Description must be 5–1,200 characters.';
  if (!(VIT_ITEM_CATEGORIES as readonly string[]).includes(item.category)) return 'Choose a valid item category.';
  if (!(VIT_ITEM_CONDITIONS as readonly string[]).includes(item.condition)) return 'Choose a valid item condition.';
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) return 'Quantity must be a whole number from 1 to 100.';
  if (!(VIT_EXCHANGE_TYPES as readonly string[]).includes(item.exchangeType)) return 'Choose a valid exchange type.';
  if (!(VIT_HOSTEL_BLOCKS as readonly string[]).includes(item.hostelBlock)) return 'Choose a valid VIT hostel block.';
  if (
    Number.isNaN(item.availableFrom.getTime()) ||
    Number.isNaN(item.availableUntil.getTime()) ||
    item.availableFrom >= item.availableUntil ||
    item.expiresAt <= new Date() ||
    item.expiresAt > item.availableUntil
  ) return 'Choose valid availability dates and an expiry date within the availability period.';
  if (item.exchangeType === 'Sale' && (!Number.isFinite(item.price) || (item.price ?? 0) <= 0)) {
    return 'Enter a positive sale price.';
  }
  if (item.exchangeType === 'Borrow' && (!Number.isInteger(item.borrowDays) || (item.borrowDays ?? 0) < 1 || (item.borrowDays ?? 0) > 90)) {
    return 'Borrow duration must be 1–90 days.';
  }
  if (item.imageDataUrl && (
    !/^data:image\/(?:jpeg|png|webp);base64,/i.test(item.imageDataUrl) ||
    item.imageDataUrl.length > 700_000
  )) return 'Use a JPEG, PNG, or WebP image smaller than 500 KB after compression.';
  return null;
}
