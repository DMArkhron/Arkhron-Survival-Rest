export const ENVIRONMENTS=Object.freeze({safe:0,exposed:1,hostile:2});
const integer=(v,defaultValue=0)=>Number.isFinite(Number(v))?Math.trunc(Number(v)):defaultValue;
const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
export const INTOX_CAP=20;
export const PROVISIONS=[
 ["ration","Ração de viagem","food",0,0,5,"sp",2,"phb",true],["bread","Pão","food",0,0,2,"cp",1,"phb"],["cheese","Queijo","food",0,0,1,"sp",0.5,"phb"],["meat","Carne seca","food",0,0,2,"sp",0.5],["stew","Ensopado","food",1,0,3,"sp",1],
 ["meal-squalid","Refeição miserável","food",0,0,1,"cp",0.5,"phb"],["meal-poor","Refeição pobre","food",0,0,2,"cp",0.75,"phb"],["meal-modest","Refeição modesta","food",1,0,1,"sp",1,"phb"],["meal-comfortable","Refeição confortável","food",2,0,2,"sp",1.25,"phb"],["meal-wealthy","Refeição rica","food",3,0,3,"sp",1.5,"phb"],["meal-aristocratic","Refeição aristocrática","food",4,0,6,"sp",2,"phb"],
 ["water","Água potável","water",0,0,1,"cp",1],["waterskin","Odre cheio","water",0,0,2,"sp",5,"phb",true],["tea","Chá","water",1,0,5,"cp",0.5],["beer","Cerveja","alcohol",1,2,4,"cp",1,"phb"],["wine","Vinho","alcohol",2,4,2,"sp",2,"phb"],["spirits","Destilado","alcohol",3,6,5,"sp",1],["fine-wine","Vinho nobre","alcohol",4,8,10,"gp",2,"phb"],["aged-spirit","Destilado envelhecido","alcohol",5,10,15,"gp",1]
];
export function catalogData(id){const entry=PROVISIONS.find(p=>p[0]===id);if(!entry)return null;const [catalogId,name,kind,relief,intoxication,value,denomination,weight,source="arkhron",officialWeight=false]=entry;return {name,provision:{catalogId,kind,relief,intoxication,source,officialWeight},price:{value,denomination},weight:{value:weight,units:"lb"},img:"modules/arkhron-survival/assets/"+catalogId+".svg"};}
export function intoxAfter(before,added=0,recovery=0){return cap(Math.max(0,cap(integer(before),0,INTOX_CAP)-Math.max(0,integer(recovery)))+Math.max(0,integer(added)),0,INTOX_CAP);}
export function calculateRest({stress=0,food=false,water=false,foodExempt=false,waterExempt=false,environment="safe",track=true,relief=1,bonusRelief=0,stressCap=12,threshold=0}={}){
  const max=cap(integer(stressCap,12),1,99),before=cap(integer(stress),0,max);
  const hungry=!food&&!foodExempt,thirsty=!water&&!waterExempt,risk=ENVIRONMENTS[environment]??0;
  const delta=(hungry?1:0)+(thirsty?1:0)+risk-(!hungry&&!thirsty&&!risk?Math.max(0,integer(relief)):0)-Math.max(0,integer(bonusRelief));
  const after=track?cap(before+delta,0,max):before;
  const t=Math.max(0,integer(threshold));
  return {before,after,delta:after-before,hungry,thirsty,risk,exhaustionGain:t&&track?Math.max(0,Math.floor(after/t)-Math.floor(before/t)):0};
}
export function planConsumption(selections,items){
  const counts=new Map();
  for(const id of selections){if(id&&id!=="none"&&id!=="supplied")counts.set(id,(counts.get(id)??0)+1);}
  const updates=[];
  for(const [id,count] of counts){
    const item=items.find(i=>i.id===id);
    const qty=Number(item?.quantity);
    if(!item||!Number.isFinite(qty)||qty<count)return {ok:false,updates:[]};
    updates.push({_id:id,"system.quantity":qty-count});
  }
  return {ok:true,updates};
}
export function mergeItemUpdates(existing,consumption){
  const list=existing.map(x=>({...x}));
  for(const update of consumption){
    const prior=list.find(x=>x._id===update._id);
    if(prior){
      const nested=prior.system?.quantity;
      if(nested!==undefined||Object.hasOwn(prior,"system.quantity"))return null;
      Object.assign(prior,update);
    }else list.push({...update});
  }
  return list;
}
