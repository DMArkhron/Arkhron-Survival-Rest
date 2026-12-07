import {LANGUAGES,translate} from "./i18n.mjs";
import {flavorText,categoryFor} from "./descriptions.mjs";
import {catalogData,PROVISIONS,CANTEEN_ID,CANTEEN_CAP} from "./model.mjs";
import {RULE_GUIDES,guideHTML} from "./guides.mjs";
const ID="arkhron-survival";
const skills={
 prc:["Percepção","Perception","Percepción","Восприятие","Wahrnehmung","Perception","Percezione"],
 ath:["Atletismo","Athletics","Atletismo","Атлетика","Athletik","Athlétisme","Atletica"],
 itm:["Intimidação","Intimidation","Intimidación","Запугивание","Einschüchtern","Intimidation","Intimidire"],
 per:["Persuasão","Persuasion","Persuasión","Убеждение","Überzeugen","Persuasion","Persuasione"],
 ste:["Furtividade","Stealth","Sigilo","Скрытность","Heimlichkeit","Discrétion","Furtività"]
};
const packLabels={
 "pt-BR":["Provisões","Guia de regras"],en:["Provisions","Rules guide"],es:["Provisiones","Guía de reglas"],ru:["Припасы","Руководство"],de:["Vorräte","Regelhandbuch"],fr:["Provisions","Guide des règles"],it:["Provviste","Guida alle regole"]
};
const paragraph=line=>"<p>"+String(line).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+"</p>";
export function localizedDescription(data,lang="en"){
 const {catalogId,relief,intoxication,skill,bonus}=data.provision,t=k=>translate(k,lang);
 const lines=[flavorText(catalogId,lang),t("Consumido durante o descanso.")];
 if(relief)lines.push("−"+relief+" "+t("Estresse"));
 if(intoxication)lines.push("+"+intoxication+" "+t("Embriaguez"));
 if(skill&&bonus)lines.push("+"+bonus+" "+(skills[skill]?.[Object.keys(LANGUAGES).indexOf(lang)]??skills[skill]?.[1]??skill)+" · "+t("Até 8 horas ou o próximo descanso."));
 return lines.map(paragraph).join("");
}
export function localizedItems(lang="en"){
 const items=PROVISIONS.map(([id])=>{const d=catalogData(id);return {category:categoryFor(id,d.provision.kind,d.provision.skill),source:{name:translate(d.name,lang),type:"consumable",img:d.img,system:{quantity:1,price:d.price,weight:d.weight,description:{value:localizedDescription(d,lang)}},flags:{[ID]:{provision:d.provision,descriptionVersion:1,catalogLanguage:lang}}}};});
 items.push({category:"containers",source:{name:translate("Cantil reutilizável",lang),type:"container",img:"modules/"+ID+"/assets/"+CANTEEN_ID+".webp",system:{quantity:1,price:{value:2,denomination:"sp"},weight:{value:1,units:"lb"},capacity:{count:CANTEEN_CAP},description:{value:paragraph(flavorText(CANTEEN_ID,lang))+paragraph(translate("Guarda até quatro porções de bebidas. Arraste bebidas para dentro do cantil.",lang))}},flags:{[ID]:{canteen:true,descriptionVersion:1,catalogLanguage:lang}}}});
 return items;
}
export function languageCatalog(lang){
 const code=lang.toLowerCase(),guide=RULE_GUIDES[lang];
 return {lang,folder:LANGUAGES[lang],itemPack:"arkhron-survival-items-"+code,guidePack:"arkhron-survival-guide-"+code,labels:packLabels[lang],items:localizedItems(lang),journal:{name:guide.title,flags:{[ID]:{guideLanguage:lang}},pages:[{name:guide.title,type:"text",text:{content:guideHTML(lang),format:1}}]}};
}
export function catalogIdentity(flags){return flags?.canteen===true?CANTEEN_ID:flags?.provision?.catalogId??null;}
export function inferCatalogLanguage(id,name,explicit,fallback="en"){
 if(Object.hasOwn(LANGUAGES,explicit??""))return explicit;
 const base=id===CANTEEN_ID?"Cantil reutilizável":catalogData(id)?.name;
 if(!base)return Object.hasOwn(LANGUAGES,fallback)?fallback:"en";
 const matches=Object.keys(LANGUAGES).filter(lang=>translate(base,lang)===name);
 return matches.length===1?matches[0]:matches.includes(fallback)?fallback:matches[0]??(Object.hasOwn(LANGUAGES,fallback)?fallback:"en");
}
