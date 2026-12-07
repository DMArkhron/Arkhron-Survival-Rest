import {test} from "node:test";
import assert from "node:assert/strict";
import {LANGUAGES,translate} from "../scripts/i18n.mjs";
import {languageCatalog,localizedItems,catalogIdentity,inferCatalogLanguage} from "../scripts/compendium.mjs";
test("seven language folders each have 30 native items and one localized guide",()=>{
 const names=new Set();
 for(const lang of Object.keys(LANGUAGES)){
  const c=languageCatalog(lang);
  assert.equal(c.folder,LANGUAGES[lang]);assert.equal(c.items.length,30);
  assert.equal(new Set(c.items.map(i=>i.category)).size,6);
  assert.equal(c.journal.flags["arkhron-survival"].guideLanguage,lang);
  assert.ok(c.journal.pages[0].text.content.includes("<h2>"));
  assert.equal(c.items.filter(i=>i.source.type==="container").length,1);
  for(const item of c.items){assert.equal(item.source.flags["arkhron-survival"].catalogLanguage,lang);assert.ok(item.source.system.description.value.length>30);}
  names.add(c.itemPack);names.add(c.guidePack);
 }
 assert.equal(names.size,14);
});
test("default item names and translations are English",()=>{
 assert.equal(translate("Água"),"Water");
 assert.equal(localizedItems().find(i=>i.source.flags["arkhron-survival"].provision?.catalogId==="bread").source.name,"Bread");
 assert.equal(localizedItems("pt-BR").find(i=>i.source.flags["arkhron-survival"].provision?.catalogId==="bread").source.name,"Pão");
});
test("legacy catalog items keep their language rather than the new English default",()=>{
 assert.equal(inferCatalogLanguage("bread","Pão",null,"en"),"pt-BR");
 assert.equal(inferCatalogLanguage("bread","Bread",null,"pt-BR"),"en");
 assert.equal(inferCatalogLanguage("bread","Pain",null,"en"),"fr");
 assert.equal(inferCatalogLanguage("bread","Custom bread","de","en"),"de");
 assert.equal(catalogIdentity({canteen:true}),"canteen");
 assert.equal(catalogIdentity({provision:{catalogId:"bread"}}),"bread");
 assert.equal(catalogIdentity({}),null);
});
