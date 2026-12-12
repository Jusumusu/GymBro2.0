import {calendarDate} from './calendar.js';
import {equipmentAvailable} from './exercise-equipment.js';
import {validateState} from './model.js';
import {variationProgressionDefaults} from './smart-preferences.js';
import {variationNode, variationRelations} from './exercise-variation-graph.js';

export const VARIATION_EVIDENCE_RULES = Object.freeze({sessions: 3, windowDays: 42, maximumGapDays: 20, minimumRir: 2});
const DAY = 86400000;
const experience = ['beginner', 'intermediate', 'experienced'];
const negativeFeedback = new Set(['difficult', 'equipment-uncomfortable', 'equipment-unavailable', 'technique', 'discomfort']);

export function variationPreferences(state) {
  const defaults = variationProgressionDefaults(), saved = state?.upgrade?.variationProgression;
  if (!saved || saved.version !== 1) return defaults;
  return {
    ...defaults, enabled: saved.enabled === true,
    exercises: {...saved.exercises}, pathways: {...saved.pathways},
    dismissals: (saved.dismissals || []).map(item => ({...item}))
  };
}

function onDate(now) {
  if (typeof now === 'string') { calendarDate(now); return now; }
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw Error('Choose a valid recommendation date.');
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
const age = (on, before) => (calendarDate(on) - calendarDate(before)) / DAY;
const validPrescription = p => p && ['sets', 'min', 'max'].every(key => Number.isInteger(p[key])) && p.sets >= 1 && p.sets <= 12 && p.min >= 1 && p.max >= p.min && p.max <= 100 &&
  (p.repTargets === undefined || Array.isArray(p.repTargets) && p.repTargets.length <= p.sets && p.repTargets.every(n => Number.isInteger(n) && n >= 1 && n <= 100));
const sameTargets = (a, b) => a.sets === b.sets && a.min === b.min && a.max === b.max && JSON.stringify(a.repTargets || []) === JSON.stringify(b.repTargets || []);

// Repeated exercise blocks and multiple workouts on one day are not extra evidence.
// Conflicting duplicate session IDs are discarded instead of depending on input order.
function exposures(state, exerciseId, on, cutoffAt) {
  const sessions = new Map(), conflicts = new Set();
  for (const session of state.sessions || []) {
    if (sessions.has(session.id) && JSON.stringify(sessions.get(session.id)) !== JSON.stringify(session)) conflicts.add(session.id);
    else sessions.set(session.id, session);
  }
  const byDate = new Map();
  for (const session of [...sessions.values()].sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt || a.id.localeCompare(b.id))) {
    if (conflicts.has(session.id) || session.id === state.draft?.editingId || session.date > on ||
        !Number.isFinite(session.finishedAt) || session.finishedAt < session.startedAt || session.finishedAt > cutoffAt ||
        session.timeAdaptation?.intentional || session.blockContext?.target?.lighter || age(on, session.date) > VARIATION_EVIDENCE_RULES.windowDays) continue;
    const blocks = session.exercises.filter(e => e.exerciseId === exerciseId);
    if (!blocks.length) continue;
    byDate.set(session.date, {
      id: session.id, date: session.date, readiness: session.readiness, prescriptions: blocks,
      sets: blocks.flatMap(e => e.entries.filter(set => set.type === 'working' || set.type === 'failure'))
    });
  }
  return [...byDate.values()];
}

function latestFeedback(state, exerciseId, on) {
  return (state.upgrade?.advanced?.feedback || []).filter(item => item.exerciseId === exerciseId && item.date <= on && age(on, item.date) <= 42)
    .slice().sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt || b.at - a.at || a.id.localeCompare(b.id))[0];
}

