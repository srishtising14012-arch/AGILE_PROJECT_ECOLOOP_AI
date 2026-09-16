import { describe, expect, it } from 'vitest';
import {
  analyzeResourceWithAi,
  buildFinalReviewSummary,
  getConfidenceStatus,
  getVerificationStatus,
  getVerificationStatusLabel,
  resolveVerificationOutcome,
  type VerificationDecision,
} from './aiAnalysis';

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

  it('marks high-confidence AI results as verified upon confirmation', () => {
    const outcome = resolveVerificationOutcome({
      userDecision: 'CONFIRMED',
      confidence: 0.92,
      aiMaterial: 'Cardboard',
      userMaterial: 'Cardboard',
    });

    expect(outcome.status).toBe('VERIFIED');
    expect(outcome.userDecision).toBe('CONFIRMED');
    expect(outcome.finalMaterial).toBe('Cardboard');
  });

  it('preserves the AI prediction when the user corrects it', () => {
    const outcome = resolveVerificationOutcome({
      userDecision: 'CORRECTED',
      confidence: 0.52,
      aiMaterial: 'Plastic',
      userMaterial: 'Metal',
      userCategory: 'Metal',
      userCondition: 'Reusable',
      userAction: 'Recycle',
    });

    expect(outcome.status).toBe('VERIFIED');
    expect(outcome.aiMaterial).toBe('Plastic');
    expect(outcome.finalMaterial).toBe('Metal');
    expect(outcome.correction?.material).toBe('Metal');
  });

  it('requires manual review for low-confidence predictions', () => {
    const status = getVerificationStatus(0.42);
    expect(status).toBe('AWAITING_VERIFICATION');
  });

  it('allows known verification decisions to be typed explicitly', () => {
    const decision: VerificationDecision = 'CORRECTED';
    expect(decision).toBe('CORRECTED');
  });

  it('builds a final review summary including listing and AI details', () => {
    const review = buildFinalReviewSummary({
      resourceTitle: 'Used Cardboard Boxes',
      quantity: 30,
      unit: 'kg',
      city: 'Vellore',
      area: 'Katpadi',
      availableFrom: '2026-08-23',
      availableUntil: '2026-08-25',
      aiMaterial: 'Cardboard',
      aiCategory: 'Paper / Cardboard',
      aiCondition: 'Reusable',
      aiAction: 'Reuse',
      confidence: 0.94,
    });

    expect(review.resourceTitle).toBe('Used Cardboard Boxes');
    expect(review.quantity).toBe('30 kg');
    expect(review.location).toBe('Vellore, Katpadi');
    expect(review.aiMaterial).toBe('Cardboard');
    expect(review.confidencePercent).toBe(94);
  });

  it('maps verification states to readable status labels', () => {
    expect(getVerificationStatusLabel('VERIFIED')).toBe('Verified');
    expect(getVerificationStatusLabel('AWAITING_VERIFICATION')).toBe('Awaiting Verification');
    expect(getVerificationStatusLabel('REJECTED')).toBe('Rejected');
  });
});
