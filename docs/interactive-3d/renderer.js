// Review scenarios adapt the shared application renderer without journal access.
export * from '../../src/anatomy-3d-renderer.js';
import {createAnatomyViewer as createViewer} from '../../src/anatomy-3d-renderer.js';
import {buildAnatomyModel,buildOriginalAnatomyModel} from './model.js';
import {anatomyScenario} from './scenarios.js';
import {exampleRegionFilter} from './scenario-regions.js';
export const scenarioContributions=key=>anatomyScenario(key==='rdl'?'hinge':key).counts;
export function createAnatomyViewer(container,options={}){return createViewer(container,{scenario:'squat',loadModel:buildAnatomyModel,resolveScenario:scenarioContributions,resolveRegionFilter:exampleRegionFilter,buildFallbackModel:buildOriginalAnatomyModel,...options});}
