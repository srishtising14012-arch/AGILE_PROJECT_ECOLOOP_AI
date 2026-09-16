export type AiConfidenceStatus = 'high' | 'medium' | 'low';
export type VerificationDecision = 'CONFIRMED' | 'CORRECTED' | 'REJECTED';
export type ResourceVerificationStatus =
  | 'AI_PENDING'
  | 'AI_CLASSIFIED'
  | 'AWAITING_VERIFICATION'
  | 'VERIFIED'
  | 'CORRECTION_REQUIRED'
  | 'USER_CORRECTED'
  | 'REJECTED';

export interface ResourceAiInput {
  title?: string;
  category?: string;
  description?: string;
  imageUrl?: string | null;
}

export interface ResourceAiAnalysis {
  material: string;
  category: string;
  condition: string;
  recommendedAction: string;
  confidence: number;
  requiresManualReview: boolean;
  analyzedAt: string;
  aiConfirmed?: boolean;
}

const ruleMap = [
  {
    material: 'Cardboard',
    category: 'Paper / Cardboard',
    keywords: ['cardboard', 'box', 'boxes', 'shipping box', 'packaging', 'corrugated', 'paperboard'],
  },
  {
    material: 'Plastic',
    category: 'Plastic',
    keywords: ['plastic', 'bottle', 'bottles', 'polybag', 'wrapper', 'container', 'packaging plastic'],
  },
  {
    material: 'Paper',
    category: 'Paper',
    keywords: ['paper', 'newspaper', 'magazine', 'document', 'notebook', 'office paper'],
  },
  {
    material: 'Glass',
    category: 'Glass',
    keywords: ['glass', 'jar', 'bottle', 'broken glass', 'window pane'],
  },
  {
    material: 'Metal',
    category: 'Metal',
    keywords: ['metal', 'steel', 'aluminium', 'aluminum', 'iron', 'copper', 'scrap metal'],
  },
  {
    material: 'Food Waste',
    category: 'Food Waste',
    keywords: ['food waste', 'vegetable scraps', 'fruit peels', 'leftover food', 'compost'],
  },
  {
    material: 'E-Waste',
    category: 'E-Waste',
    keywords: ['e-waste', 'electronics', 'phone', 'charger', 'battery', 'cable', 'circuit board'],
  },
  {
    material: 'Textile',
    category: 'Textile',
    keywords: ['cloth', 'fabric', 'shirt', 'clothes', 'textile', 'jeans', 'uniform'],
  },
  {
    material: 'Furniture',
    category: 'Furniture',
    keywords: ['chair', 'table', 'wooden chair', 'furniture', 'sofa', 'cabinet'],
  },
] as const;

function normalizeText(value: string | undefined): string {
  return (value ?? '').toLowerCase().trim();
}

function clampConfidence(value: number): number {
  return Math.min(0.99, Math.max(0.1, Number(value.toFixed(2))));
}

function detectCondition(text: string, material: string): string {
  if (/broken|damaged|cracked|shattered|ruined|torn|split/.test(text)) {
    return 'Damaged';
  }
  if (/new|unused|fresh|brand new|pristine/.test(text)) {
    return 'New';
  }
  if (/reusable|usable|good|working|intact|clean/.test(text)) {
    return 'Reusable';
  }
  if (/recyclable|recycle|recycling/.test(text)) {
    return 'Recyclable';
  }
  if (/non-recyclable|non recyclable|cannot recycle/.test(text)) {
    return 'Non-recyclable';
  }

  if (material === 'Food Waste') {
    return 'Recyclable';
  }

  return 'Unknown';
}

function recommendAction(material: string, condition: string): string {
  if (material === 'Food Waste') return 'Compost';
  if (material === 'E-Waste') return 'Specialized Disposal';
  if (material === 'Furniture') {
    return condition === 'Damaged' ? 'Repair / Reuse' : 'Reuse';
  }
  if (material === 'Textile') {
    return condition === 'Damaged' ? 'Recycle' : 'Donate';
  }
  if (condition === 'Damaged') return 'Recycle';
  if (condition === 'New' || condition === 'Reusable') return 'Reuse';
  if (condition === 'Recyclable') return 'Recycle';
  if (condition === 'Non-recyclable') return 'Specialized Disposal';
  return 'Reuse';
}

function deriveFallbackCategory(material: string): string {
  const map: Record<string, string> = {
    Cardboard: 'Paper / Cardboard',
    Plastic: 'Plastic',
    Paper: 'Paper',
    Glass: 'Glass',
    Metal: 'Metal',
    'Food Waste': 'Food Waste',
    'E-Waste': 'E-Waste',
    Textile: 'Textile',
    Furniture: 'Furniture',
  };

  return map[material] ?? 'Other';
}

export function getConfidenceStatus(confidence: number): AiConfidenceStatus {
  if (confidence >= 0.85) return 'high';
  if (confidence >= 0.6) return 'medium';
  return 'low';
}

export function getVerificationStatus(confidence: number): ResourceVerificationStatus {
  if (Number.isNaN(confidence)) return 'AI_PENDING';
  if (confidence >= 0.85) return 'AI_CLASSIFIED';
  return 'AWAITING_VERIFICATION';
}

export function getVerificationStatusLabel(status?: ResourceVerificationStatus | null): string {
  switch (status) {
    case 'AI_PENDING':
      return 'Pending AI';
    case 'AI_CLASSIFIED':
      return 'AI Classified';
    case 'AWAITING_VERIFICATION':
      return 'Awaiting Verification';
    case 'VERIFIED':
      return 'Verified';
    case 'CORRECTION_REQUIRED':
      return 'Correction Required';
    case 'USER_CORRECTED':
      return 'Corrected by User';
    case 'REJECTED':
      return 'Rejected';
    default:
      return 'Unverified';
  }
}

