import {test} from "node:test";
import assert from "node:assert/strict";
import {stageEffects} from "../scripts/stages.mjs";
test("stress stages replace one another rather than stack",()=>{
  assert.deepEqual(stageEffects(3,0),[]);
  assert.deepEqual(stageEffects(4,0).map(s=>s.id),["stress-4"]);
  assert.deepEqual(stageEffects(8,0).map(s=>s.id),["stress-8"]);
  const [collapse]=stageEffects(12,0);
  assert.equal(collapse.id,"stress-12");
  assert.equal(collapse.changes.length,6);
  assert.ok(collapse.changes.every(c=>c.value==="-3"));
});
test("intoxication stages accumulate and reverse on reduction",()=>{
  assert.deepEqual(stageEffects(0,12).map(s=>s.id),["intox-4","intox-8","intox-12"]);
  assert.deepEqual(stageEffects(0,11).map(s=>s.id),["intox-4","intox-8"]);
  const max=stageEffects(0,20);
  assert.equal(max.length,5);
  assert.ok(max[3].statuses.includes("poisoned"));
  assert.ok(max[4].statuses.includes("unconscious"));
  assert.equal(max[2].changes[0].key,"system.abilities.dex.check.roll.mode");
});
test("the GM can disable either subsystem independently",()=>{
  assert.deepEqual(stageEffects(12,20,{stressEnabled:false,intoxEnabled:false}),[]);
  assert.equal(stageEffects(12,20,{intoxEnabled:false}).length,1);
  assert.equal(stageEffects(12,20,{stressEnabled:false}).length,5);
});