function availability(state, node, review) {
  if ((state.profile?.excluded || []).includes(node.exerciseId)) return {status: 'excluded', reason: 'This exercise is excluded in your training profile.'};
  if (!Array.isArray(state.profile?.equipment)) return {status: 'unknown-equipment', reason: 'Record your available equipment before considering this setup.'};
  if (!equipmentAvailable(node, state.profile.equipment)) return {status: 'unavailable', reason: 'This variation needs equipment outside your saved equipment selection.'};
  const missing = node.setup.filter(key => !Array.isArray(review?.availableSetup) || !review.availableSetup.includes(key));
  if (missing.length) return {status: 'review-setup', reason: 'Confirm this specific setup is available: ' + missing.join(', ') + '.', missing};
  return {status: 'available', reason: 'Saved equipment and the explicitly reviewed setup are available.'};
}

/** Pure optional coaching. No score, load conversion, exercise replacement or state writes. */
export function recommendVariation({state, exerciseId, prescription, now = new Date(), review = null, readiness = null, targetRir = null}) {
  const on = onDate(now), preferences = variationPreferences(state), node = variationNode(state, exerciseId);
  const [year, month, day] = on.split('-').map(Number);
  const cutoffAt = now instanceof Date ? now.getTime() : new Date(year, month - 1, day + 1).getTime() - 1;
  const finish = (status, reason, extra = {}) => ({
    status, exerciseId, reason, suggestions: [], alternatives: [], regressions: [], evidence: {requiredSessions: 3, comparableSessions: 0, dates: []},
    confidence: 'insufficient', changesPlan: false, ...extra
  });
  if (!preferences.enabled || Object.hasOwn(preferences.exercises, exerciseId) && preferences.exercises[exerciseId] !== true)
    return finish('disabled', 'Exercise variation suggestions are off. Existing load, rep and RIR progression continues unchanged.');
  if (!node) return finish('unsupported', 'This exercise has no verified stock variation relationships. Its own training history remains separate.');

  const currentReview = review?.date === on && review.exerciseId === exerciseId ? review : null;
  const relations = variationRelations(state, exerciseId);
  const describe = edge => ({...edge, availability: availability(state, edge.target, currentReview)});
  const context = {
    alternatives: relations.filter(edge => edge.kind === 'alternative').map(describe),
    regressions: relations.filter(edge => edge.kind === 'regression').map(describe)
  };
  const result = (status, reason, extra = {}) => finish(status, reason, {...context, ...extra});
  const harder = relations.filter(edge => edge.kind === 'progression');
  if (!harder.length) return result('no-progression', 'There is no verified harder-variation recommendation here. Explore optional related setups or continue this exercise’s existing load and rep progression.');
  if (!validPrescription(prescription) || prescription.exerciseId !== undefined && prescription.exerciseId !== exerciseId)
    return result('insufficient-data', 'Review the current set and repetition prescription before comparing performance.');
  if ((state.profile?.excluded || []).includes(exerciseId)) return result('review', 'This exercise is excluded in your profile. Review a comfortable alternative; no harder variation is suggested.');
  if (!experience.includes(state.profile?.experience)) return result('insufficient-data', 'Record your training experience before considering a new variation.');
  if (readiness !== null && (!Number.isFinite(readiness) || readiness < 1 || readiness > 5)) throw Error('Readiness must be between 1 and 5.');
  if (targetRir !== null && (!Number.isFinite(targetRir) || targetRir < 0 || targetRir > 10)) throw Error('Target RIR must be between 0 and 10.');
  if (readiness !== null && readiness <= 2) return result('review', 'Your current readiness suggests reviewing today’s workload before trying a harder variation.');
  const blockTarget = state.draft?.exercises?.some(e => e.exerciseId === exerciseId) ? state.draft.blockContext?.target : null;
  if (state.draft?.exercises?.some(e => e.exerciseId === exerciseId) && state.draft.timeAdaptation?.intentional)
    return result('continue', 'Keep today’s intentionally shortened workout. Review optional variation choices separately from this planned workload.');
  if (blockTarget?.lighter || blockTarget?.loadFactor !== undefined && blockTarget.loadFactor !== 1)
    return result('continue', 'Keep the active training block’s planned lighter or reference-load session. Revisit variation choices after the block target.');
  const feedback = latestFeedback(state, exerciseId, on);
  if (negativeFeedback.has(feedback?.category)) return result('review', 'Recent exercise feedback needs review before a harder variation. Choose a comfortable setup; choosing an easier variation is not a failure.');
  if (currentReview?.comfort === 'discomfort' || currentReview?.control === 'needs-attention' || currentReview?.rangeOfMotion === 'uncomfortable')
    return result('review', 'Do not progress through discomfort or an uncontrolled range. Stop or review the exercise and choose a comfortable option when appropriate.');

  const history = exposures(state, exerciseId, on, cutoffAt), recent = history.slice(-3);
  const comparable = recent.filter(item => item.prescriptions.every(p => validPrescription(p) && sameTargets(p, prescription)) && item.sets.length === prescription.sets);
  const evidence = {requiredSessions: 3, comparableSessions: comparable.length, dates: comparable.map(item => item.date)};
  const withEvidence = (status, reason, extra = {}) => result(status, reason, {evidence, ...extra});
  if (recent.length < 3 || comparable.length < 3)
    return withEvidence('insufficient-data', 'Log three recent sessions on separate dates with the same targets and complete working-set count. One successful set or session is not enough.');
  if (age(on, recent.at(-1).date) > VARIATION_EVIDENCE_RULES.maximumGapDays)
    return withEvidence('review', 'The latest comparable session was at least three weeks ago. Re-establish a comfortable baseline before considering a harder variation.');
  if (recent.at(-1).readiness !== null && recent.at(-1).readiness <= 2)
    return withEvidence('review', 'The latest session recorded low readiness. Review current recovery before considering a harder variation.');
  const sets = recent.flatMap(item => item.sets), baseline = sets[0]?.kg;
  const completed = sets.every(set => set.done === true && !set.skipped && !set.deferred && !set.deferredForTime && set.type === 'working' &&
    Number.isFinite(set.kg) && set.kg >= 0 && set.kg <= 1000 && Number.isInteger(set.reps) && set.reps >= 1 && set.reps <= 200);
  if (!completed) return withEvidence('continue', 'Repeat complete working sets at a comfortable workload. Skipped, deferred, failure and unfinished sets do not establish variation readiness.');
  if (sets.some(set => Math.abs(set.kg - baseline) >= .001))
    return withEvidence('insufficient-data', 'Recent working loads differ. Build repeated comparable performance at a consistent recorded load before considering a variation change.');
  if (sets.some(set => set.rir === null || !Number.isFinite(set.rir)))
    return withEvidence('insufficient-data', 'RIR was not recorded for all comparable sets. It remains optional for normal progression; effort is too uncertain for a harder-variation suggestion.');
  const minimumRir = Math.max(2, targetRir ?? blockTarget?.rir ?? 2);
  if (sets.some(set => set.rir < minimumRir || set.rir > 10))
    return withEvidence('continue', `Keep building comparable repetitions before a variation change. The conservative variation check requires at least ${minimumRir} reported reps in reserve on each working set.`);
  if (recent.some(item => item.sets.some((set, index) => set.reps < Math.max(prescription.max, prescription.repTargets?.[index] || 0))))
    return withEvidence('continue', 'Your current variation is still building repetitions. Reach the reviewed rep ceiling across all working sets in repeated comparable sessions before considering a different variation.');
  if (!currentReview || currentReview.comfort !== 'comfortable' || currentReview.control !== 'controlled' || currentReview.rangeOfMotion !== 'comfortable')
    return withEvidence('review', 'Repeated performance is recorded. Confirm today’s comfort, controlled repetitions and comfortable range; the set logger cannot infer those from reps or RIR.');
  if (currentReview.comparableSetup !== true)
    return withEvidence('review', 'Confirm the recent sessions used a comparable setup and range. Matching recorded load and reps cannot establish surface height, support or range.');
  if (state.profile.restrictions?.trim() && currentReview.restrictionsReviewed !== true)
    return withEvidence('review', 'Review your recorded restrictions against this pathway before considering a new variation.');
  const sourceAvailability = availability(state, node, currentReview);
  if (sourceAvailability.status !== 'available') return withEvidence('review', sourceAvailability.reason);

  const preferred = preferences.pathways[exerciseId];
  if (preferred && !relations.some(edge => edge.id === preferred)) return withEvidence('review', 'Your saved pathway is no longer a verified relationship. Review the available pathways before choosing.');
  if (preferred && !harder.some(edge => edge.id === preferred)) return withEvidence('no-progression', 'Your preferred pathway is an optional alternative or simpler setup. Review it directly; no harder variation is suggested.');
  const candidates = harder.filter(edge => !preferred || edge.id === preferred).map(edge => {
    const choice = describe(edge), dismissed = preferences.dismissals.some(item => item.id === edge.id && (item.until === null || item.until >= on));
    if (dismissed) return {...choice, status: 'dismissed', reason: 'This suggestion is dismissed or postponed.'};
    if (choice.availability.status !== 'available') return {...choice, status: 'review', reason: choice.availability.reason};
    if (experience.indexOf(state.profile.experience) < experience.indexOf(edge.minimumExperience))
      return {...choice, status: 'review', reason: 'This pathway has additional skill demands. Review your experience and setup before trying it.'};
    if (negativeFeedback.has(latestFeedback(state, edge.to, on)?.category))
      return {...choice, status: 'review', reason: 'Recent feedback for the target variation needs review first.'};
    if (!Array.isArray(currentReview.reviewedExerciseIds) || !currentReview.reviewedExerciseIds.includes(edge.to))
      return {...choice, status: 'review', reason: 'Review the target exercise’s setup and a manageable starting baseline first.'};
    return {...choice, status: 'consider', reason: `Three recent comparable sessions completed every target working set at the rep ceiling with at least ${minimumRir} recorded RIR. ${edge.rationale} Use the new variation’s own baseline.`};
  });
  const suggestions = candidates.filter(edge => edge.status === 'consider');
  if (suggestions.length) return withEvidence('consider', 'You may consider an optional variation. Choose either the existing load/rep progression or a new variation with its own manageable baseline; do not assume both increases together.', {suggestions, candidates, confidence: 'limited'});
  if (candidates.every(edge => edge.status === 'dismissed')) return withEvidence('dismissed', 'Your variation suggestions are dismissed or postponed. Existing progression remains available.', {candidates});
  return withEvidence('review', 'Performance evidence is present. Review equipment, experience and the target setup before considering a variation.', {candidates});
}

