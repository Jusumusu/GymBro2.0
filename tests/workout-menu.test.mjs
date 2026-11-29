import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WORKOUT_MENU_ACTIONS,workoutToolbar} from '../src/workout-menu.js';

const actions=html=>[...html.matchAll(/data-workout-menu-item data-action="([^"]+)"/g)].map(match=>match[1]);
test('normal workout menu retains all eight existing handlers once and keeps Focus visible',()=>{
 const state=Object.freeze({draft:Object.freeze({id:'draft'})}),html=workoutToolbar(state);
 assert.deepEqual(actions(html),['time-dialog','rest-settings','pick-exercise','session-details','recovery-dialog','plates-dialog','discard','finish']);
 assert.match(html,/data-action="focus-enter" aria-pressed="false">Focus Mode/);
 assert.match(html,/aria-haspopup="menu" aria-expanded="false" aria-controls="workout-options-session"/);
 assert.equal((html.match(/<i><\/i>/g)||[]).length,3);
 assert.equal(WORKOUT_MENU_ACTIONS.length,8);
});
test('Focus adds the existing skip and full-workout handlers with escaped exercise identity',()=>{
 const state={draft:{id:'draft',editingId:'saved'}},before=structuredClone(state),html=workoutToolbar(state,{focus:true,exerciseId:'exercise"<&'});
 assert.deepEqual(actions(html),[...WORKOUT_MENU_ACTIONS.map(item=>item.action),'focus-skip','focus-exit']);
 assert.match(html,/data-action="focus-skip" data-id="exercise&quot;&lt;&amp;"/);
 assert.match(html,/data-action="focus-exit" aria-pressed="true">Focus on/);
 assert.match(html,/data-action="finish"[^>]*><span[^>]*>✓<\/span><span>Save changes/);
 assert.deepEqual(state,before);
});
test('empty workouts keep utilities but do not invent a skip target',()=>{
 assert.equal(workoutToolbar({}), '');
 assert.equal(actions(workoutToolbar({draft:{}},{focus:true})).includes('focus-skip'),false);
 assert.equal(actions(workoutToolbar({draft:{}},{focus:true})).length,9);
});
