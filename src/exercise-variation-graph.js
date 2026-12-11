import {EXERCISES} from './exercises.js';

// These are relationships between existing catalog identities, not exercise definitions.
// A progression edge describes an optional change in demand, never a universal ranking.
const nodes = [
  ['gb-incline-pushup', 'push', ['stable-raised-surface'], 'Surface height changes the demand; height is not recorded by the set logger.'],
  ['gb-knee-pushup', 'push', [], 'Kneeling and incline setups differ; neither is a universal prerequisite for floor push-ups.'],
  ['pushup', 'push', [], 'Body mass, hand position and range affect demand; added load is not body mass.'],
  ['gb-decline-pushup', 'push', ['stable-foot-platform'], 'Foot height and shoulder tolerance matter; a decline is optional.'],
  ['gb-captains-knee-raise', 'core', ['captains-chair'], 'Forearm support changes the grip and shoulder demands compared with hanging.'],
  ['gb-hanging-knee-raise', 'core', ['pull-up-bar'], 'A comfortable stable hang and pelvic control need separate review.'],
  ['gb-hanging-leg-raise', 'core', ['pull-up-bar'], 'Longer leg leverage can increase demand; range, mobility and swinging matter.'],
  ['body-squat', 'squat', [], 'Stance, depth and balance affect demand; a loaded squat is optional.'],
  ['goblet', 'squat', [], 'External load and a new holding position require this exercise’s own starting baseline.'],
  ['gb-kb-goblet-squat', 'squat', [], 'A kettlebell is an alternative loading tool, not a higher achievement.'],
  ['squat', 'squat', ['squat-rack', 'safeties-or-spotter'], 'Bar placement, a safe rack and familiarity need review; load does not transfer from a goblet squat.'],
  ['gb-body-split-squat', 'split-squat', [], 'Balance and repetitions per side need consistent recording.'],
  ['db-split-squat', 'split-squat', [], 'Adding load changes balance and demand; begin with this exercise’s own baseline.'],
  ['gb-bulgarian-split-squat', 'split-squat', ['stable-foot-platform'], 'Rear-foot elevation changes balance and range requirements; it is not inherently better.'],
  ['pullup', 'pull', ['pull-up-bar'], 'Log added load only. Assistance is not recorded by this active logger.'],
  ['gb-chin-up', 'pull', ['underhand-pull-up-bar'], 'An underhand grip changes individual comfort and mechanics, not a universal difficulty level.'],
  ['gb-neutral-pullup', 'pull', ['parallel-pull-up-handles'], 'Parallel handles are an optional grip choice with a separate performance record.'],
  ['calf', 'calf', ['balance-support'], 'Record a consistent support and range; balance can change the task.'],
  ['gb-single-leg-calf', 'calf', ['balance-support'], 'Single-leg work changes balance and per-leg demand; review each side.'],
  ['gb-db-calf', 'calf', [], 'External load is an optional branch with a separate baseline.']
].map(([exerciseId, familyId, setup, considerations]) => ({exerciseId, familyId, setup, considerations}));