/** Return a new state only after a caller has explicitly confirmed the exact plan row. */
export function replacePlanVariation(state, {planId, exerciseIndex, fromExerciseId, toExerciseId, prescription, confirmed} = {}) {
  if (confirmed !== true) throw Error('Explicit confirmation is required before replacing a plan exercise.');
  const plan = state.plans.find(item => item.id === planId);
  if (!plan || !Number.isInteger(exerciseIndex) || exerciseIndex < 0 || exerciseIndex >= plan.exercises.length) throw Error('Choose an existing plan exercise.');
  const previous = plan.exercises[exerciseIndex];
  if (previous.exerciseId !== fromExerciseId) throw Error('The plan exercise changed. Review the replacement again.');
  if (!variationRelations(state, fromExerciseId).some(edge => edge.to === toExerciseId)) throw Error('Choose a verified variation relationship.');
  if (!validPrescription(prescription)) throw Error('Review the new variation’s set and repetition prescription before confirming.');
  if (prescription.exerciseId !== undefined && prescription.exerciseId !== toExerciseId) throw Error('The reviewed prescription refers to another exercise.');
  const replacement = {exerciseId: toExerciseId, sets: prescription.sets, min: prescription.min, max: prescription.max};
  // Preserve generic scheduling choices, but never carry source-specific loads or rep targets.
  for (const key of ['warmups', 'restSeconds', 'group', 'strategy']) if (prescription[key] !== undefined || previous[key] !== undefined)
    replacement[key] = structuredClone(prescription[key] ?? previous[key]);
  if (prescription.repTargets !== undefined) replacement.repTargets = [...prescription.repTargets];
  const next = {...state, plans: state.plans.map(item => item.id === planId ? {...item, exercises: item.exercises.map((row, index) => index === exerciseIndex ? replacement : row)} : item)};
  validateState(next);
  return next;
}
