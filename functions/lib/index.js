"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseCompletedMatchCapacity = exports.recordAcceptedRecoveryEvidence = exports.recordEcoHandoverCompleted = exports.completeResourceHandover = exports.saveResourceVerification = exports.setEcoLeaderboardPreferences = exports.claimEcoMission = exports.getGamificationDashboard = exports.getPickupTripSummary = exports.updatePickupTripStop = exports.savePickupTrip = exports.getAcceptedPickupResources = exports.submitMatchFeedback = exports.decideExplainableMatch = exports.requestExplainableMatch = exports.getExplainableMatches = exports.saveReceiverMatchingProfile = exports.getReceiverMatchingProfile = exports.activateVITCampusMembership = void 0;
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const auth_1 = require("firebase-admin/auth");
const https_1 = require("firebase-functions/v2/https");
const firestore_2 = require("firebase-functions/v2/firestore");
const params_1 = require("firebase-functions/params");
const routeOptimizer_js_1 = require("./routeOptimizer.js");
const vitCampusRules_js_1 = require("./vitCampusRules.js");
const gamificationRules_js_1 = require("./gamificationRules.js");
(0, app_1.initializeApp)();
const db = (0, firestore_1.getFirestore)();
const REGION = 'us-central1';
const MATCHES = 'matches';
const PRIVATE_LOCATIONS = 'resource_private_locations';
const RECEIVER_PREFS = 'receiver_matching_profiles';
const MATCH_LOCKS = 'resource_match_locks';
const MAX_RECEIVERS = 100;
const PICKUP_TRIPS = 'pickup_trips';
const ROUTING_API_KEY = (0, params_1.defineSecret)('OPENROUTESERVICE_API_KEY');
const ROUTING_BASE_URL = 'https://api.openrouteservice.org';
const MAX_TRIP_STOPS = 20;
const CAPACITY_UNITS = ['kg', 'grams', 'litres', 'pieces', 'units'];
const ECO_ACTIVITIES = 'eco_activities';
const ECO_POINTS_LEDGER = 'eco_points_ledger';
const ECO_LEADERBOARDS = 'eco_leaderboards';
const ECO_MISSION_CLAIMS = 'eco_mission_claims';
const VIT_CAMPUS_MEMBERS = 'vit_campus_members';
const weights = {
    materialCompatibility: 30,
    quantityCapacity: 20,
    geographicProximity: 20,
    availabilityCompatibility: 15,
    receiverReliability: 10,
    recoverySuitability: 5,
};
if (Object.values(weights).some((weight) => !Number.isFinite(weight) || weight < 0) ||
    Object.values(weights).reduce((sum, weight) => sum + weight, 0) !== 100) {
    throw new Error('Explainable matching weights must be non-negative and sum to 100.');
}
function fail(code, message) {
    throw new https_1.HttpsError(code, message);
}
function requireAuth(request) {
    if (!request.auth)
        fail('unauthenticated', 'Sign in to use Smart Matches.');
    if (request.auth.token.email_verified !== true) {
        fail('permission-denied', 'Verify your email before using Smart Matches.');
    }
    return request.auth;
}
exports.activateVITCampusMembership = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = request.auth;
    if (!auth)
        fail('unauthenticated', 'Sign in with your VIT student account.');
    const firebaseClaims = auth.token.firebase;
    if (firebaseClaims?.sign_in_provider !== 'google.com') {
        fail('permission-denied', 'Use Continue with Google to enter the VIT campus.');
    }
    const email = auth.token.email;
    if (!(0, vitCampusRules_js_1.isVITStudentEmail)(email)) {
        fail('permission-denied', 'Only @vitstudent.ac.in accounts can access the VIT Vellore campus.');
    }
    const profileRef = db.collection('profiles').doc(auth.uid);
    const memberRef = db.collection(VIT_CAMPUS_MEMBERS).doc(auth.uid);
    await db.runTransaction(async (transaction) => {
        const [profile, membership] = await Promise.all([
            transaction.get(profileRef),
            transaction.get(memberRef),
        ]);
        if (!profile.exists || profile.data()?.status !== 'active') {
            fail('failed-precondition', 'Create an active EcoLoop profile before joining the campus.');
        }
        if (profile.data()?.role === 'admin') {
            fail('permission-denied', 'Administrator accounts use the admin dashboard, not student campus membership.');
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (membership.exists && membership.data()?.email !== normalizedEmail) {
            fail('permission-denied', 'This account is already linked to a different campus email.');
        }
        if (!membership.exists) {
            transaction.create(memberRef, {
                userId: auth.uid,
                email: normalizedEmail,
                campus: 'VIT Vellore',
                eligible: true,
                verifiedAt: firestore_1.FieldValue.serverTimestamp(),
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
        }
    });
    return { eligible: true, campus: 'VIT Vellore' };
});
function profileHasRole(profile, role) {
    return !!profile && profile.role !== 'admin' && (profile.role === role ||
        (Array.isArray(profile.roles) && profile.roles.includes(role)));
}
function isVerificationDecision(value) {
    return value === 'CONFIRMED' || value === 'CORRECTED' || value === 'REJECTED';
}
function finiteCoordinate(latitude, longitude) {
    return (typeof latitude === 'number' &&
        Number.isFinite(latitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        typeof longitude === 'number' &&
        Number.isFinite(longitude) &&
        longitude >= -180 &&
        longitude <= 180);
}
function stringArray(value, field, allowed) {
    if (!Array.isArray(value) ||
        value.length === 0 ||
        value.length > 30 ||
        value.some((item) => typeof item !== 'string' || item.trim().length === 0 || item.length > 80)) {
        fail('invalid-argument', `${field} must contain 1–30 valid choices.`);
    }
    const result = [...new Set(value.map((item) => item.trim()))];
    if (allowed && result.some((item) => !allowed.includes(item))) {
        fail('invalid-argument', `${field} contains an unsupported choice.`);
    }
    return result;
}
function validWindow(from, until) {
    if (typeof from !== 'string' || typeof until !== 'string')
        return null;
    const start = Date.parse(from);
    const end = Date.parse(until);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end)
        return null;
    return [new Date(start).toISOString(), new Date(end).toISOString()];
}
function requireResource(snapshot, providerId, privateLocation) {
    if (!snapshot.exists)
        fail('not-found', 'Resource not found.');
    const data = snapshot.data() ?? {};
    if (data.provider_id !== providerId)
        fail('permission-denied', 'You can only match your own resources.');
    if (data.status !== 'AVAILABLE')
        fail('failed-precondition', 'This resource is not available for matching.');
    if (data.verification?.status !== 'VERIFIED' || !data.verification?.verifiedBy) {
        fail('failed-precondition', 'Only explicitly verified resources can be matched.');
    }
    if (data.location_confirmed !== true ||
        privateLocation?.confirmed !== true ||
        !finiteCoordinate(privateLocation?.latitude, privateLocation?.longitude)) {
        fail('failed-precondition', 'Save and confirm a valid private pickup location before matching.');
    }
    const quantity = data.quantity;
    const unit = data.unit;
    const window = validWindow(data.available_from?.toDate?.()?.toISOString?.() ?? data.available_from, data.available_until?.toDate?.()?.toISOString?.() ?? data.available_until);
    const recoveryAction = data.verification?.correction?.recommendedAction ??
        data.ai_analysis?.recommendedAction;
    if (!Number.isFinite(quantity) || quantity <= 0)
        fail('failed-precondition', 'Resource quantity is missing or invalid.');
    if (!['kg', 'grams', 'litres', 'pieces', 'units'].includes(unit)) {
        fail('failed-precondition', 'Resource quantity unit is missing or unsupported.');
    }
    if (!window)
        fail('failed-precondition', 'Resource availability is missing or invalid.');
    if (typeof recoveryAction !== 'string' || !recoveryAction.trim()) {
        fail('failed-precondition', 'The verified recovery method is missing.');
    }
    if (typeof data.category !== 'string' ||
        typeof data.condition !== 'string' ||
        typeof data.verification?.correction?.material !== 'undefined' &&
            typeof data.verification.correction.material !== 'string') {
        fail('failed-precondition', 'Verified material or condition is invalid.');
    }
    return {
        id: snapshot.id,
        providerId,
        title: typeof data.title === 'string' ? data.title : 'Resource',
        category: data.category,
        verifiedMaterial: data.verification?.correction?.material ??
            data.verification?.correction?.category ??
            data.category,
        condition: data.condition,
        quantity,
        unit,
        recoveryAction,
        status: data.status,
        availableFrom: window[0],
        availableUntil: window[1],
        locationConfirmed: true,
        latitude: privateLocation.latitude,
        longitude: privateLocation.longitude,
    };
}
function requireReceiver(id, profile, preferences) {
    if (!profile || !preferences)
        fail('failed-precondition', 'Receiver matching preferences are incomplete.');
    const availability = validWindow(preferences.availabilityFrom, preferences.availabilityUntil);
    if (!availability)
        fail('failed-precondition', 'Receiver availability is missing or invalid.');
    if (!finiteCoordinate(preferences.latitude, preferences.longitude)) {
        fail('failed-precondition', 'Receiver location is missing or invalid.');
    }
    return {
        id,
        displayName: typeof profile.full_name === 'string' && profile.full_name.trim()
            ? profile.full_name.trim()
            : 'Verified receiver',
        city: typeof profile.city === 'string' ? profile.city : '',
        role: profileHasRole(profile, 'receiver') ? 'receiver' : profile.role,
        status: profile.status,
        verificationStatus: preferences.verificationStatus,
        acceptsMaterials: Array.isArray(preferences.acceptsMaterials) ? preferences.acceptsMaterials : [],
        acceptsConditions: Array.isArray(preferences.acceptsConditions) ? preferences.acceptsConditions : [],
        recoveryMethods: Array.isArray(preferences.recoveryMethods) ? preferences.recoveryMethods : [],
        safetyApprovedMaterials: Array.isArray(preferences.safetyApprovedMaterials)
            ? preferences.safetyApprovedMaterials
            : [],
        maxCapacity: preferences.maxCapacity,
        reservedCapacity: preferences.reservedCapacity ?? 0,
        capacityUnit: preferences.capacityUnit,
        maxDistanceKm: preferences.maxDistanceKm,
        availabilityFrom: availability[0],
        availabilityUntil: availability[1],
        latitude: preferences.latitude,
        longitude: preferences.longitude,
        completedHandovers: preferences.completedHandovers,
        successfulHandovers: preferences.successfulHandovers,
    };
}
function normalizeQuantity(quantity, from, to) {
    const dimensions = {
        grams: 'mass',
        kg: 'mass',
        litres: 'volume',
        pieces: 'count',
        units: 'count',
    };
    const factors = {
        grams: 0.001,
        kg: 1,
        litres: 1,
        pieces: 1,
        units: 1,
    };
    if (dimensions[from] !== dimensions[to])
        return null;
    return (quantity * factors[from]) / factors[to];
}
function distanceKm(first, second) {
    const radians = (value) => value * Math.PI / 180;
    const latDelta = radians(second.latitude - first.latitude);
    const lonDelta = radians(second.longitude - first.longitude);
    const a = Math.sin(latDelta / 2) ** 2 +
        Math.cos(radians(first.latitude)) *
            Math.cos(radians(second.latitude)) *
            Math.sin(lonDelta / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function scoreMatch(resource, receiver, now) {
    const exclusions = [];
    const missing = [];
    const material = resource.verifiedMaterial.trim().toLowerCase();
    if (resource.providerId === receiver.id) {
        exclusions.push('A provider cannot receive their own resource.');
    }
    if (receiver.role !== 'receiver' || receiver.status !== 'active')
        exclusions.push('Receiver account is not active.');
    if (receiver.verificationStatus !== 'VERIFIED')
        exclusions.push('Receiver email verification is incomplete.');
    if (!material || !receiver.acceptsMaterials.some((value) => value.trim().toLowerCase() === material)) {
        exclusions.push('Receiver has not accepted this verified material.');
    }
    if (!receiver.acceptsConditions.some((value) => value.trim().toLowerCase() === resource.condition.toLowerCase())) {
        exclusions.push('Receiver does not accept this condition.');
    }
    if (!receiver.recoveryMethods.some((value) => value.trim().toLowerCase() === resource.recoveryAction.trim().toLowerCase())) {
        exclusions.push('Receiver has not declared a compatible recovery method.');
    }
    if (['Batteries', 'E-Waste'].includes(resource.category) &&
        !receiver.safetyApprovedMaterials.includes(resource.category)) {
        exclusions.push(`Receiver has not declared safety approval for ${resource.category}.`);
    }
    const requested = normalizeQuantity(resource.quantity, resource.unit, receiver.capacityUnit);
    const capacityRemaining = receiver.maxCapacity - receiver.reservedCapacity;
    if (requested === null)
        exclusions.push('Resource and receiver capacity units are incompatible.');
    else if (!Number.isFinite(capacityRemaining) || capacityRemaining < requested) {
        exclusions.push('Receiver has insufficient declared unreserved capacity.');
    }
    const distance = distanceKm(resource, receiver);
    if (!Number.isFinite(receiver.maxDistanceKm) || receiver.maxDistanceKm <= 0 || distance > receiver.maxDistanceKm) {
        exclusions.push('The resource is outside the receiver’s declared collection distance.');
    }
    const resourceStart = Date.parse(resource.availableFrom);
    const resourceEnd = Date.parse(resource.availableUntil);
    const receiverStart = Date.parse(receiver.availabilityFrom);
    const receiverEnd = Date.parse(receiver.availabilityUntil);
    const overlaps = Math.max(resourceStart, receiverStart) < Math.min(resourceEnd, receiverEnd);
    if (!overlaps)
        exclusions.push('Receiver availability does not overlap the resource window.');
    if (Date.parse(now) >= resourceEnd)
        exclusions.push('The resource availability window has ended.');
    if ((receiver.completedHandovers ?? 0) < 1 || !Number.isFinite(receiver.successfulHandovers)) {
        missing.push('Reliability history is unavailable; score is provisional.');
    }
    if (exclusions.length > 0)
        return { eligible: false, exclusions, missing };
    if (requested === null)
        fail('internal', 'A compatible capacity could not be calculated.');
    const factors = {
        materialCompatibility: 100,
        quantityCapacity: Math.min(100, (requested / capacityRemaining) * 100),
        geographicProximity: Math.max(0, (1 - distance / receiver.maxDistanceKm) * 100),
        availabilityCompatibility: 100,
        receiverReliability: (receiver.completedHandovers ?? 0) > 0 && Number.isFinite(receiver.successfulHandovers)
            ? Math.max(0, Math.min(100, (receiver.successfulHandovers / receiver.completedHandovers) * 100))
            : null,
        recoverySuitability: 100,
    };
    const factorNames = Object.keys(weights);
    const factorContributions = {
        materialCompatibility: factors.materialCompatibility === null ? null : weights.materialCompatibility * factors.materialCompatibility / 100,
        quantityCapacity: factors.quantityCapacity === null ? null : weights.quantityCapacity * factors.quantityCapacity / 100,
        geographicProximity: factors.geographicProximity === null ? null : weights.geographicProximity * factors.geographicProximity / 100,
        availabilityCompatibility: factors.availabilityCompatibility === null ? null : weights.availabilityCompatibility * factors.availabilityCompatibility / 100,
        receiverReliability: factors.receiverReliability === null ? null : weights.receiverReliability * factors.receiverReliability / 100,
        recoverySuitability: factors.recoverySuitability === null ? null : weights.recoverySuitability * factors.recoverySuitability / 100,
    };
    const scoredWeight = factorNames.reduce((sum, name) => sum + (factors[name] === null ? 0 : weights[name]), 0);
    const weightedScore = factorNames.reduce((sum, name) => sum + (factorContributions[name] ?? 0), 0);
    const provisional = scoredWeight !== 100;
    const compatibilityScore = Number((provisional && scoredWeight > 0 ? weightedScore / scoredWeight * 100 : weightedScore).toFixed(1));
    const factorExplanations = {
        materialCompatibility: `Receiver accepts verified material ${resource.verifiedMaterial}.`,
        quantityCapacity: `Receiver has ${capacityRemaining} ${receiver.capacityUnit} unreserved; ${requested} ${receiver.capacityUnit} is required.`,
        geographicProximity: `${distance.toFixed(1)} km straight-line distance (Haversine); receiver limit ${receiver.maxDistanceKm} km.`,
        availabilityCompatibility: 'Declared collection and resource windows overlap.',
        receiverReliability: factors.receiverReliability === null
            ? 'Reliability unavailable: there is no trustworthy completed-handover denominator.'
            : `${receiver.successfulHandovers} successful handovers out of ${receiver.completedHandovers}.`,
        recoverySuitability: `Receiver declares the verified recovery method ${resource.recoveryAction}.`,
    };
    return {
        eligible: true,
        match: {
            receiverId: receiver.id,
            receiverName: receiver.displayName,
            receiverCity: receiver.city,
            receiverLocation: {
                latitude: Number(receiver.latitude.toFixed(1)),
                longitude: Number(receiver.longitude.toFixed(1)),
            },
            compatibilityScore,
            provisional,
            eligibilityStatus: 'ELIGIBLE',
            factorScores: factors,
            factorWeights: weights,
            factorContributions,
            factorExplanations,
            positiveReasons: Object.values(factorExplanations).filter((value) => !value.startsWith('Reliability unavailable')),
            limitations: missing,
            distanceKm: Number(distance.toFixed(1)),
            distanceMethod: 'haversine_straight_line',
            capacityRemaining,
            capacityUnit: receiver.capacityUnit,
            availabilityOverlaps: overlaps,
            receiverVerificationStatus: receiver.verificationStatus,
            algorithmVersion: 'eam-v1',
            scoringConfigVersion: 'eam-default-v1',
            evaluatedAt: now,
        },
    };
}
async function requireActiveProvider(uid) {
    const profile = await db.collection('profiles').doc(uid).get();
    if (!profile.exists || !profileHasRole(profile.data(), 'provider') || profile.data()?.status !== 'active') {
        fail('permission-denied', 'An active provider account is required.');
    }
    return profile.data();
}
async function resourceForMatching(resourceId, providerId) {
    if (typeof resourceId !== 'string' || resourceId.length < 1 || resourceId.length > 150) {
        fail('invalid-argument', 'A valid resource ID is required.');
    }
    const [resourceSnapshot, locationSnapshot] = await Promise.all([
        db.collection('resources').doc(resourceId).get(),
        db.collection(PRIVATE_LOCATIONS).doc(resourceId).get(),
    ]);
    if (!resourceSnapshot.exists)
        fail('not-found', 'Resource not found.');
    const providerProfile = await db.collection('profiles').doc(providerId).get();
    if (!providerProfile.exists || providerProfile.data()?.status !== 'active') {
        fail('permission-denied', 'An active provider account is required.');
    }
    return requireResource(resourceSnapshot, providerId, locationSnapshot.exists ? locationSnapshot.data() : undefined);
}
exports.getReceiverMatchingProfile = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const profile = await db.collection('profiles').doc(auth.uid).get();
    if (!profile.exists || !profileHasRole(profile.data(), 'receiver')) {
        fail('permission-denied', 'A receiver account is required.');
    }
    const preferences = await db.collection(RECEIVER_PREFS).doc(auth.uid).get();
    return preferences.exists ? preferences.data() : null;
});
exports.saveReceiverMatchingProfile = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const profileSnapshot = await db.collection('profiles').doc(auth.uid).get();
    const profile = profileSnapshot.data();
    if (!profileSnapshot.exists || !profileHasRole(profile, 'receiver') || profile?.status !== 'active') {
        fail('permission-denied', 'An active receiver account is required.');
    }
    const data = request.data;
    const capacityUnit = data.capacityUnit;
    if (!['kg', 'grams', 'litres', 'pieces', 'units'].includes(String(capacityUnit))) {
        fail('invalid-argument', 'Choose a supported capacity unit.');
    }
    if (typeof data.maxCapacity !== 'number' || !Number.isFinite(data.maxCapacity) || data.maxCapacity <= 0 || data.maxCapacity > 1_000_000_000) {
        fail('invalid-argument', 'Capacity must be a positive, finite value.');
    }
    if (typeof data.maxDistanceKm !== 'number' || !Number.isFinite(data.maxDistanceKm) || data.maxDistanceKm <= 0 || data.maxDistanceKm > 1000) {
        fail('invalid-argument', 'Maximum collection distance must be between 0 and 1,000 km.');
    }
    if (!finiteCoordinate(data.latitude, data.longitude))
        fail('invalid-argument', 'Select a valid receiver map location.');
    const address = data.address;
    if (typeof address !== 'string' || !address.trim() || address.trim().length > 500) {
        fail('invalid-argument', 'Enter or select a valid receiver location address.');
    }
    const availability = validWindow(data.availabilityFrom, data.availabilityUntil);
    if (!availability)
        fail('invalid-argument', 'Enter a valid receiver availability window.');
    const materials = stringArray(data.acceptsMaterials, 'Accepted materials');
    const conditions = stringArray(data.acceptsConditions, 'Accepted conditions');
    const methods = stringArray(data.recoveryMethods, 'Recovery methods', [
        'Reuse', 'Recycle', 'Upcycle', 'Compost', 'Repair', 'Donate', 'Dispose safely',
    ]);
    const safetyApprovals = Array.isArray(data.safetyApprovedMaterials)
        ? [...new Set(data.safetyApprovedMaterials)]
        : [];
    if (safetyApprovals.some((item) => !['Batteries', 'E-Waste'].includes(String(item)))) {
        fail('invalid-argument', 'Unsupported safety approval.');
    }
    const maxCapacity = data.maxCapacity;
    const ref = db.collection(RECEIVER_PREFS).doc(auth.uid);
    await db.runTransaction(async (transaction) => {
        const current = await transaction.get(ref);
        const reserved = current.data()?.reservedCapacity ?? 0;
        if (typeof reserved !== 'number' || reserved > maxCapacity) {
            fail('failed-precondition', 'The new capacity cannot be lower than already reserved capacity.');
        }
        if (reserved > 0 &&
            current.data()?.capacityUnit !== undefined &&
            current.data()?.capacityUnit !== capacityUnit) {
            fail('failed-precondition', 'Capacity units cannot change while a match reservation is active.');
        }
        transaction.set(ref, {
            acceptsMaterials: materials,
            acceptsConditions: conditions,
            recoveryMethods: methods,
            safetyApprovedMaterials: safetyApprovals,
            maxCapacity,
            reservedCapacity: reserved,
            capacityUnit,
            maxDistanceKm: data.maxDistanceKm,
            availabilityFrom: availability[0],
            availabilityUntil: availability[1],
            latitude: data.latitude,
            longitude: data.longitude,
            address: address.trim(),
            verificationStatus: auth.token.email_verified === true ? 'VERIFIED' : 'UNVERIFIED',
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
            createdAt: current.data()?.createdAt ?? firestore_1.FieldValue.serverTimestamp(),
        }, { merge: true });
    });
    return { saved: true };
});
exports.getExplainableMatches = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    await requireActiveProvider(auth.uid);
    const resource = await resourceForMatching(request.data?.resourceId, auth.uid);
    const candidates = await db.collection(RECEIVER_PREFS)
        .where('verificationStatus', '==', 'VERIFIED')
        .limit(MAX_RECEIVERS)
        .get();
    const profileRefs = candidates.docs.map((candidate) => db.collection('profiles').doc(candidate.id));
    const profiles = profileRefs.length > 0 ? await db.getAll(...profileRefs) : [];
    const profileById = new Map(profiles.map((profile) => [profile.id, profile.data()]));
    const now = new Date().toISOString();
    const recommendations = [];
    const excludedCounts = new Map();
    const resourceCoordinates = {
        id: resource.id,
        title: resource.title,
        category: resource.category,
        city: '',
        latitude: Number(resource.latitude.toFixed(2)),
        longitude: Number(resource.longitude.toFixed(2)),
    };
    for (const candidateDoc of candidates.docs) {
        if (candidateDoc.id === auth.uid)
            continue;
        const profile = profileById.get(candidateDoc.id);
        if (!profile || !profileHasRole(profile, 'receiver') || profile.status !== 'active')
            continue;
        const candidateData = candidateDoc.data();
        try {
            const receiver = requireReceiver(candidateDoc.id, profile, candidateData);
            const result = scoreMatch(resource, receiver, now);
            if (!result.eligible) {
                for (const reason of result.exclusions) {
                    excludedCounts.set(reason, (excludedCounts.get(reason) ?? 0) + 1);
                }
            }
            else {
                recommendations.push({
                    ...result.match,
                    resource: resourceCoordinates,
                });
            }
        }
        catch (error) {
            if (error instanceof https_1.HttpsError) {
                const reason = error.message;
                excludedCounts.set(reason, (excludedCounts.get(reason) ?? 0) + 1);
            }
            else {
                throw error;
            }
        }
    }
    recommendations.sort((first, second) => Number(second.compatibilityScore) - Number(first.compatibilityScore) ||
        Number(first.distanceKm) - Number(second.distanceKm) ||
        String(first.receiverId).localeCompare(String(second.receiverId)));
    return {
        resourceId: resource.id,
        recommendations: recommendations.slice(0, 50),
        excludedSummary: [...excludedCounts.entries()]
            .map(([reason, count]) => ({ reason, count }))
            .sort((first, second) => second.count - first.count),
        truncated: candidates.size === MAX_RECEIVERS,
        evaluatedAt: now,
        algorithmVersion: 'eam-v1',
        scoringConfigVersion: 'eam-default-v1',
    };
});
exports.requestExplainableMatch = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    await requireActiveProvider(auth.uid);
    const { resourceId, receiverId, message } = request.data;
    if (typeof resourceId !== 'string' ||
        typeof receiverId !== 'string' ||
        receiverId === auth.uid ||
        receiverId.length < 1 ||
        receiverId.length > 150 ||
        (message !== undefined && (typeof message !== 'string' || message.length > 2000)))
        fail('invalid-argument', 'A valid resource, receiver, and optional short message are required.');
    const targetUser = await (0, auth_1.getAuth)().getUser(receiverId);
    if (!targetUser.emailVerified)
        fail('failed-precondition', 'The receiver is no longer email verified.');
    const resourceRef = db.collection('resources').doc(resourceId);
    const locationRef = db.collection(PRIVATE_LOCATIONS).doc(resourceId);
    const receiverProfileRef = db.collection('profiles').doc(receiverId);
    const receiverPrefsRef = db.collection(RECEIVER_PREFS).doc(receiverId);
    const matchRef = db.collection(MATCHES).doc(`${resourceId}__${receiverId}`);
    const lockRef = db.collection(MATCH_LOCKS).doc(resourceId);
    const interestQuery = db.collection('resource_requests')
        .where('resourceId', '==', resourceId)
        .where('status', 'in', ['PENDING', 'ACCEPTED']);
    await db.runTransaction(async (transaction) => {
        const [resourceSnapshot, locationSnapshot, profileSnapshot, prefsSnapshot, matchSnapshot, lockSnapshot, interestSnapshot] = await Promise.all([
            transaction.get(resourceRef),
            transaction.get(locationRef),
            transaction.get(receiverProfileRef),
            transaction.get(receiverPrefsRef),
            transaction.get(matchRef),
            transaction.get(lockRef),
            transaction.get(interestQuery),
        ]);
        if (matchSnapshot.exists)
            fail('already-exists', 'A match request already exists for this receiver and resource.');
        if (lockSnapshot.exists)
            fail('failed-precondition', 'This resource already has an active match request.');
        if (!interestSnapshot.empty)
            fail('failed-precondition', 'This resource already has an active receiver request.');
        const resource = requireResource(resourceSnapshot, auth.uid, locationSnapshot.exists ? locationSnapshot.data() : undefined);
        const profile = profileSnapshot.data();
        const receiverData = prefsSnapshot.data();
        if (!profile || !profileHasRole(profile, 'receiver') || profile.status !== 'active') {
            fail('failed-precondition', 'The selected receiver is no longer active.');
        }
        if (!receiverData || receiverData.verificationStatus !== 'VERIFIED') {
            fail('failed-precondition', 'The selected receiver is no longer verified.');
        }
        const receiver = requireReceiver(receiverId, profile, receiverData);
        const now = new Date().toISOString();
        const result = scoreMatch(resource, receiver, now);
        if (!result.eligible)
            fail('failed-precondition', result.exclusions[0] ?? 'Receiver is no longer eligible.');
        const requestedCapacity = normalizeQuantity(resource.quantity, resource.unit, receiver.capacityUnit);
        if (requestedCapacity === null)
            fail('failed-precondition', 'Receiver capacity units are incompatible.');
        const remaining = receiver.maxCapacity - receiver.reservedCapacity;
        if (remaining < requestedCapacity)
            fail('failed-precondition', 'Receiver no longer has enough capacity.');
        transaction.set(matchRef, {
            resourceId,
            providerId: auth.uid,
            resourceTitle: resource.title,
            resourceCategory: resource.category,
            resourceCondition: resource.condition,
            quantity: resource.quantity,
            unit: resource.unit,
            message: typeof message === 'string' ? message.trim() : '',
            ...result.match,
            status: 'REQUESTED',
            requestHistory: [{ status: 'REQUESTED', actorId: auth.uid, at: firestore_1.Timestamp.now() }],
            createdAt: firestore_1.FieldValue.serverTimestamp(),
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.set(lockRef, {
            matchId: matchRef.id,
            receiverId,
            providerId: auth.uid,
            status: 'REQUESTED',
            createdAt: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.update(receiverPrefsRef, {
            reservedCapacity: receiver.reservedCapacity + requestedCapacity,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
    });
    return { matchId: matchRef.id, status: 'REQUESTED' };
});
exports.decideExplainableMatch = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const { matchId, decision } = request.data;
    if (typeof matchId !== 'string' || !['ACCEPTED', 'REJECTED'].includes(String(decision))) {
        fail('invalid-argument', 'A valid match request and decision are required.');
    }
    const matchRef = db.collection(MATCHES).doc(matchId);
    const user = await (0, auth_1.getAuth)().getUser(auth.uid);
    if (!user.emailVerified)
        fail('permission-denied', 'Verify your email before deciding a match.');
    await db.runTransaction(async (transaction) => {
        const matchSnapshot = await transaction.get(matchRef);
        if (!matchSnapshot.exists)
            fail('not-found', 'Match request not found.');
        const match = matchSnapshot.data();
        if (match.receiverId !== auth.uid)
            fail('permission-denied', 'You can only decide match requests addressed to you.');
        if (match.status !== 'REQUESTED')
            fail('failed-precondition', 'This match request has already been decided.');
        const resourceRef = db.collection('resources').doc(match.resourceId);
        const locationRef = db.collection(PRIVATE_LOCATIONS).doc(match.resourceId);
        const prefsRef = db.collection(RECEIVER_PREFS).doc(auth.uid);
        const receiverProfileRef = db.collection('profiles').doc(auth.uid);
        const providerProfileRef = db.collection('profiles').doc(match.providerId);
        const lockRef = db.collection(MATCH_LOCKS).doc(match.resourceId);
        const [resourceSnapshot, locationSnapshot, prefsSnapshot, receiverProfileSnapshot, providerProfileSnapshot, lockSnapshot] = await Promise.all([
            transaction.get(resourceRef),
            transaction.get(locationRef),
            transaction.get(prefsRef),
            transaction.get(receiverProfileRef),
            transaction.get(providerProfileRef),
            transaction.get(lockRef),
        ]);
        const prefs = prefsSnapshot.data();
        if (!lockSnapshot.exists || lockSnapshot.data()?.matchId !== matchId) {
            fail('failed-precondition', 'The match reservation is no longer active.');
        }
        if (decision === 'ACCEPTED') {
            if (!prefs)
                fail('failed-precondition', 'Receiver capacity reservation is missing.');
            if (prefs.verificationStatus !== 'VERIFIED' ||
                !profileHasRole(receiverProfileSnapshot.data(), 'receiver') ||
                receiverProfileSnapshot.data()?.status !== 'active')
                fail('failed-precondition', 'Receiver eligibility has changed.');
            if (!resourceSnapshot.exists ||
                resourceSnapshot.data()?.status !== 'AVAILABLE' ||
                !profileHasRole(providerProfileSnapshot.data(), 'provider') ||
                providerProfileSnapshot.data()?.status !== 'active') {
                fail('failed-precondition', 'The resource is no longer available from an active provider.');
            }
            const resource = requireResource(resourceSnapshot, match.providerId, locationSnapshot.exists ? locationSnapshot.data() : undefined);
            const reserved = normalizeQuantity(match.quantity, match.unit, prefs.capacityUnit);
            if (reserved === null || (prefs.reservedCapacity ?? 0) < reserved) {
                fail('failed-precondition', 'The reserved receiver capacity is no longer valid.');
            }
            const receiver = requireReceiver(auth.uid, receiverProfileSnapshot.data(), {
                ...prefs,
                reservedCapacity: (prefs.reservedCapacity ?? 0) - reserved,
            });
            const eligibility = scoreMatch(resource, receiver, new Date().toISOString());
            if (!eligibility.eligible) {
                fail('failed-precondition', eligibility.exclusions[0] ?? 'Receiver eligibility has changed.');
            }
            transaction.update(resourceRef, {
                status: 'MATCHED',
                updated_at: firestore_1.FieldValue.serverTimestamp(),
            });
        }
        else {
            if (prefs) {
                const requested = normalizeQuantity(match.quantity, match.unit, prefs.capacityUnit);
                if (requested !== null) {
                    transaction.update(prefsRef, {
                        reservedCapacity: Math.max(0, (prefs.reservedCapacity ?? 0) - requested),
                        updatedAt: firestore_1.FieldValue.serverTimestamp(),
                    });
                }
            }
            transaction.delete(lockRef);
        }
        transaction.update(matchRef, {
            status: decision,
            requestHistory: firestore_1.FieldValue.arrayUnion({
                status: decision,
                actorId: auth.uid,
                at: firestore_1.Timestamp.now(),
            }),
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
    });
    return { matchId, status: decision };
});
exports.submitMatchFeedback = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const { matchId, feedbackType, reason } = request.data;
    const allowedFeedback = [
        'SUITABLE',
        'RECEIVER_UNAVAILABLE',
        'CAPACITY_INACCURATE',
        'MATERIAL_OR_METHOD_INCOMPATIBLE',
        'DISTANCE_IMPRACTICAL',
        'OTHER',
    ];
    if (typeof matchId !== 'string' ||
        !allowedFeedback.includes(String(feedbackType)) ||
        (reason !== undefined && (typeof reason !== 'string' || reason.length > 500)))
        fail('invalid-argument', 'Choose a feedback reason and keep any comment under 500 characters.');
    const match = await db.collection(MATCHES).doc(matchId).get();
    if (!match.exists)
        fail('not-found', 'Match not found.');
    if (![match.data()?.providerId, match.data()?.receiverId].includes(auth.uid)) {
        fail('permission-denied', 'Only participants can leave match feedback.');
    }
    const feedbackRef = db.collection('match_feedback').doc(`${matchId}__${auth.uid}`);
    await db.runTransaction(async (transaction) => {
        const existing = await transaction.get(feedbackRef);
        if (existing.exists)
            fail('already-exists', 'Feedback was already submitted for this match.');
        transaction.create(feedbackRef, {
            matchId,
            userId: auth.uid,
            feedbackType,
            reason: typeof reason === 'string' ? reason.trim() : '',
            createdAt: firestore_1.FieldValue.serverTimestamp(),
        });
    });
    return { saved: true };
});
function dateToIso(value) {
    if (typeof value === 'string') {
        const time = Date.parse(value);
        return Number.isFinite(time) ? new Date(time).toISOString() : null;
    }
    if (value &&
        typeof value === 'object' &&
        'toDate' in value &&
        typeof value.toDate === 'function') {
        const date = value.toDate();
        return date instanceof Date && Number.isFinite(date.getTime()) ? date.toISOString() : null;
    }
    return null;
}
function requirePickupTripCoordinate(latitude, longitude) {
    if (typeof latitude !== 'number' ||
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90 ||
        typeof longitude !== 'number' ||
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180) {
        fail('invalid-argument', 'Pickup trip coordinates must be valid latitude and longitude values.');
    }
    return { latitude, longitude };
}
function isPickupStopStatus(value) {
    return ['PENDING', 'COLLECTED', 'SKIPPED', 'RESCHEDULED'].includes(String(value));
}
async function requireAcceptedPickupStop(receiverId, resourceId) {
    const requestRef = db.collection('resource_requests').doc(`${encodeURIComponent(resourceId)}__${encodeURIComponent(receiverId)}`);
    const matchRef = db.collection(MATCHES).doc(`${resourceId}__${receiverId}`);
    const [requestSnapshot, matchSnapshot] = await Promise.all([
        requestRef.get(),
        matchRef.get(),
    ]);
    const acceptedLegacyRequest = requestSnapshot.exists &&
        requestSnapshot.data()?.receiverId === receiverId &&
        requestSnapshot.data()?.resourceId === resourceId &&
        requestSnapshot.data()?.status === 'ACCEPTED';
    const acceptedSmartMatch = matchSnapshot.exists &&
        matchSnapshot.data()?.receiverId === receiverId &&
        matchSnapshot.data()?.resourceId === resourceId &&
        matchSnapshot.data()?.status === 'ACCEPTED';
    if (!acceptedLegacyRequest && !acceptedSmartMatch) {
        fail('permission-denied', 'Only resources with your accepted request can be added to a pickup trip.');
    }
    const resourceSnapshot = await db.collection('resources').doc(resourceId).get();
    if (!resourceSnapshot.exists)
        fail('not-found', 'An accepted resource could not be found.');
    const resource = resourceSnapshot.data();
    if (resource.status !== 'MATCHED' ||
        resource.verification?.status !== 'VERIFIED' ||
        typeof resource.verification?.verifiedBy !== 'string') {
        fail('failed-precondition', 'Only currently matched, explicitly verified resources can be collected.');
    }
    const locationSnapshot = await db.collection(PRIVATE_LOCATIONS).doc(resourceId).get();
    const location = locationSnapshot.data();
    if (!locationSnapshot.exists ||
        location?.confirmed !== true ||
        !finiteCoordinate(location.latitude, location.longitude) ||
        typeof location.address !== 'string' ||
        !location.address.trim()) {
        fail('failed-precondition', 'This accepted resource has no valid confirmed private pickup location.');
    }
    const availableFrom = dateToIso(resource.available_from);
    const availableUntil = dateToIso(resource.available_until);
    if (availableFrom &&
        availableUntil &&
        Date.parse(availableFrom) >= Date.parse(availableUntil)) {
        fail('failed-precondition', 'This resource has an invalid pickup availability window.');
    }
    if (typeof resource.quantity !== 'number' ||
        !Number.isFinite(resource.quantity) ||
        resource.quantity <= 0 ||
        !CAPACITY_UNITS.includes(resource.unit)) {
        fail('failed-precondition', 'This resource has invalid quantity or capacity units.');
    }
    return {
        resourceId,
        title: typeof resource.title === 'string' ? resource.title : 'Accepted resource',
        address: location.address.trim(),
        category: typeof resource.category === 'string' ? resource.category : 'Other',
        latitude: location.latitude,
        longitude: location.longitude,
        quantity: resource.quantity,
        unit: resource.unit,
        availableFrom,
        availableUntil,
        status: 'PENDING',
    };
}
function requireReceiverProfile(profile) {
    if (!profile || !profileHasRole(profile, 'receiver') || profile.status !== 'active') {
        fail('permission-denied', 'An active receiver account is required to manage pickup trips.');
    }
}
async function requestOpenRouteService(path, body) {
    const apiKey = ROUTING_API_KEY.value();
    if (!apiKey) {
        fail('failed-precondition', 'Road routing is not configured. Set the OPENROUTESERVICE_API_KEY Firebase secret.');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
        const response = await fetch(`${ROUTING_BASE_URL}${path}`, {
            method: 'POST',
            headers: {
                Authorization: apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json, application/geo+json',
            },
            body: JSON.stringify(body),
            signal: controller.signal,
        });
        if (!response.ok) {
            fail('unavailable', (0, routeOptimizer_js_1.routingFailureMessage)(response.status));
        }
        return await response.json();
    }
    catch (error) {
        if (error instanceof https_1.HttpsError)
            throw error;
        const failure = (0, routeOptimizer_js_1.routingNetworkFailure)(error);
        fail(failure.code, failure.message);
    }
    finally {
        clearTimeout(timeout);
    }
}
async function calculateRoadRoute(stops, startingLocation, returnToStart, departureTime, vehicleCapacity, vehicleCapacityUnit, stopServiceMinutes) {
    if (stops.length === 0) {
        return {
            stops: [],
            routeGeometry: {
                type: 'LineString',
                coordinates: [[startingLocation.longitude, startingLocation.latitude]],
            },
            totalDistanceMeters: 0,
            plannedDistanceMeters: 0,
            totalDurationSeconds: 0,
            constraintIssues: [],
        };
    }
    const locations = [
        [startingLocation.longitude, startingLocation.latitude],
        ...stops.map((stop) => [stop.longitude, stop.latitude]),
    ];
    const matrix = await requestOpenRouteService('/v2/matrix/driving-car', {
        locations,
        metrics: ['distance', 'duration'],
        units: 'm',
    });
    if (!Array.isArray(matrix.distances) || !Array.isArray(matrix.durations)) {
        fail('unavailable', 'Road routing returned no usable distance and travel-time matrix.');
    }
    const plan = (0, routeOptimizer_js_1.optimizePickupRoute)(stops, {
        distanceMatrix: matrix.distances,
        durationMatrix: matrix.durations,
        startingLocation,
        returnToStart,
        departureTime,
        vehicleCapacity,
        vehicleCapacityUnit,
        serviceDurationSeconds: stopServiceMinutes * 60,
    });
    const orderedLocations = [
        [startingLocation.longitude, startingLocation.latitude],
        ...plan.orderedStops.map((stop) => [stop.longitude, stop.latitude]),
        ...(returnToStart
            ? [[startingLocation.longitude, startingLocation.latitude]]
            : []),
    ];
    const directions = await requestOpenRouteService('/v2/directions/driving-car/geojson', {
        coordinates: orderedLocations,
        instructions: false,
    });
    const feature = directions.features?.[0];
    const coordinates = feature?.geometry?.coordinates;
    if (feature?.geometry?.type !== 'LineString' ||
        !Array.isArray(coordinates) ||
        coordinates.length < 2 ||
        coordinates.length > 10_000 ||
        coordinates.some((point) => !Array.isArray(point) ||
            point.length !== 2 ||
            !Number.isFinite(point[0]) ||
            !Number.isFinite(point[1]) ||
            point[0] < -180 || point[0] > 180 ||
            point[1] < -90 || point[1] > 90)) {
        fail('unavailable', 'Road routing returned invalid route geometry.');
    }
    const drivingDistance = feature.properties?.summary?.distance;
    const drivingDuration = feature.properties?.summary?.duration;
    if (typeof drivingDistance !== 'number' ||
        !Number.isFinite(drivingDistance) ||
        drivingDistance < 0 ||
        typeof drivingDuration !== 'number' ||
        !Number.isFinite(drivingDuration) ||
        drivingDuration < 0) {
        fail('unavailable', 'Road routing returned invalid distance or travel-time estimates.');
    }
    let currentTime = Date.parse(departureTime);
    let previousIndex = 0;
    let waitingSeconds = 0;
    plan.orderedStops.forEach((stop, index) => {
        const matrixIndex = plan.routeIndices[index];
        const roadArrival = currentTime + matrix.durations[previousIndex][matrixIndex] * 1000;
        const scheduledArrival = Date.parse(stop.estimatedArrival);
        waitingSeconds += Math.max(0, (scheduledArrival - roadArrival) / 1000);
        currentTime = scheduledArrival + stopServiceMinutes * 60_000;
        previousIndex = matrixIndex;
    });
    return {
        stops: plan.orderedStops,
        routeGeometry: { type: 'LineString', coordinates },
        totalDistanceMeters: drivingDistance,
        totalDurationSeconds: drivingDuration +
            stopServiceMinutes * 60 * plan.orderedStops.length +
            waitingSeconds,
        constraintIssues: plan.constraintIssues,
    };
}
function pickupTripFromSnapshot(tripId, data) {
    if (typeof data.receiverId !== 'string' ||
        !['ACTIVE', 'COMPLETED', 'CANCELLED'].includes(data.status) ||
        !data.startingLocation ||
        typeof data.startingLocation !== 'object' ||
        typeof data.returnToStart !== 'boolean' ||
        typeof data.departureTime !== 'string' ||
        !Array.isArray(data.stops) ||
        !Array.isArray(data.resourceIds) ||
        !data.routeGeometry ||
        data.routeGeometry.type !== 'LineString' ||
        !Array.isArray(data.routeGeometry.coordinates) ||
        !Number.isFinite(data.totalDistanceMeters) ||
        !Number.isFinite(data.plannedDistanceMeters) ||
        !Number.isFinite(data.totalDurationSeconds) ||
        !Array.isArray(data.constraintIssues) ||
        typeof data.revision !== 'number') {
        fail('internal', 'Stored pickup trip data is invalid.');
    }
    return {
        id: tripId,
        receiverId: data.receiverId,
        status: data.status,
        startingLocation: data.startingLocation,
        returnToStart: data.returnToStart,
        departureTime: data.departureTime,
        vehicleCapacity: data.vehicleCapacity,
        vehicleCapacityUnit: data.vehicleCapacityUnit,
        stopServiceMinutes: data.stopServiceMinutes,
        stops: data.stops,
        resourceIds: data.resourceIds,
        routeGeometry: data.routeGeometry,
        totalDistanceMeters: data.totalDistanceMeters,
        plannedDistanceMeters: data.plannedDistanceMeters,
        totalDurationSeconds: data.totalDurationSeconds,
        constraintIssues: data.constraintIssues,
        routingProvider: data.routingProvider,
        routingProfile: data.routingProfile,
        revision: data.revision,
        createdAt: dateToIso(data.createdAt),
        updatedAt: dateToIso(data.updatedAt),
        completedAt: dateToIso(data.completedAt),
    };
}
exports.getAcceptedPickupResources = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const profileRef = db.collection('profiles').doc(auth.uid);
    const profile = (await profileRef.get()).data();
    requireReceiverProfile(profile);
    const [legacyRequests, smartMatches] = await Promise.all([
        db.collection('resource_requests').where('receiverId', '==', auth.uid).get(),
        db.collection(MATCHES).where('receiverId', '==', auth.uid).get(),
    ]);
    const acceptedIds = new Set();
    for (const document of legacyRequests.docs) {
        const data = document.data();
        if (data.status === 'ACCEPTED' && typeof data.resourceId === 'string')
            acceptedIds.add(data.resourceId);
    }
    for (const document of smartMatches.docs) {
        const data = document.data();
        if (data.status === 'ACCEPTED' && typeof data.resourceId === 'string')
            acceptedIds.add(data.resourceId);
    }
    const resources = await Promise.all([...acceptedIds].map(async (resourceId) => {
        try {
            return await requireAcceptedPickupStop(auth.uid, resourceId);
        }
        catch (error) {
            if (error instanceof https_1.HttpsError && error.code !== 'permission-denied') {
                return {
                    resourceId,
                    title: 'Accepted resource',
                    unavailableReason: error.message,
                };
            }
            throw error;
        }
    }));
    const trips = await db.collection(PICKUP_TRIPS)
        .where('receiverId', '==', auth.uid)
        .get();
    return {
        resources,
        trips: trips.docs
            .map((trip) => pickupTripFromSnapshot(trip.id, trip.data()))
            .sort((first, second) => String(second.updatedAt ?? '').localeCompare(String(first.updatedAt ?? '')))
            .slice(0, 25),
    };
});
exports.savePickupTrip = (0, https_1.onCall)({ region: REGION, maxInstances: 10, secrets: [ROUTING_API_KEY] }, async (request) => {
    const auth = requireAuth(request);
    const profileRef = db.collection('profiles').doc(auth.uid);
    const profile = (await profileRef.get()).data();
    requireReceiverProfile(profile);
    const data = request.data;
    const requestedIds = data.resourceIds;
    if (!Array.isArray(requestedIds) ||
        requestedIds.length === 0 ||
        requestedIds.length > MAX_TRIP_STOPS ||
        requestedIds.some((id) => typeof id !== 'string' || id.length === 0 || id.length > 150))
        fail('invalid-argument', `Select between 1 and ${MAX_TRIP_STOPS} accepted resources.`);
    const requestedResourceIds = [...new Set(requestedIds)];
    if (requestedResourceIds.length !== requestedIds.length)
        fail('invalid-argument', 'A resource may only appear once in a trip.');
    const startingLocation = {
        ...requirePickupTripCoordinate(data.startLatitude, data.startLongitude),
        address: typeof data.startAddress === 'string' ? data.startAddress.trim() : '',
    };
    if (!startingLocation.address || startingLocation.address.length > 500) {
        fail('invalid-argument', 'Enter a valid starting location address.');
    }
    const departureTime = typeof data.departureTime === 'string'
        ? dateToIso(data.departureTime)
        : null;
    if (!departureTime)
        fail('invalid-argument', 'Enter a valid trip departure time.');
    if (typeof data.returnToStart !== 'boolean')
        fail('invalid-argument', 'Choose whether the route returns to its start.');
    const vehicleCapacity = data.vehicleCapacity == null ? null : data.vehicleCapacity;
    const vehicleCapacityUnit = data.vehicleCapacityUnit == null ? null : data.vehicleCapacityUnit;
    if (vehicleCapacity !== null &&
        (typeof vehicleCapacity !== 'number' ||
            !Number.isFinite(vehicleCapacity) ||
            vehicleCapacity <= 0 ||
            typeof vehicleCapacityUnit !== 'string' ||
            !CAPACITY_UNITS.includes(vehicleCapacityUnit)))
        fail('invalid-argument', 'Vehicle capacity must be positive and use a supported unit.');
    const stopServiceMinutes = data.stopServiceMinutes === undefined ? 10 : data.stopServiceMinutes;
    if (typeof stopServiceMinutes !== 'number' ||
        !Number.isFinite(stopServiceMinutes) ||
        stopServiceMinutes < 0 ||
        stopServiceMinutes > 240)
        fail('invalid-argument', 'Pickup service time must be between 0 and 240 minutes.');
    let existing = null;
    const tripId = typeof data.tripId === 'string' ? data.tripId : null;
    if (tripId && (tripId.length === 0 || tripId.length > 150 || tripId.includes('/'))) {
        fail('invalid-argument', 'A valid pickup trip ID is required.');
    }
    if (tripId) {
        const snapshot = await db.collection(PICKUP_TRIPS).doc(tripId).get();
        if (!snapshot.exists || !(0, routeOptimizer_js_1.canAccessPickupTrip)(snapshot.data()?.receiverId ?? '', auth.uid)) {
            fail('permission-denied', 'You can only update your own pickup trips.');
        }
        existing = pickupTripFromSnapshot(snapshot.id, snapshot.data());
        if (existing.status !== 'ACTIVE')
            fail('failed-precondition', 'Only active pickup trips can be changed.');
    }
    const existingById = new Map((existing?.stops ?? []).map((stop) => [stop.resourceId, stop]));
    if (existing && existing.stops.some((stop) => !['COLLECTED', 'SKIPPED'].includes(stop.status ?? '') &&
        !requestedResourceIds.includes(stop.resourceId))) {
        fail('failed-precondition', 'Cancel an existing stop explicitly before removing it from an active trip.');
    }
    const terminalResourceIds = existing?.stops
        .filter((stop) => ['COLLECTED', 'SKIPPED'].includes(stop.status ?? ''))
        .map((stop) => stop.resourceId) ?? [];
    const resourceIds = [...new Set([...requestedResourceIds, ...terminalResourceIds])];
    if (resourceIds.length > MAX_TRIP_STOPS) {
        fail('invalid-argument', `A pickup trip can contain at most ${MAX_TRIP_STOPS} resources, including completed stops.`);
    }
    const tripStopsPreparedAt = new Date().toISOString();
    const stops = await Promise.all(resourceIds.map(async (resourceId) => {
        const previous = existingById.get(resourceId);
        if (previous && ['COLLECTED', 'SKIPPED'].includes(previous.status ?? ''))
            return previous;
        const authorized = await requireAcceptedPickupStop(auth.uid, resourceId);
        return previous
            ? {
                ...authorized,
                status: previous.status,
                availableFrom: previous.availableFrom,
                availableUntil: previous.availableUntil,
                statusUpdatedAt: previous.statusUpdatedAt,
                statusHistory: previous.statusHistory,
            }
            : {
                ...authorized,
                statusUpdatedAt: tripStopsPreparedAt,
                statusHistory: [{ status: 'PENDING', at: tripStopsPreparedAt }],
            };
    }));
    const activeStops = stops.filter((stop) => !['COLLECTED', 'SKIPPED'].includes(stop.status ?? ''));
    const route = await calculateRoadRoute(activeStops, startingLocation, data.returnToStart, departureTime, vehicleCapacity, vehicleCapacityUnit, stopServiceMinutes);
    const orderedStops = [
        ...route.stops,
        ...stops.filter((stop) => ['COLLECTED', 'SKIPPED'].includes(stop.status ?? '')),
    ].map((stop, index) => ({ ...stop, stopNumber: index + 1 }));
    const tripStatus = (0, routeOptimizer_js_1.summarizePickupStopStatuses)(orderedStops).tripStatus;
    const newTrip = {
        receiverId: auth.uid,
        status: tripStatus,
        startingLocation,
        returnToStart: data.returnToStart,
        departureTime,
        vehicleCapacity,
        vehicleCapacityUnit,
        stopServiceMinutes,
        resourceIds,
        stops: orderedStops,
        routeGeometry: route.routeGeometry,
        totalDistanceMeters: route.totalDistanceMeters,
        plannedDistanceMeters: existing?.stops.some((stop) => ['COLLECTED', 'SKIPPED'].includes(stop.status ?? ''))
            ? existing.plannedDistanceMeters
            : route.totalDistanceMeters,
        totalDurationSeconds: route.totalDurationSeconds,
        constraintIssues: route.constraintIssues,
        routingProvider: 'OpenRouteService',
        routingProfile: 'driving-car',
        revision: (existing?.revision ?? 0) + 1,
        ...(existing ? {} : { createdAt: firestore_1.FieldValue.serverTimestamp() }),
        updatedAt: firestore_1.FieldValue.serverTimestamp(),
    };
    const target = tripId
        ? db.collection(PICKUP_TRIPS).doc(tripId)
        : db.collection(PICKUP_TRIPS).doc();
    if (existing) {
        await db.runTransaction(async (transaction) => {
            const current = await transaction.get(target);
            if (!current.exists ||
                current.data()?.receiverId !== auth.uid ||
                current.data()?.revision !== existing?.revision)
                fail('aborted', 'This trip changed while the route was recalculating. Please retry.');
            transaction.set(target, newTrip);
        });
    }
    else {
        await target.set(newTrip);
    }
    const saved = await target.get();
    return pickupTripFromSnapshot(saved.id, saved.data());
});
exports.updatePickupTripStop = (0, https_1.onCall)({ region: REGION, maxInstances: 10, secrets: [ROUTING_API_KEY] }, async (request) => {
    const auth = requireAuth(request);
    const data = request.data;
    const { tripId, resourceId, status } = data;
    if (typeof tripId !== 'string' ||
        typeof resourceId !== 'string' ||
        !isPickupStopStatus(status))
        fail('invalid-argument', 'A valid trip, resource, and stop status are required.');
    const tripRef = db.collection(PICKUP_TRIPS).doc(tripId);
    const tripSnapshot = await tripRef.get();
    if (!tripSnapshot.exists || !(0, routeOptimizer_js_1.canAccessPickupTrip)(tripSnapshot.data()?.receiverId ?? '', auth.uid)) {
        fail('permission-denied', 'You can only update your own pickup trips.');
    }
    const existing = pickupTripFromSnapshot(tripSnapshot.id, tripSnapshot.data());
    if (existing.status !== 'ACTIVE')
        fail('failed-precondition', 'This pickup trip is no longer active.');
    const targetStop = existing.stops.find((stop) => stop.resourceId === resourceId);
    if (!targetStop)
        fail('not-found', 'The selected resource is not a stop on this trip.');
    if (['COLLECTED', 'SKIPPED'].includes(targetStop.status ?? '')) {
        fail('failed-precondition', 'A collected or skipped stop cannot be changed.');
    }
    const rescheduledWindow = status === 'RESCHEDULED'
        ? validWindow(data.availableFrom, data.availableUntil)
        : null;
    if (status === 'RESCHEDULED' && !rescheduledWindow) {
        fail('invalid-argument', 'A rescheduled stop needs a valid start and end time.');
    }
    const stopStatusChangedAt = new Date().toISOString();
    const updatedStops = existing.stops.map((stop) => stop.resourceId !== resourceId
        ? stop
        : {
            ...stop,
            status,
            statusUpdatedAt: stopStatusChangedAt,
            statusHistory: [
                ...(stop.statusHistory ?? []),
                { status, at: stopStatusChangedAt },
            ],
            ...(rescheduledWindow
                ? { availableFrom: rescheduledWindow[0], availableUntil: rescheduledWindow[1] }
                : {}),
        });
    const activeStops = updatedStops.filter((stop) => !['COLLECTED', 'SKIPPED'].includes(stop.status ?? ''));
    const route = await calculateRoadRoute(activeStops, existing.startingLocation, existing.returnToStart, existing.departureTime, existing.vehicleCapacity, existing.vehicleCapacityUnit, existing.stopServiceMinutes);
    const nextStops = [
        ...route.stops,
        ...updatedStops.filter((stop) => ['COLLECTED', 'SKIPPED'].includes(stop.status ?? '')),
    ].map((stop, index) => ({ ...stop, stopNumber: index + 1 }));
    const tripStatus = (0, routeOptimizer_js_1.summarizePickupStopStatuses)(nextStops).tripStatus;
    const resourceRef = db.collection('resources').doc(resourceId);
    const legacyRequestRef = db.collection('resource_requests').doc(`${encodeURIComponent(resourceId)}__${encodeURIComponent(auth.uid)}`);
    const matchRef = db.collection(MATCHES).doc(`${resourceId}__${auth.uid}`);
    const prefsRef = db.collection(RECEIVER_PREFS).doc(auth.uid);
    const lockRef = db.collection(MATCH_LOCKS).doc(resourceId);
    await db.runTransaction(async (transaction) => {
        const [currentTrip, resource, legacyRequest, match, prefs, lock] = await Promise.all([
            transaction.get(tripRef),
            transaction.get(resourceRef),
            transaction.get(legacyRequestRef),
            transaction.get(matchRef),
            transaction.get(prefsRef),
            transaction.get(lockRef),
        ]);
        if (!currentTrip.exists ||
            currentTrip.data()?.receiverId !== auth.uid ||
            currentTrip.data()?.revision !== existing.revision)
            fail('aborted', 'This trip changed while updating a stop. Please retry.');
        if (!resource.exists || resource.data()?.status !== 'MATCHED') {
            fail('failed-precondition', 'The resource is no longer matched for pickup.');
        }
        if (status === 'COLLECTED') {
            const accepted = legacyRequest.data()?.status === 'ACCEPTED' ||
                match.data()?.status === 'ACCEPTED';
            if (!accepted)
                fail('permission-denied', 'This resource no longer has an accepted pickup request.');
            transaction.update(resourceRef, {
                status: 'COMPLETED',
                updated_at: firestore_1.FieldValue.serverTimestamp(),
            });
        }
        if (status === 'SKIPPED') {
            transaction.update(resourceRef, {
                status: 'AVAILABLE',
                updated_at: firestore_1.FieldValue.serverTimestamp(),
            });
            if (legacyRequest.exists && legacyRequest.data()?.status === 'ACCEPTED') {
                transaction.update(legacyRequestRef, {
                    status: 'CANCELLED',
                    updatedAt: firestore_1.FieldValue.serverTimestamp(),
                });
            }
            if (match.exists && match.data()?.status === 'ACCEPTED') {
                const matchData = match.data();
                const reserved = normalizeQuantity(matchData.quantity, matchData.unit, prefs.data()?.capacityUnit);
                if (reserved !== null && prefs.exists) {
                    transaction.update(prefsRef, {
                        reservedCapacity: Math.max(0, (prefs.data()?.reservedCapacity ?? 0) - reserved),
                        updatedAt: firestore_1.FieldValue.serverTimestamp(),
                    });
                }
                transaction.update(matchRef, {
                    status: 'CANCELLED',
                    requestHistory: firestore_1.FieldValue.arrayUnion({
                        status: 'CANCELLED',
                        actorId: auth.uid,
                        at: firestore_1.Timestamp.now(),
                    }),
                    updatedAt: firestore_1.FieldValue.serverTimestamp(),
                });
                if (lock.exists && lock.data()?.matchId === matchRef.id)
                    transaction.delete(lockRef);
            }
        }
        transaction.update(tripRef, {
            status: tripStatus,
            stops: nextStops,
            resourceIds: updatedStops.map((stop) => stop.resourceId),
            routeGeometry: route.routeGeometry,
            totalDistanceMeters: route.totalDistanceMeters,
            plannedDistanceMeters: existing.plannedDistanceMeters,
            totalDurationSeconds: route.totalDurationSeconds,
            constraintIssues: route.constraintIssues,
            revision: existing.revision + 1,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
            ...(tripStatus !== 'ACTIVE' ? { completedAt: firestore_1.FieldValue.serverTimestamp() } : {}),
        });
    });
    const saved = await tripRef.get();
    return pickupTripFromSnapshot(saved.id, saved.data());
});
exports.getPickupTripSummary = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const profile = (await db.collection('profiles').doc(auth.uid).get()).data();
    requireReceiverProfile(profile);
    const trips = await db.collection(PICKUP_TRIPS)
        .where('receiverId', '==', auth.uid)
        .get();
    const rows = trips.docs.map((document) => document.data());
    return {
        tripsTotal: rows.length,
        tripsActive: rows.filter((trip) => trip.status === 'ACTIVE').length,
        tripsCompleted: rows.filter((trip) => trip.status === 'COMPLETED').length,
        stopsCollected: rows.reduce((sum, trip) => sum + (Array.isArray(trip.stops)
            ? trip.stops.filter((stop) => stop.status === 'COLLECTED').length
            : 0), 0),
        completedDistanceMeters: rows.reduce((sum, trip) => sum + (trip.status === 'COMPLETED' && Number.isFinite(trip.plannedDistanceMeters)
            ? trip.plannedDistanceMeters
            : 0), 0),
    };
});
function getActivityDate(timestamp, timeZone) {
    let zone = timeZone;
    try {
        new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(timestamp.toDate());
    }
    catch (error) {
        console.warn(`Invalid activity timezone "${timeZone}", falling back to UTC.`, error);
        zone = 'UTC';
    }
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(timestamp.toDate());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
}
async function recordEcoActivity(input) {
    const profileSnapshot = await db.collection('profiles').doc(input.userId).get();
    if (!profileSnapshot.exists || profileSnapshot.data()?.status !== 'active')
        return;
    const profileData = profileSnapshot.data();
    if ((input.type === 'recovery_evidence_accepted' && !profileHasRole(profileData, 'provider')) ||
        (input.type === 'handover_completed' &&
            !profileHasRole(profileData, 'provider') &&
            !profileHasRole(profileData, 'receiver'))) {
        return;
    }
    const timeZone = typeof profileData?.timeZone === 'string' ? profileData.timeZone : 'UTC';
    const activityId = `${input.type}__${encodeURIComponent(input.resourceId)}__${input.userId}`;
    const activityRef = db.collection(ECO_ACTIVITIES).doc(activityId);
    await db.runTransaction(async (transaction) => {
        const existing = await transaction.get(activityRef);
        if (existing.exists)
            return;
        transaction.create(activityRef, {
            userId: input.userId,
            type: input.type,
            resourceId: input.resourceId,
            resourceTitle: input.resourceTitle,
            ...(input.transactionId ? { transactionId: input.transactionId } : {}),
            createdAt: input.createdAt,
            activityDate: getActivityDate(input.createdAt, timeZone),
            description: input.type === 'recovery_evidence_accepted'
                ? 'Provider confirmed an AI-assisted resource review in the EcoLoop workflow.'
                : 'Completed an accepted EcoLoop resource handover.',
        });
    });
}
function utcPeriods(timestamp) {
    const dateKey = timestamp.toDate().toISOString().slice(0, 10);
    return {
        weekId: (0, gamificationRules_js_1.getEcoWeekStartDate)(dateKey),
        monthId: dateKey.slice(0, 7),
    };
}
function readEcoPoints(value, userId) {
    const points = Number(value ?? 0);
    if (!Number.isSafeInteger(points) || points < 0) {
        throw new Error(`Invalid Eco Points balance for ${userId}.`);
    }
    return points;
}
async function awardEcoPoints(input) {
    if (!Number.isInteger(input.points) || input.points <= 0) {
        throw new Error('Eco point awards must be positive whole numbers.');
    }
    const profileRef = db.collection('profiles').doc(input.userId);
    const ledgerRef = db.collection(ECO_POINTS_LEDGER).doc((0, gamificationRules_js_1.getEcoPointsLedgerId)(input.eventId, input.userId));
    const { weekId, monthId } = utcPeriods(input.occurredAt);
    const weeklyRef = db.collection(ECO_LEADERBOARDS).doc(`weekly__${weekId}__${input.userId}`);
    const monthlyRef = db.collection(ECO_LEADERBOARDS).doc(`monthly__${monthId}__${input.userId}`);
    return db.runTransaction(async (transaction) => {
        const [profile, ledger, weekly, monthly] = await Promise.all([
            transaction.get(profileRef),
            transaction.get(ledgerRef),
            transaction.get(weeklyRef),
            transaction.get(monthlyRef),
        ]);
        if (ledger.exists)
            return false;
        if (!profile.exists || profile.data()?.status !== 'active') {
            throw new Error(`Cannot award Eco Points: active profile missing for ${input.userId}.`);
        }
        const profileData = profile.data();
        if (!profileHasRole(profileData, input.requiredRole)) {
            throw new Error(`Cannot award Eco Points: ${input.userId} lacks the required ${input.requiredRole} role.`);
        }
        const balance = readEcoPoints(profileData?.eco_points, input.userId);
        const weeklyPoints = readEcoPoints(weekly.data()?.points, input.userId);
        const monthlyPoints = readEcoPoints(monthly.data()?.points, input.userId);
        const nextBalance = balance + input.points;
        transaction.create(ledgerRef, {
            userId: input.userId,
            eventId: input.eventId,
            points: input.points,
            balanceAfter: nextBalance,
            reason: input.reason,
            createdAt: input.occurredAt,
            weekId,
            monthId,
        });
        transaction.update(profileRef, {
            eco_points: nextBalance,
            updated_at: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.set(weeklyRef, {
            userId: input.userId,
            period: 'weekly',
            weekId,
            points: weeklyPoints + input.points,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.set(monthlyRef, {
            userId: input.userId,
            period: 'monthly',
            monthId,
            points: monthlyPoints + input.points,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        return true;
    });
}
async function getPrivateLeaderboard(period, periodId) {
    const periodField = period === 'weekly' ? 'weekId' : 'monthId';
    const entries = await db
        .collection(ECO_LEADERBOARDS)
        .where(periodField, '==', periodId)
        .orderBy('points', 'desc')
        .limit(50)
        .get();
    if (entries.empty)
        return [];
    const profiles = await db.getAll(...entries.docs.map((entry) => db.collection('profiles').doc(entry.data().userId)));
    return entries.docs
        .flatMap((entry, index) => {
        const profile = profiles[index]?.data();
        if (!profile || profile.status !== 'active' || profile.leaderboardOptIn !== true)
            return [];
        const displayName = typeof profile.leaderboardDisplayName === 'string' && profile.leaderboardDisplayName.trim()
            ? profile.leaderboardDisplayName.trim().slice(0, 40)
            : 'EcoLoop member';
        return [
            {
                displayName,
                points: Number(entry.data().points ?? 0),
            },
        ];
    })
        .slice(0, 10)
        .map((entry, index) => ({ ...entry, rank: index + 1 }));
}
async function loadGamificationActivities(userId) {
    const snapshot = await db.collection(ECO_ACTIVITIES).where('userId', '==', userId).get();
    return snapshot.docs.flatMap((document) => {
        const data = document.data();
        if (!['handover_completed', 'recovery_evidence_accepted'].includes(data.type) ||
            typeof data.activityDate !== 'string' ||
            !(data.createdAt instanceof firestore_1.Timestamp)) {
            return [];
        }
        return [
            {
                type: data.type,
                activityDate: data.activityDate,
                createdAt: data.createdAt.toDate().toISOString(),
            },
        ];
    });
}
function missionWeekRange(weekStart) {
    const end = new Date(`${weekStart}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 6);
    return { weekEnd: end.toISOString().slice(0, 10) };
}
async function loadWeeklyMissionActivities(userId, weekStart) {
    const { weekEnd } = missionWeekRange(weekStart);
    const snapshot = await db
        .collection(ECO_ACTIVITIES)
        .where('userId', '==', userId)
        .where('activityDate', '>=', weekStart)
        .where('activityDate', '<=', weekEnd)
        .get();
    return snapshot.docs.flatMap((document) => {
        const data = document.data();
        if (!['handover_completed', 'recovery_evidence_accepted'].includes(data.type) ||
            typeof data.activityDate !== 'string' ||
            !(data.createdAt instanceof firestore_1.Timestamp)) {
            return [];
        }
        return [
            {
                type: data.type,
                activityDate: data.activityDate,
                createdAt: data.createdAt.toDate().toISOString(),
            },
        ];
    });
}
exports.getGamificationDashboard = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const [profileSnapshot, activities] = await Promise.all([
        db.collection('profiles').doc(auth.uid).get(),
        loadGamificationActivities(auth.uid),
    ]);
    const profile = profileSnapshot.data();
    if (!profileSnapshot.exists || profile?.status !== 'active') {
        fail('failed-precondition', 'An active EcoLoop profile is required.');
    }
    if (!profileHasRole(profile, 'provider') && !profileHasRole(profile, 'receiver')) {
        fail('permission-denied', 'A provider or receiver account is required.');
    }
    const timeZone = typeof profile.timeZone === 'string' ? profile.timeZone : 'UTC';
    const weekId = (0, gamificationRules_js_1.getEcoWeekStartDate)(getActivityDate(firestore_1.Timestamp.now(), timeZone));
    const [weeklyActivities, weeklyLeaderboard, monthlyLeaderboard] = await Promise.all([
        loadWeeklyMissionActivities(auth.uid, weekId),
        getPrivateLeaderboard('weekly', utcPeriods(firestore_1.Timestamp.now()).weekId),
        getPrivateLeaderboard('monthly', utcPeriods(firestore_1.Timestamp.now()).monthId),
    ]);
    const [claims, ledgerSnapshot] = await Promise.all([
        db.getAll(...gamificationRules_js_1.ECO_GAMIFICATION_RULES.missions.map((mission) => db.collection(ECO_MISSION_CLAIMS).doc((0, gamificationRules_js_1.getEcoMissionClaimId)(weekId, mission.id, auth.uid)))),
        db.collection(ECO_POINTS_LEDGER)
            .where('userId', '==', auth.uid)
            .orderBy('createdAt', 'desc')
            .limit(20)
            .get(),
    ]);
    const missions = gamificationRules_js_1.ECO_GAMIFICATION_RULES.missions.map((mission, index) => {
        const progress = Math.min((0, gamificationRules_js_1.getMissionProgress)(mission.id, weeklyActivities), mission.target);
        const claim = claims[index]?.data();
        return {
            ...mission,
            progress,
            completed: progress >= mission.target,
            claimed: !!claim,
            claimedAt: claim?.claimedAt instanceof firestore_1.Timestamp ? claim.claimedAt.toDate().toISOString() : null,
        };
    });
    const points = readEcoPoints(profile.eco_points, auth.uid);
    const handovers = activities.filter((activity) => activity.type === 'handover_completed').length;
    const recoveries = activities.filter((activity) => activity.type === 'recovery_evidence_accepted').length;
    const displayName = typeof profile.leaderboardDisplayName === 'string'
        ? profile.leaderboardDisplayName
        : '';
    const levels = gamificationRules_js_1.ECO_GAMIFICATION_RULES.levels.map((level) => ({ ...level }));
    return {
        points,
        level: (0, gamificationRules_js_1.getEcoLevel)(points),
        levels,
        badges: (0, gamificationRules_js_1.getAchievementProgress)(activities),
        missions,
        missionWeek: { weekId, timeZone },
        milestones: { verifiedRecoveries: recoveries, completedExchanges: handovers },
        currentStreak: (0, gamificationRules_js_1.getCurrentEcoStreak)(activities, getActivityDate(firestore_1.Timestamp.now(), timeZone)),
        pointsLedger: ledgerSnapshot.docs.map((entry) => ({
            points: readEcoPoints(entry.data().points, auth.uid),
            balanceAfter: readEcoPoints(entry.data().balanceAfter, auth.uid),
            reason: typeof entry.data().reason === 'string' ? entry.data().reason : 'EcoLoop reward',
            createdAt: entry.data().createdAt instanceof firestore_1.Timestamp
                ? entry.data().createdAt.toDate().toISOString()
                : '',
        })),
        leaderboardOptIn: profile.leaderboardOptIn === true,
        leaderboardDisplayName: displayName,
        leaderboards: {
            weekly: { periodId: utcPeriods(firestore_1.Timestamp.now()).weekId, entries: weeklyLeaderboard },
            monthly: { periodId: utcPeriods(firestore_1.Timestamp.now()).monthId, entries: monthlyLeaderboard },
        },
    };
});
exports.claimEcoMission = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const missionId = request.data?.missionId;
    if (typeof missionId !== 'string')
        fail('invalid-argument', 'Choose a valid weekly mission.');
    const mission = gamificationRules_js_1.ECO_GAMIFICATION_RULES.missions.find((item) => item.id === missionId);
    if (!mission)
        fail('not-found', 'This Eco mission does not exist.');
    const profileRef = db.collection('profiles').doc(auth.uid);
    const profileSnapshot = await profileRef.get();
    const profile = profileSnapshot.data();
    if (!profileSnapshot.exists || profile?.status !== 'active') {
        fail('failed-precondition', 'An active EcoLoop profile is required.');
    }
    if (!profileHasRole(profile, 'provider') && !profileHasRole(profile, 'receiver')) {
        fail('permission-denied', 'A provider or receiver account is required.');
    }
    const timeZone = typeof profile.timeZone === 'string' ? profile.timeZone : 'UTC';
    const weekId = (0, gamificationRules_js_1.getEcoWeekStartDate)(getActivityDate(firestore_1.Timestamp.now(), timeZone));
    const activities = await loadWeeklyMissionActivities(auth.uid, weekId);
    if ((0, gamificationRules_js_1.getMissionProgress)(mission.id, activities) < mission.target) {
        fail('failed-precondition', 'Complete this week’s mission before claiming its reward.');
    }
    const claimRef = db.collection(ECO_MISSION_CLAIMS).doc((0, gamificationRules_js_1.getEcoMissionClaimId)(weekId, mission.id, auth.uid));
    const eventId = `mission__${weekId}__${mission.id}`;
    const ledgerRef = db.collection(ECO_POINTS_LEDGER).doc((0, gamificationRules_js_1.getEcoPointsLedgerId)(eventId, auth.uid));
    const { weekId: leaderboardWeek, monthId } = utcPeriods(firestore_1.Timestamp.now());
    const weeklyRef = db.collection(ECO_LEADERBOARDS).doc(`weekly__${leaderboardWeek}__${auth.uid}`);
    const monthlyRef = db.collection(ECO_LEADERBOARDS).doc(`monthly__${monthId}__${auth.uid}`);
    const claimed = await db.runTransaction(async (transaction) => {
        const [claim, ledger, currentProfile, weekly, monthly] = await Promise.all([
            transaction.get(claimRef),
            transaction.get(ledgerRef),
            transaction.get(profileRef),
            transaction.get(weeklyRef),
            transaction.get(monthlyRef),
        ]);
        if (claim.exists || ledger.exists)
            return false;
        if (!currentProfile.exists || currentProfile.data()?.status !== 'active') {
            fail('failed-precondition', 'An active EcoLoop profile is required.');
        }
        if (!profileHasRole(currentProfile.data(), 'provider') &&
            !profileHasRole(currentProfile.data(), 'receiver')) {
            fail('permission-denied', 'A provider or receiver account is required.');
        }
        const balance = readEcoPoints(currentProfile.data()?.eco_points, auth.uid);
        const weeklyPoints = readEcoPoints(weekly.data()?.points, auth.uid);
        const monthlyPoints = readEcoPoints(monthly.data()?.points, auth.uid);
        const nextBalance = balance + mission.rewardPoints;
        const claimedAt = firestore_1.FieldValue.serverTimestamp();
        transaction.create(claimRef, {
            userId: auth.uid,
            missionId: mission.id,
            weekId,
            points: mission.rewardPoints,
            claimedAt,
        });
        transaction.create(ledgerRef, {
            userId: auth.uid,
            eventId,
            points: mission.rewardPoints,
            balanceAfter: nextBalance,
            reason: `Completed weekly mission: ${mission.title}`,
            createdAt: firestore_1.Timestamp.now(),
            weekId: leaderboardWeek,
            monthId,
        });
        transaction.update(profileRef, {
            eco_points: nextBalance,
            updated_at: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.set(weeklyRef, {
            userId: auth.uid,
            period: 'weekly',
            weekId: leaderboardWeek,
            points: weeklyPoints + mission.rewardPoints,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.set(monthlyRef, {
            userId: auth.uid,
            period: 'monthly',
            monthId,
            points: monthlyPoints + mission.rewardPoints,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        return true;
    });
    if (!claimed)
        fail('already-exists', 'This weekly mission reward has already been claimed.');
    return { success: true, pointsAwarded: mission.rewardPoints };
});
exports.setEcoLeaderboardPreferences = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    if (!request.data || typeof request.data !== 'object') {
        fail('invalid-argument', 'Choose whether to appear on the Eco leaderboard.');
    }
    const { optIn, displayName } = request.data;
    if (typeof optIn !== 'boolean') {
        fail('invalid-argument', 'Choose whether to appear on the Eco leaderboard.');
    }
    if (displayName !== undefined && (typeof displayName !== 'string' ||
        displayName.trim().length < 2 ||
        displayName.trim().length > 40)) {
        fail('invalid-argument', 'Leaderboard display names must be 2–40 characters.');
    }
    const profileRef = db.collection('profiles').doc(auth.uid);
    const snapshot = await profileRef.get();
    const profile = snapshot.data();
    if (!snapshot.exists || profile?.status !== 'active') {
        fail('failed-precondition', 'An active EcoLoop profile is required.');
    }
    if (!profileHasRole(profile, 'provider') && !profileHasRole(profile, 'receiver')) {
        fail('permission-denied', 'A provider or receiver account is required.');
    }
    await profileRef.update({
        leaderboardOptIn: optIn,
        ...(typeof displayName === 'string' ? { leaderboardDisplayName: displayName.trim() } : {}),
        updated_at: firestore_1.FieldValue.serverTimestamp(),
    });
    return { success: true };
});
exports.saveResourceVerification = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = requireAuth(request);
    const data = request.data;
    const resourceId = data?.resourceId;
    const userDecision = data?.userDecision;
    if (typeof resourceId !== 'string' ||
        !resourceId.trim() ||
        !isVerificationDecision(userDecision)) {
        fail('invalid-argument', 'A valid resource verification decision is required.');
    }
    const profileRef = db.collection('profiles').doc(auth.uid);
    const profile = (await profileRef.get()).data();
    if (!profile || profile.status !== 'active' || !profileHasRole(profile, 'provider')) {
        fail('permission-denied', 'An active provider account is required.');
    }
    const resourceRef = db.collection('resources').doc(resourceId);
    const currentResource = await resourceRef.get();
    if (!currentResource.exists || currentResource.data()?.provider_id !== auth.uid) {
        fail('permission-denied', 'Only the provider can verify this resource.');
    }
    const resourceStatus = currentResource.data()?.status;
    if (['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(String(resourceStatus))) {
        fail('failed-precondition', 'Completed or inactive resources cannot be verified.');
    }
    if (userDecision !== 'REJECTED') {
        const location = (await db.collection(PRIVATE_LOCATIONS).doc(resourceId).get()).data();
        if (!currentResource.data()?.location_confirmed ||
            location?.confirmed !== true ||
            typeof location.address !== 'string' ||
            !location.address.trim() ||
            !finiteCoordinate(location.latitude, location.longitude) ||
            location.latitude < -90 ||
            location.latitude > 90 ||
            location.longitude < -180 ||
            location.longitude > 180) {
            fail('failed-precondition', 'Confirm and save a valid pickup location before verifying this resource.');
        }
    }
    const correctionData = data?.correction;
    if (correctionData !== undefined &&
        correctionData !== null &&
        (typeof correctionData !== 'object' || Array.isArray(correctionData))) {
        fail('invalid-argument', 'The resource correction details are invalid.');
    }
    const correction = {};
    if (correctionData && typeof correctionData === 'object') {
        for (const field of ['material', 'category', 'condition', 'recommendedAction']) {
            const value = correctionData[field];
            if (value !== undefined) {
                if (typeof value !== 'string' || value.length > 100) {
                    fail('invalid-argument', 'Resource correction details must be short text values.');
                }
                correction[field] = value;
            }
        }
    }
    const correctionReason = data?.correctionReason;
    if (correctionReason !== undefined &&
        correctionReason !== null &&
        (typeof correctionReason !== 'string' || correctionReason.length > 500)) {
        fail('invalid-argument', 'The correction reason must be 500 characters or fewer.');
    }
    await db.runTransaction(async (transaction) => {
        const [latest, latestProfile] = await Promise.all([
            transaction.get(resourceRef),
            transaction.get(profileRef),
        ]);
        if (!latest.exists || latest.data()?.provider_id !== auth.uid) {
            fail('permission-denied', 'Only the provider can verify this resource.');
        }
        if (!latestProfile.exists ||
            latestProfile.data()?.status !== 'active' ||
            !profileHasRole(latestProfile.data(), 'provider')) {
            fail('permission-denied', 'An active provider account is required.');
        }
        if (['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(String(latest.data()?.status))) {
            fail('failed-precondition', 'Completed or inactive resources cannot be verified.');
        }
        const existingVerification = latest.data()?.verification;
        if (existingVerification?.status === 'VERIFIED') {
            if (existingVerification.verifiedBy === auth.uid && existingVerification.userDecision === userDecision) {
                return;
            }
            fail('failed-precondition', 'This resource already has an accepted verification.');
        }
        const verified = userDecision !== 'REJECTED';
        const verifiedAt = verified ? firestore_1.Timestamp.now() : null;
        transaction.update(resourceRef, {
            verification: {
                status: verified ? 'VERIFIED' : 'REJECTED',
                verifiedBy: auth.uid,
                verifiedAt,
                userDecision,
                correction: Object.keys(correction).length ? correction : null,
                correctionReason: typeof correctionReason === 'string' ? correctionReason : null,
            },
            updated_at: firestore_1.FieldValue.serverTimestamp(),
        });
        transaction.create(db.collection('verification_history').doc(), {
            resourceId,
            resourceTitle: latest.data()?.title ?? null,
            providerId: auth.uid,
            aiPrediction: latest.data()?.ai_analysis ?? null,
            aiResult: latest.data()?.ai_analysis?.material ?? null,
            userDecision,
            decision: userDecision,
            correction: Object.keys(correction).length ? correction : null,
            correctionReason: typeof correctionReason === 'string' ? correctionReason : null,
            verifiedAt,
            createdAt: firestore_1.FieldValue.serverTimestamp(),
        });
    });
    return { success: true };
});
exports.completeResourceHandover = (0, https_1.onCall)({ region: REGION, maxInstances: 10 }, async (request) => {
    const auth = request.auth;
    if (!auth)
        fail('unauthenticated', 'Sign in to complete this handover.');
    if (auth.token.email_verified !== true) {
        fail('permission-denied', 'Verify your email before completing a handover.');
    }
    const resourceId = request.data?.resourceId;
    if (typeof resourceId !== 'string' || !resourceId.trim()) {
        fail('invalid-argument', 'A valid resource is required.');
    }
    const profile = (await db.collection('profiles').doc(auth.uid).get()).data();
    if (!profileHasRole(profile, 'provider') || profile?.status !== 'active') {
        fail('permission-denied', 'An active provider account is required to complete this handover.');
    }
    const resourceRef = db.collection('resources').doc(resourceId);
    const resourceSnapshot = await resourceRef.get();
    if (!resourceSnapshot.exists || resourceSnapshot.data()?.provider_id !== auth.uid) {
        fail('permission-denied', 'You can only complete a handover for your own resource.');
    }
    if (resourceSnapshot.data()?.status !== 'COLLECTED') {
        fail('failed-precondition', 'The resource must be marked collected before completing its handover.');
    }
    const [requests, matches] = await Promise.all([
        db.collection('resource_requests').where('resourceId', '==', resourceId).get(),
        db.collection(MATCHES).where('resourceId', '==', resourceId).get(),
    ]);
    const acceptedRequest = requests.docs.find((snapshot) => snapshot.data().status === 'ACCEPTED' &&
        snapshot.data().providerId === auth.uid &&
        typeof snapshot.data().receiverId === 'string');
    const acceptedMatch = matches.docs.find((snapshot) => snapshot.data().status === 'ACCEPTED' &&
        snapshot.data().providerId === auth.uid &&
        typeof snapshot.data().receiverId === 'string');
    if (!acceptedRequest && !acceptedMatch) {
        fail('failed-precondition', 'An accepted receiver request is required to verify this handover.');
    }
    await db.runTransaction(async (transaction) => {
        const currentResource = await transaction.get(resourceRef);
        const requestSnapshot = acceptedRequest
            ? await transaction.get(acceptedRequest.ref)
            : null;
        const matchSnapshot = acceptedMatch
            ? await transaction.get(acceptedMatch.ref)
            : null;
        if (!currentResource.exists ||
            currentResource.data()?.provider_id !== auth.uid ||
            currentResource.data()?.status !== 'COLLECTED')
            fail('aborted', 'The resource changed while completing this handover. Please retry.');
        if (requestSnapshot?.data()?.status !== 'ACCEPTED' &&
            matchSnapshot?.data()?.status !== 'ACCEPTED')
            fail('failed-precondition', 'The accepted receiver request is no longer active.');
        transaction.update(resourceRef, {
            status: 'COMPLETED',
            updated_at: firestore_1.FieldValue.serverTimestamp(),
        });
    });
    return { success: true };
});
exports.recordEcoHandoverCompleted = (0, firestore_2.onDocumentUpdated)({ document: 'resources/{resourceId}', region: REGION, maxInstances: 10 }, async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before ||
        !after ||
        before.status === 'COMPLETED' ||
        !['COLLECTED', 'MATCHED'].includes(before.status) ||
        after.status !== 'COMPLETED' ||
        typeof after.provider_id !== 'string' ||
        typeof after.title !== 'string')
        return;
    const resourceId = event.params.resourceId;
    const [requests, matches] = await Promise.all([
        db.collection('resource_requests').where('resourceId', '==', resourceId).get(),
        db.collection(MATCHES).where('resourceId', '==', resourceId).get(),
    ]);
    const receiverId = requests.docs.find((snapshot) => snapshot.data().providerId === after.provider_id &&
        snapshot.data().status === 'ACCEPTED')?.data().receiverId ??
        matches.docs.find((snapshot) => snapshot.data().providerId === after.provider_id &&
            ['ACCEPTED', 'COMPLETED'].includes(snapshot.data().status))?.data().receiverId;
    if (typeof receiverId !== 'string' || receiverId === after.provider_id)
        return;
    const completedAt = firestore_1.Timestamp.fromDate(new Date(event.time));
    await Promise.all([
        recordEcoActivity({
            userId: after.provider_id,
            type: 'handover_completed',
            resourceId,
            resourceTitle: after.title,
            transactionId: resourceId,
            createdAt: completedAt,
        }),
        recordEcoActivity({
            userId: receiverId,
            type: 'handover_completed',
            resourceId,
            resourceTitle: after.title,
            transactionId: resourceId,
            createdAt: completedAt,
        }),
        awardEcoPoints({
            userId: after.provider_id,
            requiredRole: 'provider',
            eventId: `completed_exchange__${resourceId}`,
            points: gamificationRules_js_1.ECO_GAMIFICATION_RULES.points.completedExchangePerParticipant,
            reason: 'Completed a verified resource exchange (provider share).',
            occurredAt: completedAt,
        }),
        awardEcoPoints({
            userId: receiverId,
            requiredRole: 'receiver',
            eventId: `completed_exchange__${resourceId}`,
            points: gamificationRules_js_1.ECO_GAMIFICATION_RULES.points.completedExchangePerParticipant,
            reason: 'Completed a verified resource exchange (receiver share).',
            occurredAt: completedAt,
        }),
    ]);
});
exports.recordAcceptedRecoveryEvidence = (0, firestore_2.onDocumentUpdated)({ document: 'resources/{resourceId}', region: REGION, maxInstances: 10 }, async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before ||
        !after ||
        before.verification?.status === 'VERIFIED' ||
        after.verification?.status !== 'VERIFIED' ||
        after.verification?.verifiedBy !== after.provider_id ||
        !['CONFIRMED', 'CORRECTED'].includes(after.verification?.userDecision) ||
        !['AVAILABLE', 'MATCHED', 'PICKUP_REQUESTED'].includes(after.status) ||
        typeof after.provider_id !== 'string' ||
        typeof after.title !== 'string')
        return;
    const resourceId = event.params.resourceId;
    const verifiedAt = firestore_1.Timestamp.fromDate(new Date(event.time));
    await Promise.all([
        recordEcoActivity({
            userId: after.provider_id,
            type: 'recovery_evidence_accepted',
            resourceId,
            resourceTitle: after.title,
            transactionId: resourceId,
            createdAt: verifiedAt,
        }),
        awardEcoPoints({
            userId: after.provider_id,
            requiredRole: 'provider',
            eventId: `recovery_evidence__${resourceId}`,
            points: gamificationRules_js_1.ECO_GAMIFICATION_RULES.points.verifiedRecoveryEvidence,
            reason: 'Accepted AI-assisted resource review.',
            occurredAt: verifiedAt,
        }),
    ]);
});
exports.releaseCompletedMatchCapacity = (0, firestore_2.onDocumentUpdated)({ document: 'resources/{resourceId}', region: REGION, maxInstances: 10 }, async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after)
        return;
    const finalStatus = after.status === 'COMPLETED' && before.status !== 'COMPLETED'
        ? 'COMPLETED'
        : ['CANCELLED', 'EXPIRED'].includes(after.status) && before.status !== after.status
            ? 'CANCELLED'
            : null;
    if (!finalStatus)
        return;
    const resourceId = event.params.resourceId;
    const activeMatches = await db.collection(MATCHES)
        .where('resourceId', '==', resourceId)
        .where('status', 'in', finalStatus === 'COMPLETED' ? ['ACCEPTED'] : ['REQUESTED', 'ACCEPTED'])
        .limit(10)
        .get();
    for (const activeMatch of activeMatches.docs) {
        await db.runTransaction(async (transaction) => {
            const matchRef = activeMatch.ref;
            const current = await transaction.get(matchRef);
            const currentStatus = current.data()?.status;
            if (!current.exists ||
                !['REQUESTED', 'ACCEPTED'].includes(currentStatus) ||
                (finalStatus === 'COMPLETED' && currentStatus !== 'ACCEPTED'))
                return;
            const data = current.data();
            const prefsRef = db.collection(RECEIVER_PREFS).doc(data.receiverId);
            const lockRef = db.collection(MATCH_LOCKS).doc(resourceId);
            const [prefs, lock] = await Promise.all([
                transaction.get(prefsRef),
                transaction.get(lockRef),
            ]);
            const requested = normalizeQuantity(data.quantity, data.unit, prefs.data()?.capacityUnit);
            if (requested !== null && prefs.exists) {
                transaction.update(prefsRef, {
                    reservedCapacity: Math.max(0, (prefs.data()?.reservedCapacity ?? 0) - requested),
                    ...(finalStatus === 'COMPLETED'
                        ? {
                            completedHandovers: firestore_1.FieldValue.increment(1),
                            successfulHandovers: firestore_1.FieldValue.increment(1),
                        }
                        : {}),
                    updatedAt: firestore_1.FieldValue.serverTimestamp(),
                });
            }
            transaction.update(matchRef, {
                status: finalStatus,
                requestHistory: firestore_1.FieldValue.arrayUnion({
                    status: finalStatus,
                    actorId: data.providerId,
                    at: firestore_1.Timestamp.now(),
                }),
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            });
            if (lock.exists && lock.data()?.matchId === matchRef.id)
                transaction.delete(lockRef);
        });
    }
});
