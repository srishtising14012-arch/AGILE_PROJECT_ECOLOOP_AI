import { describe, expect, it } from 'vitest';
import { analyzeResourceWithAi, getConfidenceStatus } from './aiAnalysis';

describe('analyzeResourceWithAi', () => {
  it('detects cardboard from a packaging description and returns structured AI output', () => {
    const result = analyzeResourceWithAi({
      title: 'Cardboard Boxes',
      category: 'Paper',
      description: 'Used shipping boxes and packaging materials in good reusable condition',
      imageUrl: 'data:image/png;base64,abc123',
    });

    expect(result.material).toBe('Cardboard');
    expect(result.category).toContain('Cardboard');
    expect(result.condition).toBe('Reusable');
    expect(result.recommendedAction).toBe('Reuse');
    expect(result.confidence).toBeGreaterThan(0.8);
    expect(getConfidenceStatus(result.confidence)).toBe('high');
  });

  it('requires manual review when no image is provided', () => {
    const result = analyzeResourceWithAi({
      title: 'Plastic Bottles',
      category: 'Plastic',
      description: 'Mixed plastic bottles',
    });

    expect(result.requiresManualReview).toBe(true);
    expect(getConfidenceStatus(result.confidence)).toBe('low');
  });
});
