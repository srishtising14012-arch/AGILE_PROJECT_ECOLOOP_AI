import { describe, expect, it } from 'vitest';
import {
  isVITStudentEmail,
  rankVITCampusMatches,
  validateVITCampusItem,
  type VITMatchCandidate,
  type VITMatchPreferences,
  type VITExchangeType,
  type VITHostelBlock,
} from './vitCampus';

const validListing = () => ({
  title: 'Unused textbook',
  description: 'A well-kept book for the next semester.',
  category: 'Books & stationery',
  condition: 'Good',
  quantity: 1,
  exchangeType: 'Giveaway' as VITExchangeType,
  hostelBlock: 'A' as VITHostelBlock,
  availableFrom: new Date(Date.now() + 60_000),
  availableUntil: new Date(Date.now() + 8 * 86400_000),
  expiresAt: new Date(Date.now() + 5 * 86400_000),
  imageDataUrl: null,
  price: null,
  borrowDays: null,
});

const matchCandidate = (overrides: Partial<VITMatchCandidate> = {}): VITMatchCandidate => ({
  id: 'item-1',
  ownerId: 'provider-1',
  title: 'Calculus textbook',
  description: 'Good condition student textbook',
  category: 'Books & stationery',
  exchangeType: 'Giveaway',
  hostelBlock: 'A',
  status: 'ACTIVE',
  ...overrides,
});

describe('VIT campus eligibility and listing validation', () => {
  it('accepts only the VIT student email domain without case sensitivity', () => {
    expect(isVITStudentEmail('student@vitstudent.ac.in')).toBe(true);
    expect(isVITStudentEmail('Student@VITSTUDENT.AC.IN')).toBe(true);
    expect(isVITStudentEmail('student@student.vit.ac.in')).toBe(true);
    expect(isVITStudentEmail('Student@STUDENT.VIT.AC.IN')).toBe(true);
    expect(isVITStudentEmail('student@gmail.com')).toBe(false);
    expect(isVITStudentEmail('student@vitstudent.ac.in.attacker.test')).toBe(false);
    expect(isVITStudentEmail('student @vitstudent.ac.in')).toBe(false);
    expect(isVITStudentEmail('')).toBe(false);
  });

  it('accepts a valid listing and configured hostel blocks', () => {
    expect(validateVITCampusItem(validListing())).toBeNull();
    expect(validateVITCampusItem({ ...validListing(), hostelBlock: 'S' })).toBeNull();
  });

  it('rejects invalid hostel blocks and expired listing dates', () => {
    expect(validateVITCampusItem({ ...validListing(), hostelBlock: 'H' })).toContain('hostel block');
    expect(validateVITCampusItem({
      ...validListing(),
      expiresAt: new Date(Date.now() - 60_000),
    })).toContain('expiry date');
  });

  it('requires prices and borrowing duration only for applicable exchange types', () => {
    expect(validateVITCampusItem({
      ...validListing(),
      exchangeType: 'Sale',
      price: null,
    })).toContain('sale price');
    expect(validateVITCampusItem({
      ...validListing(),
      exchangeType: 'Borrow',
      borrowDays: 0,
    })).toContain('Borrow duration');
    expect(validateVITCampusItem({
      ...validListing(),
      exchangeType: 'Sale',
      price: 250,
    })).toBeNull();
  });

  it('ranks active campus listings by the receiver preferences and explains matches', () => {
    const preferences: VITMatchPreferences = {
      interests: 'calculus, calculator',
      category: 'Books & stationery',
      exchangeType: 'Giveaway',
      hostelBlock: 'A',
    };
    const matches = rankVITCampusMatches([
      matchCandidate(),
      matchCandidate({
        id: 'item-2',
        title: 'Calculator',
        category: 'Electronics',
        exchangeType: 'Sale',
        hostelBlock: 'B',
      }),
      matchCandidate({ id: 'item-3', status: 'REMOVED' }),
      matchCandidate({ id: 'item-4', ownerId: 'receiver-1' }),
    ], preferences, 'receiver-1');

    expect(matches.map((match) => match.item.id)).toEqual(['item-1', 'item-2']);
    expect(matches[0].score).toBe(100);
    expect(matches[0].reasons).toEqual([
      'Matches your interests',
      'Category: Books & stationery',
      'Giveaway',
      'Block A',
    ]);
    expect(matches[1].score).toBe(25);
  });

  it('returns no recommendations until at least one preference is set', () => {
    expect(rankVITCampusMatches(
      [matchCandidate()],
      { interests: '', category: '', exchangeType: '', hostelBlock: '' },
      'receiver-1'
    )).toEqual([]);
  });
});
