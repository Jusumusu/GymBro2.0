import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatChartNumber} from '../src/chart-format.js';
import {inspectionModel,inspectionFigure,pointValue} from '../src/chart-inspection.js';
import {chart} from '../src/ui.js';

test('chart presentation rounds at most one decimal without forcing whole-number zeros',()=>{
 for(const [value,label] of [[75.324,'75.3'],[80,'80'],[12.69,'12.7'],[100.999,'101'],[42,'42'],[-42.126,'-42.1'],[-0,'0']])assert.equal(formatChartNumber(value,'en-US'),label);
 assert.equal(formatChartNumber(NaN),'—');assert.equal(formatChartNumber(Infinity),'—');
});
test('chart formatting respects locale and preserves a visible nonzero small-value indication',()=>{
 assert.equal(formatChartNumber(1234.56,'de-DE'),'1.234,6');
 assert.equal(formatChartNumber(.003,'en-US'),'<0.1');assert.equal(formatChartNumber(-.003,'en-US'),'>-0.1');
 assert.equal(formatChartNumber(.003,'de-DE'),'<0,1');assert.equal(formatChartNumber(0,'de-DE'),'0');
});
test('shared graph text is rounded while records, data payloads, ranges and geometry remain precise',()=>{
 const input=[{date:'2026-11-01',value:75.324},{date:'2026-11-07',value:80.001}],snapshot=structuredClone(input),model=inspectionModel(input,{unit:'kg'});
 for(const render of [chart,inspectionFigure]){
  const html=render(input,{label:'Recorded body weight',unit:'kg'});
  assert.match(html,/80 kg/);assert.ok(!html.includes('80.001 kg'));assert.match(html,/"value":75\.324/);assert.match(html,/"value":80\.001/);
 }
 assert.deepEqual(input,snapshot);assert.equal(model.records[0].value,75.324);assert.equal(model.records[1].value,80.001);assert.equal(model.min,75.324);assert.equal(model.max,80.001);
 assert.equal(pointValue(75.324,'kg'),'75.3 kg');
});
