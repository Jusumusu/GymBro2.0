// Shared, production-tested anatomy runtime. Review-only original geometry remains separate.
export * from '../../src/anatomy-3d-model.js';
export {buildOriginalAnatomyModel} from './procedural-model.js';
export const MODEL_ASSET_URL=new URL('./assets/anatomy-male.glb',import.meta.url);
import {buildAnatomyModel as buildModel} from '../../src/anatomy-3d-model.js';
export const buildAnatomyModel=options=>buildModel({...options,assetURL:MODEL_ASSET_URL});
export const createAnatomyModel=buildAnatomyModel;
