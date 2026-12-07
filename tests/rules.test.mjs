import {test} from "node:test";
import assert from "node:assert/strict";
import {restRuleState,nutritionOutcome} from "../scripts/model.mjs";
import {RULE_GUIDES,guideHTML} from "../scripts/guides.mjs";
import {SETTINGS_GROUPS,settingHint} from "../scripts/settings.mjs";
import {LANGUAGES} from "../scripts/i18n.mjs";
test("all eight independent rule combinations are respected during long rests",()=>{
 for(let i=0;i<8;i++){const nutritionEnabled=!!(i&1),stressEnabled=!!(i&2),intoxEnabled=!!(i&4);
 assert.deepEqual(restRuleState("long",{nutritionEnabled,stressEnabled,intoxEnabled}),{needs:nutritionEnabled,track:stressEnabled,alcohol:intoxEnabled});}
 assert.deepEqual(restRuleState("short",{shortSupplies:false,stressShort:true}),{needs:false,track:true,alcohol:true});
});
test("nutrition record and optional exhaustion are independent of other mechanics",()=>{
 assert.deepEqual(nutritionOutcome(3,false,false),{missed:4,food:false,water:false,gain:0,blocksRecovery:false});
 assert.deepEqual(nutritionOutcome(4,false,false,{automatic:true}),{missed:5,food:false,water:false,gain:2,blocksRecovery:true});
 assert.deepEqual(nutritionOutcome(5,true,true,{automatic:true}),{missed:0,food:true,water:true,gain:0,blocksRecovery:false});
 assert.equal(nutritionOutcome(4,false,false,{daily:false,automatic:true}).gain,0);
});
test("all seven guides and settings hints are localized",()=>{
 assert.deepEqual(Object.keys(RULE_GUIDES),Object.keys(LANGUAGES));
 for(const lang of Object.keys(LANGUAGES)){assert.equal(RULE_GUIDES[lang].sections.length,5);assert.match(guideHTML(lang),/<h2>/);for(const g of SETTINGS_GROUPS)for(const key of g.keys)assert.ok(settingHint(key,lang).length>10,key+" "+lang);}
});
