import { describe, expect, it } from 'vitest';
import {
  ECO_GAMIFICATION_RULES,
  getAchievementProgress,
  getCurrentEcoStreak,
  getEcoLevel,
  getEcoMissionClaimId,
  getEcoPointsLedgerId,
  getEcoWeekStartDate,
  getMissionProgress,
  type GamificationActivity,
} from '../src/gamificationRules.js';

function activity(
  type: GamificationActivity['type'],
  activityDate: string,
  createdAt = `${activityDate}T12:00:00.000Z`
): GamificationActivity {
  return { type, activityDate, createdAt };
}

describe('Eco gamification rules', () => {
  it('progresses through configured point levels and caps at the highest level', () => {
    expect(getEcoLevel(0).current.id).toBe('seedling');
    expect(getEcoLevel(100).current.id).toBe('sapling');
    expect(getEcoLevel(200).progress).toBe(50);
    expect(getEcoLevel(750).current.id).toBe('forest-guardian');
    expect(getEcoLevel(900).progress).toBe(100);
  });

  it('starts weekly missions on Monday and rejects invalid dates', () => {
    expect(getEcoWeekStartDate('2026-03-08')).toBe('2026-03-02');
    expect(() => getEcoWeekStartDate('2026-02-30')).toThrow();
  });

  it('uses deterministic event and participant identities to prevent duplicate claims', () => {
    expect(getEcoPointsLedgerId('completed_exchange__resource-1', 'provider-1'))
      .toBe(getEcoPointsLedgerId('completed_exchange__resource-1', 'provider-1'));
    expect(getEcoPointsLedgerId('completed_exchange__resource-1', 'provider-1'))
      .not.toBe(getEcoPointsLedgerId('completed_exchange__resource-1', 'receiver-1'));
    expect(getEcoMissionClaimId('2026-03-02', 'active-days', 'user-1'))
      .toBe(getEcoMissionClaimId('2026-03-02', 'active-days', 'user-1'));
    expect(getEcoMissionClaimId('2026-03-02', 'active-days', 'user-1'))
      .not.toBe(getEcoMissionClaimId('2026-03-09', 'active-days', 'user-1'));
  });

  it('counts mission actions and unique meaningful activity days', () => {
    const actions = [
      activity('handover_completed', '2026-03-02'),
      activity('recovery_evidence_accepted', '2026-03-02', '2026-03-02T15:00:00.000Z'),
      activity('recovery_evidence_accepted', '2026-03-04'),
    ];
    expect(getMissionProgress('complete-exchange', actions)).toBe(1);
    expect(getMissionProgress('verify-recovery', actions)).toBe(2);
    expect(getMissionProgress('active-days', actions)).toBe(2);
    expect(ECO_GAMIFICATION_RULES.missions.every((mission) => mission.rewardPoints > 0)).toBe(true);
    expect(ECO_GAMIFICATION_RULES.points).toEqual({
      verifiedRecoveryEvidence: 15,
      completedExchangePerParticipant: 50,
    });
  });

  it('unlocks badges from verified events and reports the achievement date', () => {
    const badges = getAchievementProgress([
      activity('handover_completed', '2026-03-02'),
      activity('recovery_evidence_accepted', '2026-03-03'),
      activity('handover_completed', '2026-03-04'),
    ]);
    expect(badges.find((badge) => badge.id === 'first-exchange')?.unlockedAt).toBe('2026-03-02');
    expect(badges.find((badge) => badge.id === 'first-recovery')?.unlockedAt).toBe('2026-03-03');
  });

  it('handles current streaks across midnight and counts duplicate-day actions once', () => {
    const actions = [
      activity('handover_completed', '2026-03-01'),
      activity('recovery_evidence_accepted', '2026-03-01', '2026-03-01T15:00:00.000Z'),
      activity('handover_completed', '2026-03-02'),
    ];
    expect(getCurrentEcoStreak(actions, '2026-03-02')).toBe(2);
    expect(getCurrentEcoStreak(actions, '2026-03-05')).toBe(0);
  });
});
