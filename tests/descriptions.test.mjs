import {test} from "node:test";
import assert from "node:assert/strict";
import {LANGUAGES} from "../scripts/i18n.mjs";
import {PROVISIONS,CANTEEN_ID,catalogData} from "../scripts/model.mjs";
import {CATEGORY_LABELS,categoryFor,categoryLabel,flavorText} from "../scripts/descriptions.mjs";
test("each item has distinct narrative text in every supported language",()=>{
  const ids=[...PROVISIONS.map(p=>p[0]),CANTEEN_ID];
  for(const lang of Object.keys(LANGUAGES)){
    const texts=ids.map(id=>flavorText(id,lang));
    assert.ok(texts.every(s=>s.length>30));
    assert.equal(new Set(texts).size,30);
    for(const key of Object.keys(CATEGORY_LABELS))assert.ok(categoryLabel(key,lang).length>2);
  }
});
test("every provision belongs to one of six catalogue folders",()=>{
  const counts={};
  for(const [id] of PROVISIONS){
    const {kind,skill}=catalogData(id).provision;
    const group=categoryFor(id,kind,skill);
    assert.ok(Object.hasOwn(CATEGORY_LABELS,group));
    counts[group]=(counts[group]??0)+1;
  }
  assert.deepEqual(counts,{basic:4,meals:7,drinks:3,alcohol:10,exotic:5});
  assert.equal(categoryFor(CANTEEN_ID),"containers");
});
