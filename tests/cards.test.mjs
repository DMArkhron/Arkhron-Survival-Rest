import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("provision cards keep labels, quantities and effects distinct",()=>{
 const hbs=source("templates/rest.hbs"),css=source("styles/survival.css");
 assert.match(hbs,/as-card-quantity">×\{\{quantity\}\}/);
 assert.match(hbs,/data-choice="food"/);assert.match(hbs,/data-choice="water"/);
 assert.match(hbs,/aria-pressed="true"/);
 assert.match(hbs,/\{\{#if @root.stressEnabled\}\}/);assert.match(hbs,/\{\{#if @root.intoxEnabled\}\}/);
 assert.match(css,/grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,205px\),1fr\)\)/);
 assert.match(css,/\.as-card-main strong\{[^}]*overflow-wrap:anywhere/);
 assert.match(css,/\.as-effect>span\{[^}]*overflow-wrap:anywhere/);
});
