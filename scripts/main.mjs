import {LANGUAGES,translate} from "./i18n.mjs";
import {CATEGORY_LABELS,categoryLabel,categoryFor,flavorText} from "./descriptions.mjs";
import {stageEffects} from "./stages.mjs";
import {languageCatalog,localizedDescription,catalogIdentity,inferCatalogLanguage} from "./compendium.mjs";
import {SETTINGS_GROUPS,settingText,settingHint} from "./settings.mjs";
import {ENVIRONMENTS,calculateRest,planConsumption,mergeItemUpdates,INTOX_CAP,intoxAfter,catalogData,CANTEEN_ID,canFillCanteen,stageIndex,stageName,INTOX_RECOVERY,nutritionOutcome,restRuleState} from "./model.mjs";
const ID="arkhron-survival",MARK="arkhronSurvivalRest",plans=new Map(),busy=new Set();
const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
const Base=HandlebarsApplicationMixin(ApplicationV2);
const get=k=>game.settings.get(ID,k),tr=k=>translate(k,get("language"));
const valid=a=>a?.type==="character"&&a.isOwner;
const stats=a=>({stress:Number(a.getFlag(ID,"stress")??0),intoxication:intoxAfter(a.getFlag(ID,"intoxication")),foodExempt:!!a.getFlag(ID,"foodExempt"),waterExempt:!!a.getFlag(ID,"waterExempt")});
const inventory=a=>a.items.filter(i=>["food","water","alcohol"].includes(i.getFlag(ID,"provision")?.kind)&&Number(i.system.quantity)>0).map(i=>{const meta=i.getFlag(ID,"provision"),data=catalogData(meta.catalogId);return {...meta,...data?.provision,id:i.id,name:i.name,img:data?.img??i.img,quantity:Number(i.system.quantity)};});
const benefits=(actor,food,water)=>{const items=inventory(actor).filter(i=>[food,water].includes(i.id));return {bonusRelief:items.reduce((n,i)=>n+Math.max(0,Number(i.relief)||0),0),added:items.reduce((n,i)=>n+(i.kind==="alcohol"?Math.max(0,Number(i.intoxication)||0):0),0)};};
const paragraph=line=>"<p>"+String(line).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+"</p>";
const flavorParagraph=id=>paragraph(flavorText(id,get("language")));
const provisionDescription=data=>localizedDescription(data,get("language"));
function validateCanteen(item,changed={}){
  const collection=item.actor?.items??game.items;
  const system=foundry.utils.expandObject(changed).system??{};
  const target=Object.hasOwn(system,"container")?system.container:item.system?.container;
  const container=collection?.get(target);
  if(!container?.getFlag(ID,"canteen"))return;
  const meta=item.getFlag(ID,"provision")??{};
  const existing=collection.filter(i=>i.id!==item.id&&i.system.container===target).reduce((n,i)=>n+Number(i.system.quantity??0),0);
  const quantity=Number(system.quantity??item.system.quantity??1);
  if(!canFillCanteen(existing,quantity,meta.kind,meta.catalogId)){ui.notifications.warn(tr("O cantil aceita somente bebidas e até quatro porções."));return false;}
}
async function syncFoodBonus(actor,food){
  if(!valid(actor))return;
  const old=actor.effects.filter(e=>e.getFlag(ID,"foodBonus")===true);
  if(old.length)await actor.deleteEmbeddedDocuments("ActiveEffect",old.map(e=>e.id));
  if(food?.skill&&food.bonus&&Object.hasOwn(CONFIG.DND5E.skills,food.skill))await actor.createEmbeddedDocuments("ActiveEffect",[{name:food.name,img:food.img,duration:{seconds:28800},changes:[{key:"system.skills."+food.skill+".bonuses.check",mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:"+"+food.bonus,priority:20}],flags:{[ID]:{foodBonus:true}}}]);
}
const stageQueues=new Map();
function syncIntox(actor){
  if(!valid(actor))return Promise.resolve();
  const previous=stageQueues.get(actor.uuid)??Promise.resolve();
  const job=previous.catch(()=>{}).then(async()=>{
    if(!valid(actor))return;
    const s=stats(actor);
    const desired=stageEffects(s.stress,s.intoxication,{stressEnabled:get("stressEnabled")&&get("stressEffects"),intoxEnabled:get("intoxEnabled")&&get("intoxEffects")});
    const managed=actor.effects.filter(e=>e.getFlag(ID,"stage")||e.getFlag(ID,"intoxication")===true);
    const wanted=new Map(desired.map(e=>[e.id,e]));
    const remove=[],update=[];
    for(const e of managed){
      const id=e.getFlag(ID,"stage"),d=wanted.get(id);
      if(!d){remove.push(e.id);continue;}
      wanted.delete(id);
      if(e.disabled)update.push({_id:e.id,disabled:false});
    }
    if(remove.length)await actor.deleteEmbeddedDocuments("ActiveEffect",remove);
    if(update.length)await actor.updateEmbeddedDocuments("ActiveEffect",update);
    if(wanted.size)await actor.createEmbeddedDocuments("ActiveEffect",[...wanted.values()].map(d=>({name:tr(d.name),img:d.kind==="stress"?"icons/svg/terror.svg":"icons/svg/daze.svg",changes:d.changes,statuses:d.statuses,flags:{[ID]:{stage:d.id}}})));
  });
  stageQueues.set(actor.uuid,job);
  job.finally(()=>{if(stageQueues.get(actor.uuid)===job)stageQueues.delete(actor.uuid);}).catch(()=>{});
  return job;
}
function catalogUpdate(item){
  const old=item.getFlag(ID,"provision"),data=catalogData(old?.catalogId);
  const canteen=item.getFlag(ID,"canteen")===true;
  if(!data&&!canteen)return null;
  const update={_id:item.id};
  const id=canteen?CANTEEN_ID:data.provision.catalogId;
  const existing=item.system.description?.value;
  if(item.getFlag(ID,"descriptionVersion")!==1){
    update["system.description.value"]=existing?flavorParagraph(id)+existing:canteen?flavorParagraph(id)+paragraph(tr("Guarda até quatro porções de bebidas. Arraste bebidas para dentro do cantil.")):provisionDescription(data);
    update["flags."+ID+".descriptionVersion"]=1;
  }
  if(canteen)return Object.keys(update).length>1?update:null;
  if(item.img!==data.img)update.img=data.img;
  if(old.intoxication!==data.provision.intoxication&&old.kind==="alcohol"){
    const labels=Object.keys(LANGUAGES).map(lang=>translate("Embriaguez",lang));
    const before=update["system.description.value"]??item.system.description?.value??"";
    const description=before.replace(/\+(\d+) ([^<]+)/g,(match,n,label)=>Number(n)===old.intoxication&&labels.includes(label.trim())?"+"+data.provision.intoxication+" "+label:match);
    if(description!==before)update["system.description.value"]=description;
  }
  for(const [key,value] of Object.entries(data.provision))if(old[key]!==value)update["flags."+ID+".provision."+key]=value;
  const previousPrice={"fine-wine":2,"aged-spirit":5}[old.catalogId];
  if(!Number(item.system.price?.value)||(previousPrice!==undefined&&Number(item.system.price?.value)===previousPrice&&item.system.price?.denomination==="gp"&&!old.source)){update["system.price.value"]=data.price.value;update["system.price.denomination"]=data.price.denomination;}
  if(!Number(item.system.weight?.value)){update["system.weight.value"]=data.weight.value;update["system.weight.units"]=data.weight.units;}
  return Object.keys(update).length>1?update:null;
}
async function refreshCatalog(){
  if(!game.user.isGM||game.users.activeGM?.id!==game.user.id)return;
  await createWorldCatalog();
  const updates=game.items.map(i=>catalogUpdate(i)).filter(Boolean);if(updates.length)await Item.updateDocuments(updates);
  const actors=new Map(game.actors.map(a=>[a.uuid,a]));
  for(const scene of game.scenes)for(const token of scene.tokens)if(!token.actorLink&&token.actor)actors.set(token.actor.uuid,token.actor);
  for(const actor of actors.values()){
    const items=actor.items.map(i=>catalogUpdate(i)).filter(Boolean);if(items.length)await actor.updateEmbeddedDocuments("Item",items);
    await syncIntox(actor);
    if(!get("nutritionEnabled")&&valid(actor))await syncFoodBonus(actor,null);
  }
}
async function createWorldCatalog(){
  const rootName="Arkhron — Provisions";
  const root=game.folders.find(f=>f.type==="Item"&&!f.folder&&f.name===rootName)??await Folder.create({name:rootName,type:"Item",flags:{[ID]:{worldCatalogRoot:true}}});
  const languages=["en",...Object.keys(LANGUAGES).filter(l=>l!=="en")],languageFolders={},categories={};
  for(const lang of languages){
    languageFolders[lang]=game.folders.find(f=>f.type==="Item"&&f.folder?.id===root.id&&(f.getFlag(ID,"worldCatalogLanguage")===lang||f.name===LANGUAGES[lang]))??await Folder.create({name:LANGUAGES[lang],type:"Item",folder:root.id,flags:{[ID]:{worldCatalogLanguage:lang}}});
    categories[lang]={};
  }
  const underRoot=folder=>{for(let f=folder;f;f=f.folder)if(f.id===root.id)return true;return false;};
  const catalogFlags=item=>item.flags?.[ID]??{};
  const identify=item=>catalogIdentity(catalogFlags(item));
  const legacyFolders=game.folders.filter(f=>f.type==="Item"&&f.folder?.id===root.id&&Object.hasOwn(CATEGORY_LABELS,f.getFlag(ID,"category")??""));
  // Reuse the six pre-0.8 catalog folders where possible, preserving their documents.
  for(const folder of legacyFolders){
    const key=folder.getFlag(ID,"category");
    const labels=languages.filter(l=>categoryLabel(key,l)===folder.name);
    const content=game.items.filter(i=>i.folder?.id===folder.id);
    const counts=new Map();
    for(const item of content){const id=identify(item);if(!id)continue;const lang=inferCatalogLanguage(id,item.name,catalogFlags(item).catalogLanguage,labels[0]??get("language"));counts.set(lang,(counts.get(lang)??0)+1);}
    const lang=labels.length===1?labels[0]:[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]??labels[0]??get("language");
    if(!languageFolders[lang]||content.some(i=>!identify(i))||game.folders.some(f=>f.folder?.id===folder.id))continue;
    const existing=game.folders.find(f=>f.type==="Item"&&f.folder?.id===languageFolders[lang].id&&(f.getFlag(ID,"category")===key||f.name===categoryLabel(key,lang)));
    if(!existing)await folder.update({folder:languageFolders[lang].id,["flags."+ID+".worldCatalogLanguage"]:lang});
  }
  for(const lang of languages)for(const key of Object.keys(CATEGORY_LABELS)){
    const parent=languageFolders[lang],name=categoryLabel(key,lang);
    categories[lang][key]=game.folders.find(f=>f.type==="Item"&&f.folder?.id===parent.id&&(f.getFlag(ID,"category")===key||f.name===name))??await Folder.create({name,type:"Item",folder:parent.id,flags:{[ID]:{category:key,worldCatalogLanguage:lang}}});
  }
  const found=new Map(languages.map(l=>[l,new Set()])),moves=[];
  for(const item of game.items){
    const id=identify(item);if(!id||!underRoot(item.folder)||item.system.container)continue;
    const data=catalogData(id);if(!data&&id!==CANTEEN_ID)continue;
    const folderLang=languages.find(l=>Object.values(categories[l]).some(f=>f.id===item.folder?.id)||languageFolders[l].id===item.folder?.id);
    const lang=inferCatalogLanguage(id,item.name,catalogFlags(item).catalogLanguage,folderLang??get("language"));
    const category=categoryFor(id,data?.provision.kind,data?.provision.skill),target=categories[lang][category];
    found.get(lang).add(id);
    const change={_id:item.id};
    if(item.folder?.id!==target.id)change.folder=target.id;
    if(catalogFlags(item).catalogLanguage!==lang)change["flags."+ID+".catalogLanguage"]=lang;
    if(Object.keys(change).length>1)moves.push(change);
  }
  if(moves.length)await Item.updateDocuments(moves);
  for(const lang of languages){
    const missing=languageCatalog(lang).items.filter(({source})=>!found.get(lang).has(catalogIdentity(source.flags[ID])));
    if(missing.length)await Item.createDocuments(missing.map(({source,category})=>({...source,folder:categories[lang][category].id})));
  }
}
async function createRulesCompendium(){
  if(!game.user.isGM||game.users.activeGM?.id!==game.user.id)return;
  const ensureFolder=async(name,key,parent=null)=>{
    const match=game.folders.find(f=>f.type==="Compendium"&&(f.folder?.id??null)===(parent?.id??null)&&(f.getFlag(ID,"compendiumFolder")===key||f.name===name));
    return match??Folder.create({name,type:"Compendium",folder:parent?.id??null,flags:{[ID]:{compendiumFolder:key}}});
  };
  const root=await ensureFolder("Arkhron — Survival & Rest","root");
  const ensurePack=async(name,label,type,folder)=>{
    let pack=game.packs.get("world."+name);
    if(!pack){pack=await foundry.documents.collections.CompendiumCollection.createCompendium({name,label,type,package:"world"});if(pack.locked)await pack.configure({locked:false});}
    if((pack.folder?.id??pack.folder)!==folder.id)await pack.setFolder(folder);
    return pack;
  };
  for(const lang of ["en",...Object.keys(LANGUAGES).filter(l=>l!=="en")]){
    const catalog=languageCatalog(lang),folder=await ensureFolder(catalog.folder,lang,root);
    const items=await ensurePack(catalog.itemPack,catalog.labels[0],"Item",folder);
    const guide=await ensurePack(catalog.guidePack,catalog.labels[1],"JournalEntry",folder);
    if(!items.locked){
      const docs=await items.getDocuments();
      const missing=catalog.items.filter(({source})=>!docs.some(d=>source.flags[ID].canteen?d.getFlag(ID,"canteen")===true:d.getFlag(ID,"provision")?.catalogId===source.flags[ID].provision.catalogId));
      if(missing.length){
        const categories={};
        for(const key of new Set(missing.map(i=>i.category))){
          const label=categoryLabel(key,lang),match=f=>f&&(f.getFlag(ID,"category")===key||f.name===label);
          categories[key]=items.folders?.find?.(match)??docs.map(d=>d.folder).find(match)??await Folder.create({name:label,type:"Item",flags:{[ID]:{category:key}}},{pack:items.collection});
        }
        await items.documentClass.createDocuments(missing.map(({source,category})=>({...source,folder:categories[category].id})),{pack:items.collection});
      }
    }
    if(!guide.locked){
      const docs=await guide.getDocuments();
      if(!docs.some(d=>d.getFlag(ID,"guideLanguage")===lang))await guide.documentClass.createDocuments([catalog.journal],{pack:guide.collection});
    }
  }
  const legacy=game.packs.get("world.arkhron-survival-rules");
  if(legacy){const archive=await ensureFolder("Legacy","legacy",root);if((legacy.folder?.id??legacy.folder)!==archive.id)await legacy.setFolder(archive);}
}
class SurvivalSettings extends Base{
  static DEFAULT_OPTIONS={id:"arkhron-survival-settings",classes:["as-app"],window:{title:"Arkhron — Survival & Rest",resizable:true},position:{width:650,height:740}};
  static PARTS={main:{template:"modules/"+ID+"/templates/settings.hbs"}};
  async _prepareContext(){
    const lang=get("language");
    return {groups:SETTINGS_GROUPS.map(g=>({...g,label:g.id==="stressEnabled"?tr("Estresse"):settingText(g.id,lang),fields:g.keys.map(key=>{
      const spec=game.settings.settings.get(ID+"."+key),value=get(key),isBoolean=spec.type===Boolean;
      return {key,label:["nutritionEnabled","nutritionExhaustion","intoxEnabled","stressEnabled"].includes(key)?key==="stressEnabled"?tr("Estresse"):settingText(key,lang):spec.name,hint:settingHint(key,lang),value,isBoolean,isSelect:!!spec.choices,primary:key===g.id,range:spec.range,choices:spec.choices?Object.entries(spec.choices).map(([id,label])=>({id,label,selected:id===value})):[]};
    })})),save:settingText("save",lang),title:settingText("settings",lang)};
  }
  _onRender(context,optionsArg){
    super._onRender(context,optionsArg);
    const form=this.element.querySelector("form");
    const update=()=>{for(const group of form.querySelectorAll("[data-rule]")){const toggle=group.querySelector("[data-primary]");if(!toggle)continue;group.classList.toggle("as-rule-off",!toggle.checked);for(const el of group.querySelectorAll("input:not([data-primary]),select"))el.disabled=!toggle.checked;}};
    form.addEventListener("change",update);update();
    form.addEventListener("submit",async e=>{
      e.preventDefault();if(!game.user.isGM)return;
      const save=form.querySelector("[type=submit]");save.disabled=true;
      try{for(const field of form.querySelectorAll("[data-setting]")){if(field.disabled)continue;const spec=game.settings.settings.get(ID+"."+field.name);const value=spec.type===Boolean?field.checked:spec.type===Number?Math.min(spec.range.max,Math.max(spec.range.min,Number(field.value))):field.value;if(value!==get(field.name))await game.settings.set(ID,field.name,value);}
        await refreshCatalog();ui.notifications.info(settingText("saved",get("language")));await this.close();
      }catch(err){console.error(ID,err);ui.notifications.error(settingText("failed",get("language")));}finally{save.disabled=false;}
    });
  }
}
const selected=()=>canvas.tokens?.controlled?.map(t=>t.actor).find(valid)??(valid(game.user.character)?game.user.character:null)??game.actors.find(valid);
const environmentLabels={safe:"Seguro",exposed:"Exposto",hostile:"Hostil"};
let panel;
function options(actor,form,type){
  const current=stats(actor),gm=game.user.isGM,{needs,track,alcohol}=restRuleState(type,Object.fromEntries(["nutritionEnabled","stressEnabled","intoxEnabled","shortSupplies","stressShort"].map(k=>[k,get(k)])));
  const foodExempt=gm?form.elements.foodExempt.checked:current.foodExempt;
  const waterExempt=gm?form.elements.waterExempt.checked:current.waterExempt;
  const food=needs&&!foodExempt?form.elements.food.value:"supplied";
  const drink=inventory(actor).find(i=>i.id===form.elements.water.value);
  const water=needs&&!waterExempt?form.elements.water.value:alcohol&&drink?.kind==="alcohol"?drink.id:"supplied";
  const env=gm&&Object.hasOwn(ENVIRONMENTS,form.elements.environment.value)?form.elements.environment.value:get("environment");
  const b=benefits(actor,food,water),recovery=get(type==="long"?"intoxLongRecovery":"intoxShortRecovery");
  const outcome=calculateRest({stress:current.stress,food:food!=="none",water:water!=="none",foodExempt,waterExempt,environment:track?env:"safe",track,relief:get("relief"),bonusRelief:b.bonusRelief,stressCap:get("stressCap"),threshold:get("exhaustionThreshold")});
  return {food,water,foodExempt,waterExempt,env,outcome,needs,track,alcohol,type,recovery,intoxication:alcohol?intoxAfter(current.intoxication,b.added,recovery):current.intoxication};
}
class SurvivalPanel extends Base{
  static DEFAULT_OPTIONS={id:"arkhron-survival-panel",window:{title:"Arkhron — Survival & Rest",resizable:true},position:{width:600,height:670},classes:["as-app"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/rest.hbs"}};
  constructor(actor,type="long",config={}){super();this.actor=actor;this.restType=type;this.originalConfig=config;}
  get title(){return tr(this.restType==="short"?"Descanso curto":"Descanso longo");}
  async _prepareContext(){
    const actor=this.actor,s=stats(actor),otherActors=game.actors.filter(valid);
    if(!otherActors.some(a=>a.uuid===actor.uuid))otherActors.unshift(actor);
    const items=inventory(actor).map(i=>({...i,skillLabel:i.skill?game.i18n.localize(CONFIG.DND5E.skills[i.skill]?.label??i.skill):""}));
    return {actor,actors:otherActors.map(a=>({uuid:a.uuid,name:a.name,selected:a.uuid===actor.uuid})),hp:actor.system.attributes.hp,exhaustion:actor.system.attributes.exhaustion??0,stress:s.stress,intoxication:s.intoxication,intoxCap:INTOX_CAP,cap:get("stressCap"),short:this.restType==="short",gm:game.user.isGM,foodExempt:s.foodExempt,waterExempt:s.waterExempt,foods:items.filter(i=>i.kind==="food"),drinks:items.filter(i=>get("nutritionEnabled")?i.kind!=="food":i.kind==="alcohol"),environments:Object.keys(ENVIRONMENTS).map(id=>({id,label:tr(environmentLabels[id]),selected:get("environment")===id})),shortSupplies:get("shortSupplies"),stressEnabled:get("stressEnabled"),intoxEnabled:get("intoxEnabled"),nutritionEnabled:get("nutritionEnabled"),missedFood:Number(actor.getFlag(ID,"missedFoodDays")??0),lastNutrition:actor.getFlag(ID,"lastNutrition")};
  }
  _onRender(context,optionsArg){
    super._onRender(context,optionsArg);
    const form=this.element.querySelector("form"),actor=this.actor;
    const update=()=>{
      const type=form.elements.restType.value,p=options(actor,form,type);
      form.querySelector("[data-summary]").textContent=p.track?tr("Estresse previsto")+": "+p.outcome.before+" → "+p.outcome.after:tr("Estresse não será alterado.");
      form.querySelector("[data-summary]").hidden=!get("stressEnabled");
      form.querySelector("[data-intox]").textContent=tr("Embriaguez")+": "+stats(actor).intoxication+" → "+p.intoxication;
      form.querySelector("[data-intox]").hidden=!p.alcohol;
      form.querySelector("[data-supplies]").hidden=!p.needs&&!p.alcohol;
      form.querySelector("[data-choice=food]").closest(".as-provision-row").hidden=!p.needs;
      form.querySelector("[data-exempt]").hidden=!p.needs;
      form.elements.food.disabled=p.foodExempt||!p.needs;
      form.elements.water.disabled=!p.alcohol&&(p.waterExempt||!p.needs);
      for(const row of form.querySelectorAll("[data-choice]"))for(const button of row.querySelectorAll("button")){const select=form.elements[row.dataset.choice];const alcoholOnly=row.dataset.choice==="water"&&(!p.needs||p.waterExempt);const drink=inventory(actor).find(i=>i.id===button.dataset.value);button.hidden=!!(alcoholOnly&&drink&&drink.kind!=="alcohol");button.disabled=select.disabled;const selected=button.dataset.value===select.value;button.classList.toggle("selected",selected);button.setAttribute("aria-pressed",String(selected));}
      form.querySelector("[data-risk]").textContent=tr(environmentLabels[p.env])+" · +"+p.outcome.risk;
    };
    for(const row of form.querySelectorAll("[data-choice]"))row.addEventListener("click",e=>{const button=e.target.closest("button[data-value]");if(!button||button.disabled)return;form.elements[row.dataset.choice].value=button.dataset.value;update();});
    form.addEventListener("change",async e=>{
      if(e.target.name==="actorUuid"){
        const next=await fromUuid(e.target.value);if(valid(next)){this.actor=next;this.restType=form.elements.restType.value;this.originalConfig={};this.render();}return;
      }
      update();
    });
    form.addEventListener("submit",async e=>{
      e.preventDefault();if(!valid(actor)||busy.has(actor.uuid))return;
      const type=form.elements.restType.value,p=options(actor,form,type);
      const check=planConsumption([p.food,p.water],inventory(actor));if(!check.ok){ui.notifications.warn(tr("Provisões insuficientes."));return;}
      const key=foundry.utils.randomID();plans.set(key,{actorUuid:actor.uuid,owner:game.user.id,...p});
      busy.add(actor.uuid);form.querySelector("[type=submit]").disabled=true;
      try{
        // The native rest dialog and recovery rules remain authoritative.
        await actor.initiateRest({...this.originalConfig,type,dialog:true,[MARK]:key});
        if(plans.get(key)?.completed)await this.close();
      }catch(error){console.error(ID,error);ui.notifications.error(tr("Não foi possível concluir o descanso."));}
      finally{plans.delete(key);busy.delete(actor.uuid);const b=this.element?.querySelector("[type=submit]");if(b)b.disabled=false;}
    });
    update();
  }
}
function openRest(actor=selected(),type="long",config={}){
  if(!valid(actor)){ui.notifications.warn(tr("Selecione um personagem que você controla."));return;}
  if(busy.has(actor.uuid))return;
  panel?.close();panel=new SurvivalPanel(actor,type,config);panel.render({force:true});
}
function intercept(type,actor,config){
  if(!get("intercept")||(!get("nutritionEnabled")&&!get("stressEnabled")&&!get("intoxEnabled"))||!valid(actor)||config?.[MARK]||config?.request||config?.dialog===false||busy.has(actor.uuid))return;
  openRest(actor,type,config);return false;
}
function applyPlan(actor,result,config){
  const p=plans.get(config?.[MARK]);
  if(!p||p.completed||p.actorUuid!==actor.uuid||p.owner!==game.user.id||!valid(actor))return;
  const current=stats(actor),consume=planConsumption([p.food,p.water],inventory(actor));
  if(!consume.ok||consume.updates.some(u=>result.deleteItems?.includes(u._id))){ui.notifications.warn(tr("Provisões insuficientes."));return false;}
  const updates=mergeItemUpdates(result.updateItems??[],consume.updates);
  if(!updates){ui.notifications.warn(tr("Conflito de atualização de provisões."));return false;}
  // Recalculate from the latest persisted stress immediately before the native commit.
  const b=benefits(actor,p.food,p.water);
  p.foodBonus=p.needs?inventory(actor).find(i=>i.id===p.food&&i.skill):null;
  const s=calculateRest({stress:current.stress,food:p.food!=="none",water:p.water!=="none",foodExempt:p.foodExempt,waterExempt:p.waterExempt,environment:p.track?p.env:"safe",track:p.track,relief:get("relief"),bonusRelief:b.bonusRelief,stressCap:get("stressCap"),threshold:get("exhaustionThreshold")});
  result.updateItems=updates;result.updateData??={};
  if(p.track)result.updateData["flags."+ID+".stress"]=s.after;
  if(p.alcohol)result.updateData["flags."+ID+".intoxication"]=intoxAfter(current.intoxication,b.added,p.recovery);
  if(game.user.isGM&&p.needs){result.updateData["flags."+ID+".foodExempt"]=p.foodExempt;result.updateData["flags."+ID+".waterExempt"]=p.waterExempt;}
  const nutrition=nutritionOutcome(actor.getFlag(ID,"missedFoodDays"),p.food!=="none"||p.foodExempt,p.water!=="none"||p.waterExempt,{daily:p.needs&&p.type==="long",automatic:get("nutritionExhaustion")});
  if(p.needs&&p.type==="long"){result.updateData["flags."+ID+".missedFoodDays"]=nutrition.missed;result.updateData["flags."+ID+".lastNutrition"]={food:nutrition.food,water:nutrition.water};}
  if(s.exhaustionGain||nutrition.gain||nutrition.blocksRecovery){
    const path="system.attributes.exhaustion";
    const native=Number(result.updateData[path]??foundry.utils.getProperty(result.updateData,path)??actor.system.attributes.exhaustion??0);
    result.updateData[path]=Math.max(0,Math.min(6,(nutrition.blocksRecovery?Math.max(native,Number(actor.system.attributes.exhaustion??0)):native)+s.exhaustionGain+nutrition.gain));
  }
}
function renderMeters(app,html){
  const actor=app.document??app.actor,root=html instanceof HTMLElement?html:html?.[0]??app.element;
  if(actor?.type!=="character"||!root?.querySelector)return;
  const group=root.querySelector(".sidebar .stats .meter.hit-dice")?.closest(".meter-group");
  if(!group)return;
  root.querySelectorAll(".as-sheet-meter").forEach(e=>e.remove());
  root.querySelector(".as-sheet-meters")?.remove();
  const s=stats(actor),rows=[];
  for(const [key,label,value,max,color] of [["stress","Estresse",s.stress,get("stressCap"),"stress"],["intoxication","Embriaguez",s.intoxication,INTOX_CAP,"intox"]]){
    if(!get(key==="stress"?"stressEnabled":"intoxEnabled"))continue;
    const row=document.createElement("div");row.className="meter-group as-sheet-meter "+color;row.dataset.stage=stageIndex(key,value);
    const title=document.createElement("div");title.className="label roboto-condensed-upper";const labelText=document.createElement("span");labelText.textContent=tr(label);title.append(labelText);const stage=document.createElement("span");stage.className="as-stage-name";stage.textContent=tr(stageName(key,value));title.append(stage);
    const bar=document.createElement("div");bar.className="meter as-meter-track";
    const meter=document.createElement("div");meter.className="as-meter-value";meter.setAttribute("role","meter");meter.setAttribute("aria-label",tr(label));meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax",String(max));meter.setAttribute("aria-valuenow",String(value));meter.setAttribute("aria-valuetext",value+" / "+max+" · "+tr(stageName(key,value)));
    const fill=document.createElement("span");fill.className="as-meter-fill";fill.style.width=Math.min(100,Math.max(0,value/max*100))+"%";
    const count=document.createElement("strong");count.textContent=value+" / "+max;meter.append(fill,count);bar.append(meter);row.append(title,bar);
    if(valid(actor)){const controls=document.createElement("div");controls.className="as-meter-controls";for(const delta of [-1,1]){const btn=document.createElement("button");btn.type="button";btn.textContent=delta<0?"−":"+";btn.title=tr(label);btn.setAttribute("aria-label",tr(label)+" "+(delta<0?"−1":"+1"));btn.addEventListener("click",async e=>{e.preventDefault();e.stopPropagation();if(!valid(actor))return;const next=Math.min(max,Math.max(0,stats(actor)[key]+delta));await actor.setFlag(ID,key,next);await syncIntox(actor);renderMeters(app,root);});controls.append(btn);}bar.append(controls);}
    rows.push(row);
  }
  group.after(...rows);
}
Hooks.once("init",()=>{
  if(game.system.id!=="dnd5e")return;
  game.settings.register(ID,"language",{name:"Survival & Rest — Language / Idioma / Язык",hint:"Português • English • Español • Русский • Deutsch • Français • Italiano",scope:"client",config:true,type:String,choices:LANGUAGES,default:"en",requiresReload:true});
  Handlebars.registerHelper("asT",tr);
  const setting=(key,label,type,value,extra={})=>game.settings.register(ID,key,{name:tr(label),scope:"world",config:false,type,default:value,...extra});
  game.settings.registerMenu(ID,"survivalSettings",{name:settingText("settings",get("language")),label:settingText("settings",get("language")),icon:"fa-solid fa-sliders",type:SurvivalSettings,restricted:true});
  setting("intercept","Abrir painel antes do descanso",Boolean,true);
  setting("nutritionEnabled","Alimentação e bebida",Boolean,true);
  setting("nutritionExhaustion","Exaustão por privação",Boolean,false);
  setting("shortSupplies","Consumir provisões no descanso curto",Boolean,false);
  setting("stressEnabled","Habilitar estresse (regra opcional)",Boolean,true);
  setting("stressShort","Estresse no descanso curto",Boolean,false);
  setting("intoxEnabled","Embriaguez",Boolean,true);
  setting("stressEffects","Aplicar efeitos de estresse",Boolean,true);
  setting("intoxEffects","Aplicar efeitos de embriaguez",Boolean,true);
  setting("intoxShortRecovery","Embriaguez recuperada no descanso curto",Number,INTOX_RECOVERY.short,{range:{min:0,max:20,step:1}});
  setting("intoxLongRecovery","Embriaguez recuperada no descanso longo",Number,INTOX_RECOVERY.long,{range:{min:0,max:20,step:1}});
  setting("stressCap","Limite de estresse",Number,12,{range:{min:1,max:30,step:1}});
  setting("relief","Estresse recuperado em descanso seguro",Number,1,{range:{min:0,max:12,step:1}});
  setting("exhaustionThreshold","Estresse por nível de exaustão (0 = desativado)",Number,0,{range:{min:0,max:12,step:1}});
  setting("environment","Ambiente padrão",String,"safe",{choices:Object.fromEntries(Object.entries(environmentLabels).map(([k,v])=>[k,tr(v)]))});
  Hooks.on("dnd5e.preShortRest",(a,c)=>intercept("short",a,c));
  Hooks.on("dnd5e.preLongRest",(a,c)=>intercept("long",a,c));
  Hooks.on("dnd5e.preRestCompleted",applyPlan);
  Hooks.on("updateActor",(actor,changes,_options,userId)=>{
    if(userId!==game.user.id||!valid(actor))return;
    const expanded=foundry.utils.expandObject(changes),flags=expanded.flags?.[ID];
    if(flags&&(Object.hasOwn(flags,"stress")||Object.hasOwn(flags,"intoxication")))syncIntox(actor).catch(e=>console.error(ID,e));
  });
  Hooks.on("dnd5e.restCompleted",(a,result,c)=>{const p=plans.get(c?.[MARK]);if(p&&p.actorUuid===a.uuid){p.completed=true;syncIntox(a).catch(e=>console.error(ID,e));syncFoodBonus(a,p.foodBonus).catch(e=>console.error(ID,e));}});
  Hooks.on("preCreateItem",(item,data)=>validateCanteen(item,data));
  Hooks.on("preUpdateItem",(item,changed)=>validateCanteen(item,changed));
  Hooks.on("renderApplicationV2",renderMeters);
  Hooks.on("renderActorSheet",renderMeters);
});
Hooks.once("ready",()=>{if(game.system.id==="dnd5e"){game.modules.get(ID).api={openRest:()=>openRest()};refreshCatalog().catch(e=>console.error(ID,e));createRulesCompendium().catch(e=>console.error(ID,e));}});
