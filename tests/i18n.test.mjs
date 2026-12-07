import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LANGUAGES,translationKeys,translate,hasTranslation} from "../scripts/i18n.mjs";
test("seven locales cover every template key and declared label",()=>{
 assert.equal(Object.keys(LANGUAGES).length,7);
 for(const key of translationKeys)for(const language of Object.keys(LANGUAGES))assert.ok(hasTranslation(key,language),key+" "+language);
 const template=readFileSync(new URL("../templates/rest.hbs",import.meta.url),"utf8");
 const keys=[...template.matchAll(/\{\{asT "([^"]+)"/g)].map(m=>m[1]);
 assert.ok(keys.length>10);
 for(const key of keys)assert.ok(translationKeys.includes(key),key);
 assert.equal(translate("Água","it"),"Acqua");
});
