import { describe, expect, it, vi } from 'vitest';
import {
  claimMissionReward,
  fetchGamificationDashboard,
  updateLeaderboardPreferences,
} from './gamificationService';

vi.mock('firebase/functions', () => ({
  getFunctions: vi.fn(),
  connectFunctionsEmulator: vi.fn(),
  httpsCallable: vi.fn((_functions, name: string) => {
    if (name === 'getGamificationDashboard') {
      return vi.fn().mockResolvedValue({
        data: {
          points: 150,
          level: {
            current: { id: 'sapling', name: 'Sapling', minimumPoints: 100 },
            next: { id: 'grove', name: 'Growing Grove', minimumPoints: 300 },
            progress: 25,
          },
          levels: [],
          badges: [],
          missions: [],
          missionWeek: { weekId: '2026-10-05', timeZone: 'UTC' },
          milestones: { verifiedRecoveries: 2, completedExchanges: 1 },
          currentStreak: 3,
          pointsLedger: [],
          leaderboardOptIn: true,
          leaderboardDisplayName: 'Green Pioneer',
          leaderboards: {
            weekly: { periodId: '2026-10-05', entries: [] },
            monthly: { periodId: '2026-10', entries: [] },
          },
        },
      });
    }
    if (name === 'claimEcoMission') {
      return vi.fn().mockResolvedValue({
        data: { success: true, pointsAwarded: 20 },
      });
    }
    if (name === 'setEcoLeaderboardPreferences') {
      return vi.fn().mockResolvedValue({
        data: { success: true },
      });
    }
    return vi.fn().mockResolvedValue({ data: {} });
  }),
}));

describe('gamificationService', () => {
  it('fetches gamification dashboard data from callable function', async () => {
    const data = await fetchGamificationDashboard();
    expect(data.points).toBe(150);
    expect(data.level.current.name).toBe('Sapling');
    expect(data.currentStreak).toBe(3);
    expect(data.leaderboardDisplayName).toBe('Green Pioneer');
  });

  it('claims mission reward through callable function', async () => {
    const result = await claimMissionReward('complete-exchange');
    expect(result.success).toBe(true);
    expect(result.pointsAwarded).toBe(20);
  });

  it('updates leaderboard preferences', async () => {
    const result = await updateLeaderboardPreferences(true, 'Green Warrior');
    expect(result.success).toBe(true);
  });
});

