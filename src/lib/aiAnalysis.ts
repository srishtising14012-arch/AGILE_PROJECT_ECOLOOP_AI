export type AiConfidenceStatus = 'high' | 'medium' | 'low';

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
