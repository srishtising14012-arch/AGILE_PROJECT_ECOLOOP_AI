import { httpsCallable } from 'firebase/functions';
import { functions } from '@/lib/firebaseFunctions';

export interface EcoLevel {
  id: string;
  name: string;
  minimumPoints: number;
}

export interface EcoBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: string | null;
  progress: number;
  target: number;
}

export interface EcoMission {
  id: string;
  title: string;
  description: string;
  activityType: string;
  target: number;
  rewardPoints: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  claimedAt: string | null;
}

export interface EcoLedgerEntry {
  points: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  displayName: string;
  points: number;
  rank: number;
}

export interface GamificationDashboardData {
  points: number;
  level: {
    current: EcoLevel;
    next: EcoLevel | null;
    progress: number;
  };
  levels: EcoLevel[];
  badges: EcoBadge[];
  missions: EcoMission[];
  missionWeek: {
    weekId: string;
    timeZone: string;
  };
  milestones: {
    verifiedRecoveries: number;
    completedExchanges: number;
  };
  currentStreak: number;
  pointsLedger: EcoLedgerEntry[];
  leaderboardOptIn: boolean;
  leaderboardDisplayName: string;
  leaderboards: {
    weekly: {
      periodId: string;
      entries: LeaderboardEntry[];
    };
    monthly: {
      periodId: string;
      entries: LeaderboardEntry[];
    };
  };
}

export async function fetchGamificationDashboard(): Promise<GamificationDashboardData> {
  const callable = httpsCallable<void, GamificationDashboardData>(functions, 'getGamificationDashboard');
  const result = await callable();
  return result.data;
}

export async function claimMissionReward(missionId: string): Promise<{ success: boolean; pointsAwarded: number }> {
  const callable = httpsCallable<{ missionId: string }, { success: boolean; pointsAwarded: number }>(
    functions,
    'claimEcoMission'
  );
  const result = await callable({ missionId });
  return result.data;
}

export async function updateLeaderboardPreferences(
  optIn: boolean,
  displayName?: string
): Promise<{ success: boolean }> {
  const callable = httpsCallable<{ optIn: boolean; displayName?: string }, { success: boolean }>(
    functions,
    'setEcoLeaderboardPreferences'
  );
  const result = await callable({ optIn, displayName });
  return result.data;
}

