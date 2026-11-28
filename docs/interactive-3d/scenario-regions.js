// Illustration extents for the gallery's known, synthetic single exercises.
// This gates training color only. Canonical contribution counts, roles and
// selection/history remain authoritative and are never divided among meshes.
const quads=['rectus_femoris','vastus_lateralis','vastus_medialis','vastus_intermedius'];
const erectors=['iliocostalis_lumborum','iliocostalis_thoracis','longissimus_thoracis','spinalis_thoracis','multifidus_lumborum'];
const core=['rectus_abdominis','transversus_abdominis'];
// Conservative grip and wrist-support illustration; no additional arm targets.
const grip=['flexor_carpi_radialis','palmaris_longus_muscle','humeral_head_of_flexor_carpi_ulnaris','ulnar_head_of_flexor_carpi_ulnaris','humero_ulnar_head_of_flexor_digitorum_superficialis','radial_head_of_flexor_digitorum_superficialis','flexor_digitorum_profundus','flexor_pollicis_longus','ulnar_head_of_extensor_carpi_ulnaris','humeral_head_of_extensor_carpi_ulnaris','extensor_carpi_radialis_longus','extensor_carpi_radialis_brevis'];
const groups={
 none:{},
 squat:{Quads:quads,Glutes:['gluteus_maximus'],Adductors:['adductor_magnus'],'Spinal erectors':erectors,Core:core},
 bench:{Chest:['pectoralis_major_clavicular','pectoralis_major_sternocostal','pectoralis_major_abdominal'],Shoulders:['deltoid_anterior'],Triceps:['triceps_long','triceps_lateral','triceps_medial']},
 row:{Back:['latissimus_dorsi','teres_major','trapezius_middle','trapezius_lower','rhomboid_major','rhomboid_minor'],Shoulders:['deltoid_posterior'],Biceps:['biceps_brachii_long','biceps_brachii_short','brachialis'],Forearms:[...grip,'brachioradialis_muscle'],'Spinal erectors':erectors,Core:core},
 shrug:{Back:['trapezius_upper'],Forearms:grip},
 hinge:{Hamstrings:['biceps_femoris_long','semitendinosus','semimembranosus'],Glutes:['gluteus_maximus'],Adductors:['adductor_magnus'],'Spinal erectors':erectors,Forearms:grip}
};
const examples=new Map(Object.entries(groups).map(([id,regions])=>[id,new Map(Object.entries(regions).map(([muscle,keys])=>[muscle,new Set(keys)]))]));

/**
 * Is this named source mesh included in a known exercise illustration?
 * Returns null for unknown/custom scenarios: no region extent can be inferred
 * from arbitrary canonical totals. A boolean never represents a muscle count.
 */
export function exampleRegionIncluded(scenarioId,meshKey,canonicalMuscle){
 const regions=examples.get(scenarioId==='rdl'?'hinge':scenarioId);
 if(!regions)return null;
 return regions.get(canonicalMuscle)?.has(meshKey)||false;
}

/** Renderer adapter. Unknown scenarios retain unrestricted canonical shading. */
export function exampleRegionFilter(scenarioId){
 return mesh=>exampleRegionIncluded(scenarioId,mesh?.anatomicalKey,mesh?.muscle)!==false;
}
