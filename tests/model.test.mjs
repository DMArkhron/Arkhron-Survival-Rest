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
import {INTOX_CAP,intoxAfter,PROVISIONS,catalogData} from "../scripts/model.mjs";
import {existsSync} from "node:fs";
test("intoxication recovers before drinking and is capped",()=>{
  assert.equal(intoxAfter(3,2,2),3);
  assert.equal(intoxAfter(1,0,2),0);
  assert.equal(intoxAfter(19,3,0),INTOX_CAP);
  assert.equal(intoxAfter(undefined,0,0),0);
});
test("catalog contains distinct food, water and alcoholic provisions",()=>{
  assert.equal(new Set(PROVISIONS.map(p=>p[0])).size,19);
  assert.deepEqual(PROVISIONS.filter(p=>p[2]==="alcohol").map(p=>p[4]),[2,4,6,8,10]);
  assert.deepEqual(PROVISIONS.filter(p=>p[2]==="alcohol").map(p=>p[3]),[1,2,3,4,5]);
  assert.equal(PROVISIONS.filter(p=>p[2]!=="alcohol").every(p=>p[4]===0),true);
  assert.equal(calculateRest({stress:5,food:true,water:true,bonusRelief:2}).after,2);
});
test("every catalog item has a distinct bundled icon and price",()=>{
  for(const [id] of PROVISIONS){const d=catalogData(id);assert.ok(existsSync(new URL("../assets/"+id+".svg",import.meta.url)));assert.ok(d.price.value>0);assert.ok(d.weight.value>0);assert.equal(d.weight.units,"lb");assert.ok(d.img.endsWith(id+".svg"));}
});
test("PHB 2024 official prices and weights are distinguished from estimates",()=>{
  assert.deepEqual(catalogData("fine-wine").price,{value:10,denomination:"gp"});
  assert.equal(catalogData("ration").weight.value,2);
  assert.equal(catalogData("waterskin").weight.value,5);
  assert.equal(catalogData("waterskin").provision.officialWeight,true);
  assert.equal(catalogData("bread").provision.officialWeight,false);
  assert.equal(PROVISIONS.filter(p=>p[0].startsWith("meal-")).length,6);
});
