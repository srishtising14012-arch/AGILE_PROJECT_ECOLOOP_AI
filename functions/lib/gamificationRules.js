"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ECO_GAMIFICATION_RULES = void 0;
exports.getEcoWeekStartDate = getEcoWeekStartDate;
exports.getEcoPointsLedgerId = getEcoPointsLedgerId;
exports.getEcoMissionClaimId = getEcoMissionClaimId;
exports.getEcoLevel = getEcoLevel;
exports.getMissionProgress = getMissionProgress;
exports.getAchievementProgress = getAchievementProgress;
exports.getCurrentEcoStreak = getCurrentEcoStreak;
exports.ECO_GAMIFICATION_RULES = {
    points: {
        verifiedRecoveryEvidence: 15,
        completedExchangePerParticipant: 50,
    },
    levels: [
        { id: 'seedling', name: 'Seedling', minimumPoints: 0 },
        { id: 'sapling', name: 'Sapling', minimumPoints: 100 },
        { id: 'grove', name: 'Growing Grove', minimumPoints: 300 },
        { id: 'forest-guardian', name: 'Forest Guardian', minimumPoints: 750 },
    ],
    missions: [
        {
            id: 'complete-exchange',
            title: 'Close the Loop',
            description: 'Complete one verified resource exchange this week.',
            activityType: 'handover_completed',
            target: 1,
            rewardPoints: 20,
        },
        {
            id: 'verify-recovery',
            title: 'Review Resources',
            description: 'Complete two accepted AI-assisted resource reviews this week.',
            activityType: 'recovery_evidence_accepted',
            target: 2,
            rewardPoints: 15,
        },
        {
            id: 'active-days',
            title: 'Three Green Days',
            description: 'Take a verified sustainability action on three days this week.',
            activityType: 'active_days',
            target: 3,
            rewardPoints: 25,
        },
    ],
    badges: [
        { id: 'first-exchange', name: 'First Loop', description: 'Complete your first verified resource exchange.', icon: 'repeat', target: 1, requirement: 'handover_count' },
        { id: 'first-recovery', name: 'Resource Reviewer', description: 'Complete your first accepted AI-assisted resource review.', icon: 'clipboard-check', target: 1, requirement: 'evidence_count' },
        { id: 'three-day-streak', name: 'Three-Day Sprout', description: 'Build a three-day verified activity streak.', icon: 'sprout', target: 3, requirement: 'longest_streak' },
        { id: 'seven-day-streak', name: 'Eco Warrior', description: 'Build a seven-day verified activity streak.', icon: 'leaf', target: 7, requirement: 'longest_streak' },
        { id: 'monthly-champion', name: 'Monthly Champion', description: 'Reach 15 verified active days in one calendar month.', icon: 'award', target: 15, requirement: 'monthly_active_days' },
    ],
};
function getEcoWeekStartDate(dateKey) {
    const date = new Date(`${dateKey}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateKey) {
        throw new Error('A valid calendar date is required to calculate the mission week.');
    }
    const daysSinceMonday = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - daysSinceMonday);
    return date.toISOString().slice(0, 10);
}
function getEcoPointsLedgerId(eventId, userId) {
    return `${encodeURIComponent(eventId)}__${userId}`;
}
function getEcoMissionClaimId(weekId, missionId, userId) {
    return `${weekId}__${missionId}__${userId}`;
}
function getEcoLevel(points) {
    const safePoints = Number.isFinite(points) ? Math.max(0, points) : 0;
    let index = 0;
    for (let i = 1; i < exports.ECO_GAMIFICATION_RULES.levels.length; i += 1) {
        if (safePoints >= exports.ECO_GAMIFICATION_RULES.levels[i].minimumPoints)
            index = i;
    }
    const current = exports.ECO_GAMIFICATION_RULES.levels[index];
    const next = exports.ECO_GAMIFICATION_RULES.levels[index + 1] ?? null;
    const progress = next
        ? Math.round(((safePoints - current.minimumPoints) / (next.minimumPoints - current.minimumPoints)) * 100)
        : 100;
    return { current, next, progress };
}
function getMissionProgress(missionId, activities) {
    if (missionId === 'active-days') {
        return new Set(activities.map((activity) => activity.activityDate)).size;
    }
    const mission = exports.ECO_GAMIFICATION_RULES.missions.find((item) => item.id === missionId);
    if (!mission || mission.activityType === 'active_days')
        return 0;
    return activities.filter((activity) => activity.type === mission.activityType).length;
}
function getLongestStreak(dates) {
    const ordinals = [...new Set(dates)].sort().map((dateKey) => Date.parse(`${dateKey}T00:00:00.000Z`) / 86_400_000);
    let longest = 0;
    let run = 0;
    let previous = -2;
    for (const ordinal of ordinals) {
        run = ordinal === previous + 1 ? run + 1 : 1;
        longest = Math.max(longest, run);
        previous = ordinal;
    }
    return longest;
}
function getAchievementProgress(activities) {
    const handovers = activities
        .filter((activity) => activity.type === 'handover_completed')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const evidence = activities
        .filter((activity) => activity.type === 'recovery_evidence_accepted')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const allDates = activities.map((activity) => activity.activityDate).sort();
    const longestStreak = getLongestStreak(allDates);
    const monthCounts = new Map();
    for (const activity of activities) {
        const month = activity.activityDate.slice(0, 7);
        const dates = monthCounts.get(month) ?? new Set();
        dates.add(activity.activityDate);
        monthCounts.set(month, dates);
    }
    const championMonth = [...monthCounts.entries()]
        .filter(([, dates]) => dates.size >= 15)
        .map(([month]) => month)
        .sort()[0];
    const monthChampionDate = championMonth
        ? [...(monthCounts.get(championMonth) ?? [])].sort()[14]
        : undefined;
    return exports.ECO_GAMIFICATION_RULES.badges.map((badge) => {
        let progress = 0;
        let unlockedAt = null;
        if (badge.requirement === 'handover_count') {
            progress = Math.min(handovers.length, badge.target);
            unlockedAt = handovers[0]?.activityDate ?? null;
        }
        else if (badge.requirement === 'evidence_count') {
            progress = Math.min(evidence.length, badge.target);
            unlockedAt = evidence[0]?.activityDate ?? null;
        }
        else if (badge.requirement === 'longest_streak') {
            progress = Math.min(longestStreak, badge.target);
            if (longestStreak >= badge.target) {
                let run = 0;
                let previous = -2;
                for (const dateKey of [...new Set(allDates)]) {
                    const ordinal = Date.parse(`${dateKey}T00:00:00.000Z`) / 86_400_000;
                    run = ordinal === previous + 1 ? run + 1 : 1;
                    if (run >= badge.target) {
                        unlockedAt = dateKey;
                        break;
                    }
                    previous = ordinal;
                }
            }
        }
        else if (badge.requirement === 'monthly_active_days') {
            progress = championMonth ? badge.target : Math.max(0, ...[...monthCounts.values()].map((dates) => dates.size));
            progress = Math.min(progress, badge.target);
            unlockedAt = monthChampionDate ?? null;
        }
        return { ...badge, unlockedAt, progress };
    });
}
function getCurrentEcoStreak(activities, today) {
    const activeDays = new Set(activities.map((activity) => activity.activityDate));
    const cursor = new Date(`${today}T00:00:00.000Z`);
    if (Number.isNaN(cursor.getTime()) || cursor.toISOString().slice(0, 10) !== today) {
        throw new Error('A valid calendar date is required to calculate the Eco streak.');
    }
    if (!activeDays.has(today))
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    let current = 0;
    while (activeDays.has(cursor.toISOString().slice(0, 10))) {
        current += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return current;
}
