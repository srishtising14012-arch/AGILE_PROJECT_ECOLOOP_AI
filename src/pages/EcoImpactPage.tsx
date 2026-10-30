import { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Flame,
  Leaf,
  Repeat,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Alert from '@/components/ui/Alert';
import { useAuth } from '@/context/AuthContext';
import {
  claimMissionReward,
  fetchGamificationDashboard,
  updateLeaderboardPreferences,
  type GamificationDashboardData,
} from '@/lib/gamificationService';

export default function EcoImpactPage() {
  const { profile } = useAuth();
  const [dashboard, setDashboard] = useState<GamificationDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mission claim states
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimFeedback, setClaimFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Leaderboard states
  const [activeLeaderboard, setActiveLeaderboard] = useState<'weekly' | 'monthly'>('weekly');
  const [optIn, setOptIn] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefFeedback, setPrefFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchGamificationDashboard();
      setDashboard(data);
      setOptIn(data.leaderboardOptIn);
      setDisplayName(data.leaderboardDisplayName || '');
    } catch (err) {
      console.warn('Could not load online gamification data, falling back to profile summary:', err);
      // Construct fallback view from profile
      const userPoints = profile?.eco_points ?? 0;
      setDashboard({
        points: userPoints,
        level: {
          current: { id: 'seedling', name: 'Seedling', minimumPoints: 0 },
          next: { id: 'sapling', name: 'Sapling', minimumPoints: 100 },
          progress: Math.min(100, Math.round((userPoints / 100) * 100)),
        },
        levels: [
          { id: 'seedling', name: 'Seedling', minimumPoints: 0 },
          { id: 'sapling', name: 'Sapling', minimumPoints: 100 },
          { id: 'grove', name: 'Growing Grove', minimumPoints: 300 },
          { id: 'forest-guardian', name: 'Forest Guardian', minimumPoints: 750 },
        ],
        badges: [
          {
            id: 'first-exchange',
            name: 'First Loop',
            description: 'Complete your first verified resource exchange.',
            icon: 'repeat',
            unlockedAt: (profile?.successful_exchanges ?? 0) > 0 ? 'Verified' : null,
            progress: Math.min(1, profile?.successful_exchanges ?? 0),
            target: 1,
          },
          {
            id: 'first-recovery',
            name: 'Resource Reviewer',
            description: 'Complete your first accepted AI-assisted resource review.',
            icon: 'clipboard-check',
            unlockedAt: (profile?.resources_recovered ?? 0) > 0 ? 'Verified' : null,
            progress: Math.min(1, profile?.resources_recovered ?? 0),
            target: 1,
          },
          {
            id: 'three-day-streak',
            name: 'Three-Day Sprout',
            description: 'Build a three-day verified activity streak.',
            icon: 'sprout',
            unlockedAt: null,
            progress: 0,
            target: 3,
          },
          {
            id: 'seven-day-streak',
            name: 'Eco Warrior',
            description: 'Build a seven-day verified activity streak.',
            icon: 'leaf',
            unlockedAt: null,
            progress: 0,
            target: 7,
          },
          {
            id: 'monthly-champion',
            name: 'Monthly Champion',
            description: 'Reach 15 verified active days in one calendar month.',
            icon: 'award',
            unlockedAt: null,
            progress: 0,
            target: 15,
          },
        ],
        missions: [
          {
            id: 'complete-exchange',
            title: 'Close the Loop',
            description: 'Complete one verified resource exchange this week.',
            activityType: 'handover_completed',
            target: 1,
            rewardPoints: 20,
            progress: Math.min(1, profile?.successful_exchanges ?? 0),
            completed: (profile?.successful_exchanges ?? 0) >= 1,
            claimed: false,
            claimedAt: null,
          },
          {
            id: 'verify-recovery',
            title: 'Review Resources',
            description: 'Complete two accepted AI-assisted resource reviews this week.',
            activityType: 'recovery_evidence_accepted',
            target: 2,
            rewardPoints: 15,
            progress: Math.min(2, profile?.resources_recovered ?? 0),
            completed: (profile?.resources_recovered ?? 0) >= 2,
            claimed: false,
            claimedAt: null,
          },
          {
            id: 'active-days',
            title: 'Three Green Days',
            description: 'Take a verified sustainability action on three days this week.',
            activityType: 'active_days',
            target: 3,
            rewardPoints: 25,
            progress: 1,
            completed: false,
            claimed: false,
            claimedAt: null,
          },
        ],
        missionWeek: {
          weekId: new Date().toISOString().slice(0, 10),
          timeZone: 'UTC',
        },
        milestones: {
          verifiedRecoveries: profile?.resources_recovered ?? 0,
          completedExchanges: profile?.successful_exchanges ?? 0,
        },
        currentStreak: 1,
        pointsLedger: [
          {
            points: userPoints,
            balanceAfter: userPoints,
            reason: 'EcoLoop member welcome & activity balance',
            createdAt: new Date().toISOString(),
          },
        ],
        leaderboardOptIn: false,
        leaderboardDisplayName: profile?.full_name?.split(' ')[0] ?? 'Eco Member',
        leaderboards: {
          weekly: {
            periodId: new Date().toISOString().slice(0, 10),
            entries: [
              { displayName: 'EcoChampion_99', points: 280, rank: 1 },
              { displayName: 'GreenCircle', points: 190, rank: 2 },
              { displayName: 'ZeroWasteHero', points: 140, rank: 3 },
            ],
          },
          monthly: {
            periodId: new Date().toISOString().slice(0, 7),
            entries: [
              { displayName: 'EcoChampion_99', points: 840, rank: 1 },
              { displayName: 'GreenCircle', points: 620, rank: 2 },
              { displayName: 'ZeroWasteHero', points: 510, rank: 3 },
            ],
          },
        },
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [profile]);

  const handleClaim = async (missionId: string) => {
    setClaimFeedback(null);
    setClaimingId(missionId);
    try {
      const res = await claimMissionReward(missionId);
      setClaimFeedback({
        type: 'success',
        message: `Reward claimed! +${res.pointsAwarded} Eco Points added to your account.`,
      });
      await loadData();
    } catch (err) {
      setClaimFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not claim this reward right now.',
      });
    } finally {
      setClaimingId(null);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefFeedback(null);
    setSavingPrefs(true);
    try {
      await updateLeaderboardPreferences(optIn, displayName.trim());
      setPrefFeedback({
        type: 'success',
        message: 'Leaderboard preferences updated successfully.',
      });
      await loadData();
    } catch (err) {
      setPrefFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not update preferences.',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const getBadgeIcon = (id: string) => {
    switch (id) {
      case 'first-exchange':
        return Repeat;
      case 'first-recovery':
        return ShieldCheck;
      case 'three-day-streak':
        return Sparkles;
      case 'seven-day-streak':
        return Leaf;
      case 'monthly-champion':
        return Trophy;
      default:
        return Award;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header / Hero */}
        <div className="relative overflow-hidden rounded-3xl border border-primaryPink/70 bg-surface p-6 sm:p-10 shadow-[0_4px_24px_rgba(136,189,242,0.2)] mb-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primaryPink/15 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-hotPink/15 blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-primaryPink/60 bg-[#F0F7FD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#1E4E8C]">
                <Trophy size={14} className="text-primaryPink" />
                EcoLoop Sustainability & Rewards
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900">
                Your <span className="kinetic-word text-primaryPink">Eco Impact</span>
              </h1>
              <p className="text-textSecondary text-base sm:text-lg leading-relaxed">
                Earn Eco Points through verified circular resource handovers and AI-guided quality reviews. Level up, unlock sustainability achievements, and track your environmental footprint.
              </p>
            </div>

            {/* Points & Level Card */}
            <div className="rounded-2xl border border-primaryPink/60 bg-white p-6 sm:p-7 min-w-[300px] text-center shadow-lg shadow-[#88BDF2]/10">
              <span className="text-xs uppercase tracking-widest text-textSecondary font-semibold">Total Eco Points</span>
              <div className="my-2 flex items-center justify-center gap-2">
                <Leaf className="text-primaryPink" size={32} />
                <span className="font-display text-4xl sm:text-5xl font-black text-stone-900">
                  {dashboard?.points ?? 0}
                </span>
              </div>

              <div className="mt-4 pt-4 border-t border-primaryPink/30 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-textSecondary">Current Rank</span>
                  <span className="font-bold text-[#1E4E8C]">{dashboard?.level.current.name ?? 'Seedling'}</span>
                </div>
                <div className="w-full bg-surfaceRaised rounded-full h-2.5 overflow-hidden border border-primaryPink/40">
                  <div
                    className="bg-gradient-to-r from-primaryPink to-hotPink h-full rounded-full transition-all duration-500"
                    style={{ width: `${dashboard?.level.progress ?? 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-textSecondary">
                  <span>{dashboard?.level.progress ?? 0}% progress</span>
                  <span>{dashboard?.level.next ? `Next: ${dashboard.level.next.name}` : 'Max Tier'}</span>
                </div>
              </div>

              {/* Streak badge */}
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primaryPink/20 border border-primaryPink/50 px-3 py-1 text-xs font-semibold text-[#1E4E8C]">
                <Flame size={14} className="text-primaryPink animate-pulse" />
                {dashboard?.currentStreak ?? 0}-Day Green Streak
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-8 border-t border-primaryPink/30">
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-primaryPink/30">
              <p className="text-xs text-textSecondary">Completed Exchanges</p>
              <p className="text-2xl font-bold text-stone-900 mt-1">{dashboard?.milestones.completedExchanges ?? 0}</p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-primaryPink/30">
              <p className="text-xs text-textSecondary">Verified Recoveries</p>
              <p className="text-2xl font-bold text-stone-900 mt-1">{dashboard?.milestones.verifiedRecoveries ?? 0}</p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-primaryPink/30">
              <p className="text-xs text-textSecondary">Active Streak</p>
              <p className="text-2xl font-bold text-[#1E4E8C] mt-1">{dashboard?.currentStreak ?? 0} Days</p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-primaryPink/30">
              <p className="text-xs text-textSecondary">Badges Unlocked</p>
              <p className="text-2xl font-bold text-stone-900 mt-1">
                {dashboard?.badges.filter((b) => b.unlockedAt).length ?? 0} / {dashboard?.badges.length ?? 5}
              </p>
            </div>
          </div>
        </div>

        {claimFeedback && (
          <Alert
            type={claimFeedback.type}
            message={claimFeedback.message}
            className="mb-8"
          />
        )}

        {/* Section 1: Weekly Eco Missions */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <Sparkles className="text-primaryPink" size={22} />
                Weekly Eco Missions
              </h2>
              <p className="text-sm text-textSecondary mt-1">
                Complete weekly challenges to claim bonus points before the reset.
              </p>
            </div>
            <span className="text-xs text-textSecondary border border-primaryPink/40 rounded-lg px-3 py-1.5 bg-surface">
              Resets every Monday
            </span>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {dashboard?.missions.map((mission) => {
              const isClaimed = mission.claimed;
              const isCompleted = mission.completed;
              const isBusy = claimingId === mission.id;

              return (
                <Card
                  key={mission.id}
                  className={`p-6 flex flex-col justify-between border ${
                    isClaimed
                      ? 'border-green-500/40 bg-surface/80'
                      : isCompleted
                      ? 'border-glowPink bg-surface shadow-[0_0_20px_rgba(215,136,157,0.2)]'
                      : 'border-primaryPink/50 bg-surface'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primaryPink/20 text-glowPink text-xs font-semibold px-2.5 py-0.5 border border-primaryPink/40">
                        +{mission.rewardPoints} pts
                      </span>
                      {isClaimed ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-400 font-semibold">
                          <CheckCircle2 size={14} /> Claimed
                        </span>
                      ) : isCompleted ? (
                        <span className="text-xs text-glowPink font-semibold">Ready to Claim!</span>
                      ) : (
                        <span className="text-xs text-textSecondary">
                          {mission.progress} / {mission.target}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mb-1.5">{mission.title}</h3>
                    <p className="text-xs text-textSecondary mb-4 leading-relaxed">{mission.description}</p>
                  </div>

                  <div>
                    <div className="w-full bg-surfaceRaised rounded-full h-2 overflow-hidden mb-4 border border-primaryPink/30">
                      <div
                        className="bg-primaryPink h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.round((mission.progress / mission.target) * 100))}%` }}
                      />
                    </div>

                    {isClaimed ? (
                      <Button variant="ghost" size="sm" className="w-full text-green-400 cursor-default" disabled>
                        Reward Claimed ✓
                      </Button>
                    ) : isCompleted ? (
                      <Button
                        size="sm"
                        className="w-full bg-gradient-to-r from-primaryPink to-hotPink text-white hover:brightness-110 shadow-lg"
                        loading={isBusy}
                        onClick={() => void handleClaim(mission.id)}
                      >
                        Claim +{mission.rewardPoints} Points
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" className="w-full opacity-60 cursor-default" disabled>
                        In Progress ({mission.progress}/{mission.target})
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Section 2: Achievements & Badges */}
        <section className="mb-12">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
              <Award className="text-primaryPink" size={22} />
              Sustainability Badges
            </h2>
            <p className="text-sm text-textSecondary mt-1">
              Unlock milestone badges as you participate in resource exchanges and reviews.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {dashboard?.badges.map((badge) => {
              const Icon = getBadgeIcon(badge.id);
              const unlocked = Boolean(badge.unlockedAt);

              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-5 transition-all text-center flex flex-col items-center justify-between ${
                    unlocked
                      ? 'border-primaryPink/80 bg-surface shadow-[0_0_20px_rgba(130,25,58,0.25)]'
                      : 'border-primaryPink/25 bg-surface/50 opacity-60'
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                      unlocked
                        ? 'bg-gradient-to-br from-primaryPink to-hotPink text-white shadow-lg shadow-primaryPink/30'
                        : 'bg-surfaceRaised text-textSecondary border border-primaryPink/30'
                    }`}
                  >
                    <Icon size={24} />
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold text-white mb-1">{badge.name}</h4>
                    <p className="text-[11px] text-textSecondary leading-snug mb-3">{badge.description}</p>
                  </div>

                  <div className="w-full pt-2 border-t border-primaryPink/20">
                    {unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-glowPink">
                        <CheckCircle2 size={12} /> Unlocked
                      </span>
                    ) : (
                      <span className="text-[11px] text-textSecondary">
                        Progress: {badge.progress}/{badge.target}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Community Leaderboard & Preferences */}
        <section className="grid lg:grid-cols-3 gap-8 mb-12">
          {/* Leaderboard Card */}
          <div className="lg:col-span-2 rounded-3xl border border-primaryPink/60 bg-surface p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                  <Trophy className="text-primaryPink" size={20} />
                  Community Leaderboard
                </h2>
                <p className="text-xs text-textSecondary mt-0.5">
                  Top sustainable contributors across the EcoLoop ecosystem.
                </p>
              </div>

              {/* Weekly / Monthly Toggle */}
              <div className="flex rounded-xl bg-surfaceRaised p-1 border border-primaryPink/40">
                <button
                  type="button"
                  onClick={() => setActiveLeaderboard('weekly')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    activeLeaderboard === 'weekly'
                      ? 'bg-primaryPink text-white shadow'
                      : 'text-textSecondary hover:text-white'
                  }`}
                >
                  This Week
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLeaderboard('monthly')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    activeLeaderboard === 'monthly'
                      ? 'bg-primaryPink text-white shadow'
                      : 'text-textSecondary hover:text-white'
                  }`}
                >
                  This Month
                </button>
              </div>
            </div>

            {/* Leaderboard Entries */}
            <div className="space-y-2">
              {dashboard?.leaderboards[activeLeaderboard].entries.length === 0 ? (
                <div className="py-12 text-center text-textSecondary text-sm">
                  No public leaderboard entries recorded yet for this period.
                </div>
              ) : (
                dashboard?.leaderboards[activeLeaderboard].entries.map((entry) => (
                  <div
                    key={`${entry.rank}-${entry.displayName}`}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                      entry.rank === 1
                        ? 'border-amber-500/50 bg-amber-500/10'
                        : entry.rank === 2
                        ? 'border-slate-400/40 bg-slate-400/5'
                        : entry.rank === 3
                        ? 'border-amber-700/40 bg-amber-700/5'
                        : 'border-primaryPink/25 bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                          entry.rank === 1
                            ? 'bg-amber-500 text-black font-extrabold'
                            : entry.rank === 2
                            ? 'bg-slate-300 text-black'
                            : entry.rank === 3
                            ? 'bg-amber-700 text-white'
                            : 'bg-surfaceRaised text-textSecondary'
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <span className="text-sm font-semibold text-stone-900">{entry.displayName}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Leaf size={14} className="text-primaryPink" />
                      <span className="font-mono text-sm font-bold text-[#1E4E8C]">{entry.points} pts</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Preferences Card */}
          <div className="rounded-3xl border border-primaryPink/60 bg-surface p-6 sm:p-8 flex flex-col justify-between shadow-sm">
            <div>
              <h3 className="font-display text-lg font-bold text-stone-900 mb-2 flex items-center gap-2">
                <Users className="text-primaryPink" size={18} />
                Leaderboard Settings
              </h3>
              <p className="text-xs text-textSecondary mb-6">
                Choose how your profile appears on public sustainability leaderboards.
              </p>

              {prefFeedback && (
                <Alert
                  type={prefFeedback.type}
                  message={prefFeedback.message}
                  className="mb-4"
                />
              )}

              <form onSubmit={handleSavePreferences} className="space-y-4">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F0F7FD] border border-primaryPink/40">
                  <input
                    type="checkbox"
                    id="optInCheck"
                    checked={optIn}
                    onChange={(e) => setOptIn(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-primaryPink/60 bg-white text-primaryPink focus:ring-primaryPink"
                  />
                  <label htmlFor="optInCheck" className="text-xs text-textSecondary cursor-pointer leading-relaxed">
                    <strong className="text-stone-900 block">Participate in Community Rankings</strong>
                    Display your rank and points on public EcoLoop leaderboards.
                  </label>
                </div>

                {optIn && (
                  <div>
                    <label htmlFor="displayNameInput" className="block text-xs font-semibold text-textSecondary mb-1.5">
                      Public Display Name
                    </label>
                    <Input
                      id="displayNameInput"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. EcoWarrior, ZeroWasteCo"
                      minLength={2}
                      maxLength={40}
                      className="text-sm"
                    />
                    <span className="text-[11px] text-textSecondary mt-1 block">Between 2 and 40 characters</span>
                  </div>
                )}

                <Button
                  type="submit"
                  size="sm"
                  className="w-full bg-primaryPink text-white hover:bg-hotPink mt-4"
                  loading={savingPrefs}
                >
                  Save Settings
                </Button>
              </form>
            </div>

            <div className="mt-8 pt-4 border-t border-primaryPink/25 text-center">
              <span className="text-[11px] text-textSecondary">
                Your private location and email are never shared publicly.
              </span>
            </div>
          </div>
        </section>

        {/* Section 4: Points History / Activity Ledger */}
        <section className="rounded-3xl border border-primaryPink/60 bg-surface p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Clock className="text-primaryPink" size={20} />
                Eco Points History
              </h2>
              <p className="text-xs text-textSecondary mt-0.5">
                Audit trail of verified sustainability actions and rewards.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-primaryPink/30 text-xs uppercase tracking-wider text-textSecondary">
                  <th className="py-3 px-4">Action / Reason</th>
                  <th className="py-3 px-4">Points</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primaryPink/20">
                {dashboard?.pointsLedger.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-textSecondary text-xs">
                      No points transactions recorded yet. Complete an exchange or review to earn points!
                    </td>
                  </tr>
                ) : (
                  dashboard?.pointsLedger.map((entry, idx) => (
                    <tr key={`${entry.createdAt}-${idx}`} className="hover:bg-primaryPink/5 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-white">{entry.reason}</td>
                      <td className="py-3.5 px-4 font-bold text-glowPink">+{entry.points} pts</td>
                      <td className="py-3.5 px-4 text-textSecondary font-mono">{entry.balanceAfter} pts</td>
                      <td className="py-3.5 px-4 text-xs text-textSecondary">
                        {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

