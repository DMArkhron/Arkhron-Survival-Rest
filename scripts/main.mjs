import {LANGUAGES,translate} from "./i18n.mjs";
import {ENVIRONMENTS,calculateRest,planConsumption,mergeItemUpdates} from "./model.mjs";
const ID="arkhron-survival",MARK="arkhronSurvivalRest",plans=new Map(),busy=new Set();
const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
const Base=HandlebarsApplicationMixin(ApplicationV2);
const get=k=>game.settings.get(ID,k),tr=k=>translate(k,get("language"));
const valid=a=>a?.type==="character"&&a.isOwner;
const stats=a=>({stress:Number(a.getFlag(ID,"stress")??0),foodExempt:!!a.getFlag(ID,"foodExempt"),waterExempt:!!a.getFlag(ID,"waterExempt")});
const inventory=a=>a.items.filter(i=>["consumable","loot","equipment"].includes(i.type)&&Number(i.system.quantity)>0).map(i=>({id:i.id,name:i.name,img:i.img,quantity:Number(i.system.quantity)}));
const selected=()=>canvas.tokens?.controlled?.map(t=>t.actor).find(valid)??(valid(game.user.character)?game.user.character:null)??game.actors.find(valid);
const environmentLabels={safe:"Seguro",exposed:"Exposto",hostile:"Hostil"};
let panel;
function options(actor,form,type){
  const current=stats(actor),gm=game.user.isGM,needs=type==="long"||get("shortSupplies");
  const foodExempt=gm?form.elements.foodExempt.checked:current.foodExempt;
  const waterExempt=gm?form.elements.waterExempt.checked:current.waterExempt;
  const food=needs&&!foodExempt?form.elements.food.value:"supplied",water=needs&&!waterExempt?form.elements.water.value:"supplied";
  const env=gm&&Object.hasOwn(ENVIRONMENTS,form.elements.environment.value)?form.elements.environment.value:get("environment");
  const track=needs&&get("stressEnabled");
  const outcome=calculateRest({stress:current.stress,food:food!=="none",water:water!=="none",foodExempt,waterExempt,environment:needs?env:"safe",track,relief:get("relief"),stressCap:get("stressCap"),threshold:get("exhaustionThreshold")});
  return {food,water,foodExempt,waterExempt,env,outcome,needs,track};
}
class SurvivalPanel extends Base{
  static DEFAULT_OPTIONS={id:"arkhron-survival-panel",window:{title:"Arkhron — Survival & Rest",resizable:true},position:{width:600,height:670},classes:["as-app"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/rest.hbs"}};
  constructor(actor,type="long",config={}){super();this.actor=actor;this.restType=type;this.originalConfig=config;}
  get title(){return tr(this.restType==="short"?"Descanso curto":"Descanso longo");}
  async _prepareContext(){
    const actor=this.actor,s=stats(actor),otherActors=game.actors.filter(valid);
    if(!otherActors.some(a=>a.uuid===actor.uuid))otherActors.unshift(actor);
    return {actor,actors:otherActors.map(a=>({uuid:a.uuid,name:a.name,selected:a.uuid===actor.uuid})),hp:actor.system.attributes.hp,exhaustion:actor.system.attributes.exhaustion??0,stress:s.stress,cap:get("stressCap"),short:this.restType==="short",gm:game.user.isGM,foodExempt:s.foodExempt,waterExempt:s.waterExempt,items:inventory(actor),environments:Object.keys(ENVIRONMENTS).map(id=>({id,label:tr(environmentLabels[id]),selected:get("environment")===id})),shortSupplies:get("shortSupplies"),stressEnabled:get("stressEnabled")};
  }
  _onRender(context,optionsArg){
    super._onRender(context,optionsArg);
    const form=this.element.querySelector("form"),actor=this.actor;
    const update=()=>{
      const type=form.elements.restType.value,p=options(actor,form,type);
      form.querySelector("[data-summary]").textContent=p.track?tr("Estresse previsto")+": "+p.outcome.before+" → "+p.outcome.after:tr("Estresse não será alterado.");
      form.querySelector("[data-supplies]").hidden=!p.needs;
      form.elements.food.disabled=p.foodExempt||!p.needs;
      form.elements.water.disabled=p.waterExempt||!p.needs;
      form.querySelector("[data-risk]").textContent=tr(environmentLabels[p.env])+" · +"+p.outcome.risk;
    };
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
  if(!get("intercept")||!valid(actor)||config?.[MARK]||config?.request||config?.dialog===false||busy.has(actor.uuid))return;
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
  const s=calculateRest({stress:current.stress,food:p.food!=="none",water:p.water!=="none",foodExempt:p.foodExempt,waterExempt:p.waterExempt,environment:p.needs?p.env:"safe",track:p.track,relief:get("relief"),stressCap:get("stressCap"),threshold:get("exhaustionThreshold")});
  result.updateItems=updates;result.updateData??={};
  result.updateData["flags."+ID+".stress"]=s.after;
  if(game.user.isGM){result.updateData["flags."+ID+".foodExempt"]=p.foodExempt;result.updateData["flags."+ID+".waterExempt"]=p.waterExempt;}
  if(s.exhaustionGain){
    const path="system.attributes.exhaustion";
    const native=Number(result.updateData[path]??foundry.utils.getProperty(result.updateData,path)??actor.system.attributes.exhaustion??0);
    result.updateData[path]=Math.max(0,Math.min(6,native+s.exhaustionGain));
  }
}
Hooks.once("init",()=>{
  if(game.system.id!=="dnd5e")return;
  game.settings.register(ID,"language",{name:"Survival & Rest — Language / Idioma / Язык",hint:"Português • English • Español • Русский • Deutsch • Français • Italiano",scope:"client",config:true,type:String,choices:LANGUAGES,default:"pt-BR",requiresReload:true});
  Handlebars.registerHelper("asT",tr);
  const setting=(key,label,type,value,extra={})=>game.settings.register(ID,key,{name:tr(label),scope:"world",config:true,type,default:value,...extra});
  setting("intercept","Abrir painel antes do descanso",Boolean,true);
  setting("shortSupplies","Consumir provisões no descanso curto",Boolean,false);
  setting("stressEnabled","Habilitar estresse (regra opcional)",Boolean,true);
  setting("stressCap","Limite de estresse",Number,12,{range:{min:1,max:30,step:1}});
  setting("relief","Estresse recuperado em descanso seguro",Number,1,{range:{min:0,max:12,step:1}});
  setting("exhaustionThreshold","Estresse por nível de exaustão (0 = desativado)",Number,0,{range:{min:0,max:12,step:1}});
  setting("environment","Ambiente padrão",String,"safe",{choices:Object.fromEntries(Object.entries(environmentLabels).map(([k,v])=>[k,tr(v)]))});
  Hooks.on("dnd5e.preShortRest",(a,c)=>intercept("short",a,c));
  Hooks.on("dnd5e.preLongRest",(a,c)=>intercept("long",a,c));
  Hooks.on("dnd5e.preRestCompleted",applyPlan);
  Hooks.on("dnd5e.restCompleted",(a,result,c)=>{const p=plans.get(c?.[MARK]);if(p&&p.actorUuid===a.uuid)p.completed=true;});
});
Hooks.once("ready",()=>{if(game.system.id==="dnd5e")game.modules.get(ID).api={openRest:()=>openRest()};});
