import {test} from "node:test";
import assert from "node:assert/strict";
import {calculateRest,planConsumption,mergeItemUpdates} from "../scripts/model.mjs";
test("safe supplied camp reduces stress; danger and deprivation increase it",()=>{
 assert.equal(calculateRest({stress:4,food:true,water:true}).after,3);
 assert.equal(calculateRest({stress:4,environment:"hostile"}).after,8);
});
test("exemptions and caps respected",()=>{
 assert.equal(calculateRest({stress:1,foodExempt:true,waterExempt:true}).after,0);
 assert.equal(calculateRest({stress:12,environment:"hostile"}).after,12);
 assert.equal(calculateRest({stress:2,track:false,environment:"hostile"}).after,2);
});
test("only positive threshold crossings grant exhaustion",()=>{
 assert.equal(calculateRest({stress:1,food:false,water:true,threshold:2}).exhaustionGain,1);
 assert.equal(calculateRest({stress:4,food:true,water:true,threshold:2}).exhaustionGain,0);
});
test("same item used for food and water consumes two units",()=>{
 assert.deepEqual(planConsumption(["a","a"],[{id:"a",quantity:2}]),{ok:true,updates:[{_id:"a","system.quantity":0}]});
 assert.equal(planConsumption(["a","a"],[{id:"a",quantity:1}]).ok,false);
 assert.deepEqual(planConsumption(["none","supplied"],[]),{ok:true,updates:[]});
});
test("native item updates merge without overwriting conflicting quantities",()=>{
 assert.deepEqual(mergeItemUpdates([{_id:"a","system.uses.spent":0}],[{_id:"a","system.quantity":2}]),[{_id:"a","system.uses.spent":0,"system.quantity":2}]);
 assert.equal(mergeItemUpdates([{_id:"a",system:{quantity:3}}],[{_id:"a","system.quantity":2}]),null);
});
