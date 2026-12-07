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
import {INTOX_CAP,intoxAfter,PROVISIONS,catalogData,CANTEEN_CAP,canFillCanteen,stageMarks,stageName,stageIndex,INTOX_RECOVERY} from "../scripts/model.mjs";
import {existsSync} from "node:fs";
test("intoxication recovers before drinking and is capped",()=>{
  assert.equal(intoxAfter(3,2,2),3);
  assert.equal(intoxAfter(1,0,2),0);
  assert.equal(intoxAfter(19,3,0),INTOX_CAP);
  assert.equal(intoxAfter(undefined,0,0),0);
});
test("catalog contains distinct food, water and alcoholic provisions",()=>{
  assert.equal(new Set(PROVISIONS.map(p=>p[0])).size,29);
  assert.deepEqual(PROVISIONS.filter(p=>p[2]==="alcohol").map(p=>p[4]),[1,2,3,4,5,4,6,3,3,7]);
  assert.deepEqual(PROVISIONS.filter(p=>p[2]==="alcohol").map(p=>p[3]),[1,2,3,4,5,4,5,2,3,6]);
  assert.equal(PROVISIONS.filter(p=>p[2]!=="alcohol").every(p=>p[4]===0),true);
  assert.equal(calculateRest({stress:5,food:true,water:true,bonusRelief:2}).after,2);
});
test("stage boundaries and recovery",()=>{
  assert.deepEqual([0,3,4,7,8,11,12,16,20].map(n=>stageIndex("stress",n)),[0,0,1,1,2,2,3,3,3]);
  assert.deepEqual([0,4,8,12,16,20].map(n=>stageIndex("intoxication",n)),[0,1,2,3,4,5]);
  assert.deepEqual(stageMarks(12),[4,8]);assert.deepEqual(stageMarks(20),[4,8,12,16]);
  assert.equal(stageName("stress",12),"Colapso");assert.equal(stageName("intoxication",19),"Intoxicado");
  assert.equal(intoxAfter(8,0,INTOX_RECOVERY.short),5);
  assert.equal(intoxAfter(20,0,INTOX_RECOVERY.long),11);
});
test("every catalog item has a distinct bundled icon and price",()=>{
  for(const [id] of PROVISIONS){const d=catalogData(id);assert.ok(existsSync(new URL("../assets/"+id+".webp",import.meta.url)));assert.ok(d.price.value>0);assert.ok(d.weight.value>0);assert.equal(d.weight.units,"lb");assert.ok(d.img.endsWith(id+".webp"));}
});
test("canteen accepts up to four beverage portions only",()=>{
  assert.equal(CANTEEN_CAP,4);
  assert.equal(canFillCanteen(2,2,"water","water"),true);
  assert.equal(canFillCanteen(3,2,"alcohol","wine"),false);
  assert.equal(canFillCanteen(0,1,"food","bread"),false);
  assert.equal(canFillCanteen(0,1,"water","waterskin"),false);
});
test("five exotic foods provide a distinct skill bonus",()=>{
  const foods=PROVISIONS.map(p=>catalogData(p[0]).provision).filter(p=>p.skill);
  assert.equal(foods.length,5);assert.equal(new Set(foods.map(p=>p.skill)).size,5);
  assert.ok(foods.every(p=>p.bonus===2&&p.kind==="food"));
});
test("PHB 2024 official prices and weights are distinguished from estimates",()=>{
  assert.deepEqual(catalogData("fine-wine").price,{value:10,denomination:"gp"});
  assert.equal(catalogData("ration").weight.value,2);
  assert.equal(catalogData("waterskin").weight.value,5);
  assert.equal(catalogData("waterskin").provision.officialWeight,true);
  assert.equal(catalogData("bread").provision.officialWeight,false);
  assert.equal(PROVISIONS.filter(p=>p[0].startsWith("meal-")).length,6);
});