export function getVerificationStatusClasses(status?: ResourceVerificationStatus | null): string {
  switch (status) {
    case 'VERIFIED':
      return 'bg-emerald-100 text-emerald-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'USER_CORRECTED':
    case 'CORRECTION_REQUIRED':
      return 'bg-amber-100 text-amber-800';
    case 'AWAITING_VERIFICATION':
    case 'AI_CLASSIFIED':
      return 'bg-blue-100 text-blue-800';
    case 'AI_PENDING':
      return 'bg-slate-100 text-slate-700';
    default:
      return 'bg-orange-100 text-orange-800';
  }
}

export function buildFinalReviewSummary(input: {
  resourceTitle: string;
  quantity: number;
  unit: string;
  city: string;
  area?: string | null;
  availableFrom?: string | null;
  availableUntil?: string | null;
  aiMaterial?: string | null;
  aiCategory?: string | null;
  aiCondition?: string | null;
  aiAction?: string | null;
  confidence?: number | null;
}) {
  return {
    resourceTitle: input.resourceTitle || 'Untitled resource',
    quantity: `${input.quantity} ${input.unit || 'units'}`,
    location: [input.city, input.area].filter(Boolean).join(', ') || 'Not specified',
    availability: input.availableFrom && input.availableUntil
      ? `${new Date(input.availableFrom).toLocaleDateString()} – ${new Date(input.availableUntil).toLocaleDateString()}`
      : 'Not specified',
    aiMaterial: input.aiMaterial ?? 'Not available',
    aiCategory: input.aiCategory ?? 'Not available',
    aiCondition: input.aiCondition ?? 'Not available',
    aiAction: input.aiAction ?? 'Not available',
    confidencePercent: Math.round((input.confidence ?? 0) * 100),
  };
}

export function resolveVerificationOutcome(input: {
  userDecision: VerificationDecision;
  confidence: number;
  aiMaterial?: string | null;
  aiCategory?: string | null;
  aiCondition?: string | null;
  aiAction?: string | null;
  userMaterial?: string | null;
  userCategory?: string | null;
  userCondition?: string | null;
  userAction?: string | null;
}) {
  const finalMaterial = input.userDecision === 'CORRECTED'
    ? (input.userMaterial ?? input.aiMaterial ?? 'Other')
    : (input.aiMaterial ?? input.userMaterial ?? 'Other');
  const finalCategory = input.userDecision === 'CORRECTED'
    ? (input.userCategory ?? input.aiCategory ?? finalMaterial)
    : (input.aiCategory ?? input.userCategory ?? finalMaterial);
  const finalCondition = input.userDecision === 'CORRECTED'
    ? (input.userCondition ?? input.aiCondition ?? 'Reusable')
    : (input.aiCondition ?? input.userCondition ?? 'Reusable');
  const finalAction = input.userDecision === 'CORRECTED'
    ? (input.userAction ?? input.aiAction ?? 'Reuse')
    : (input.aiAction ?? input.userAction ?? 'Reuse');

  return {
    status: 'VERIFIED' as const,
    userDecision: input.userDecision,
    aiMaterial: input.aiMaterial ?? null,
    aiCategory: input.aiCategory ?? null,
    aiCondition: input.aiCondition ?? null,
    aiAction: input.aiAction ?? null,
    finalMaterial,
    finalCategory,
    finalCondition,
    finalAction,
    correction:
      input.userDecision === 'CORRECTED'
        ? {
            material: finalMaterial,
            category: finalCategory,
            condition: finalCondition,
            recommendedAction: finalAction,
          }
        : null,
  };
}

export function analyzeResourceWithAi(input: ResourceAiInput): ResourceAiAnalysis {
  const text = `${input.title ?? ''} ${input.category ?? ''} ${input.description ?? ''}`.toLowerCase();
  const hasImage = !!input.imageUrl && /^(data:|https?:|blob:)/i.test(input.imageUrl.trim());

  const bestMatch = ruleMap.find((rule) =>
    rule.keywords.some((keyword) => text.includes(keyword))
  );

  if (bestMatch) {
    const condition = detectCondition(text, bestMatch.material);
    const recommendedAction = recommendAction(bestMatch.material, condition);
    const confidence = clampConfidence(hasImage ? 0.9 : 0.42);
    const requiresManualReview = !hasImage || confidence < 0.6;

    return {
      material: bestMatch.material,
      category: bestMatch.category,
      condition,
      recommendedAction,
      confidence,
      requiresManualReview,
      analyzedAt: new Date().toISOString(),
    };
  }

  const fallbackMaterial = input.category
    ? Object.values(ruleMap).find((rule) =>
        normalizeText(rule.category).includes(normalizeText(input.category ?? ''))
      )?.material ?? 'Other'
    : 'Other';

  const condition = detectCondition(text, fallbackMaterial);
  const recommendedAction = recommendAction(fallbackMaterial, condition);
  const confidenceValue = clampConfidence(hasImage ? 0.58 : 0.42);

  return {
    material: fallbackMaterial,
    category: deriveFallbackCategory(fallbackMaterial),
    condition,
    recommendedAction,
    confidence: confidenceValue,
    requiresManualReview: true,
    analyzedAt: new Date().toISOString(),
  };
}