const links = [
  ['pushup-incline-floor', 'gb-incline-pushup', 'pushup', 'progression', 'Floor push-up', 'Consider a floor setup instead of raised hands, if it fits your goals and comfort.'],
  ['pushup-knee-floor', 'gb-knee-pushup', 'pushup', 'progression', 'Floor push-up', 'Consider a full-body support position; keep the new range and workload manageable.'],
  ['pushup-floor-decline', 'pushup', 'gb-decline-pushup', 'progression', 'Feet-elevated branch', 'A low foot platform may change the challenge and shoulder demands. It is optional.'],
  ['pushup-incline-knee', 'gb-incline-pushup', 'gb-knee-pushup', 'alternative', 'Kneeling alternative', 'Compare comfortable supported setups without treating either as a required stage.'],
  ['core-chair-hang', 'gb-captains-knee-raise', 'gb-hanging-knee-raise', 'alternative', 'Hanging alternative', 'Hanging adds grip and shoulder demands that forearm-supported repetitions cannot establish.'],
  ['core-knee-leg', 'gb-hanging-knee-raise', 'gb-hanging-leg-raise', 'progression', 'Longer-leg branch', 'Consider a longer-leg lever only through a range you can control without swinging.', 'intermediate'],
  ['squat-body-goblet', 'body-squat', 'goblet', 'progression', 'Dumbbell loading branch', 'Explore a manageable external load while keeping a comfortable squat setup.'],
  ['squat-body-kettlebell', 'body-squat', 'gb-kb-goblet-squat', 'progression', 'Kettlebell loading branch', 'A kettlebell offers another external-load pathway; start with its own baseline.'],
  ['squat-goblet-barbell', 'goblet', 'squat', 'alternative', 'Barbell alternative', 'A barbell is another loading setup; successful goblet sets do not establish barbell technique.'],
  ['squat-goblet-kettlebell', 'goblet', 'gb-kb-goblet-squat', 'alternative', 'Kettlebell alternative', 'Choose the implement that suits your equipment, goals and comfort.'],
  ['split-body-dumbbell', 'gb-body-split-squat', 'db-split-squat', 'progression', 'Loaded split-squat branch', 'Consider manageable external load while retaining stable, comfortable per-side repetitions.'],
  ['split-dumbbell-elevated', 'db-split-squat', 'gb-bulgarian-split-squat', 'progression', 'Rear-foot-elevated branch', 'Review the elevated setup and balance demands before trying a new baseline.'],
  ['pullup-chin', 'pullup', 'gb-chin-up', 'alternative', 'Underhand-grip branch', 'A chin-up is an optional grip pathway, not proof of a higher or lower level.'],
  ['pullup-neutral', 'pullup', 'gb-neutral-pullup', 'alternative', 'Neutral-grip branch', 'Parallel handles are another pathway when available and comfortable.'],
  ['calf-single-leg', 'calf', 'gb-single-leg-calf', 'progression', 'Single-leg branch', 'Consider supported single-leg repetitions if balance and each side’s comfort allow.'],
  ['calf-dumbbell', 'calf', 'gb-db-calf', 'progression', 'External-load branch', 'Consider a manageable external load rather than changing to single-leg work.']
].map(([id, from, to, kind, label, rationale, minimumExperience = 'beginner']) => ({
  id, from, to, kind, label, rationale, minimumExperience,
  prerequisites: ['current-comfort', 'controlled-repetitions', 'comfortable-range', 'comparable-setup', 'reviewed-target', 'available-equipment']
}));

const reverse = links.map(edge => ({
  ...edge, id: edge.id + '-reverse', from: edge.to, to: edge.from,
  kind: edge.kind === 'progression' ? 'regression' : 'alternative',
  label: edge.kind === 'progression' ? 'Optional simpler setup' : 'Alternative setup',
  rationale: edge.kind === 'progression'
    ? 'An optional simpler setup can suit today’s goals, fatigue or equipment. Choosing it is not a failure and does not alter your records.'
    : 'Review this related setup on its own merits; neither variation is universally better.',
  minimumExperience: 'beginner'
}));

function freeze(value) {
  Object.values(value).forEach(child => { if (child && typeof child === 'object') freeze(child); });
  return Object.freeze(value);
}

export const VARIATION_GRAPH = freeze({version: 1, nodes, edges: [...links, ...reverse]});
const stock = new Map(EXERCISES.map(exercise => [exercise.id, exercise]));
const graphNodes = new Map(nodes.map(node => [node.exerciseId, node]));
for (const node of nodes) if (!stock.has(node.exerciseId)) throw Error('Variation graph refers to an inactive stock exercise: ' + node.exerciseId);

// Legacy custom IDs can shadow expanded stock IDs. Never attach stock assumptions to them.
export function variationNode(state, exerciseId) {
  if ((state?.customExercises || []).some(exercise => exercise.id === exerciseId)) return null;
  const node = graphNodes.get(exerciseId), exercise = stock.get(exerciseId);
  return node && exercise ? {
    ...node, setup: [...node.setup], name: exercise.name, equipment: exercise.equipment,
    pattern: exercise.pattern, muscle: exercise.muscle, secondary: [...exercise.secondary],
    difficulty: exercise.difficulty, loadKind: exercise.loadKind
  } : null;
}

export function variationRelations(state, exerciseId) {
  if (!variationNode(state, exerciseId)) return [];
  return VARIATION_GRAPH.edges.filter(edge => edge.from === exerciseId && variationNode(state, edge.to))
    .map(edge => ({...edge, prerequisites: [...edge.prerequisites], target: variationNode(state, edge.to)}));
}
