export const ENVIRONMENTS=Object.freeze({safe:0,exposed:1,hostile:2});
const integer=(v,defaultValue=0)=>Number.isFinite(Number(v))?Math.trunc(Number(v)):defaultValue;
const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
export const INTOX_CAP=6;
export const PROVISIONS=[
 ["ration","Ração de viagem","food",0,0],["bread","Pão","food",0,0],["meat","Carne seca","food",0,0],["stew","Ensopado","food",1,0],
 ["water","Água potável","water",0,0],["tea","Chá","water",1,0],["beer","Cerveja","alcohol",1,1],["wine","Vinho","alcohol",1,2],["spirits","Destilado","alcohol",1,3]
];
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
