"use strict";
const HSL_REWARD_KEY="hsl_codex_rewards_v1";
const HSL_REWARDS={
 sun:{name:"Sunburst trail",cost:12,detail:"Gold sparks on every dash."},
 blue:{name:"Blue comet trail",cost:16,detail:"Cool-blue dash sparks."},
 ray:{name:"Ray blaster",cost:30,detail:"A replay-only arcade shot. Press G or tap the ray control."}
};
let hslRunToken="",hslRewardState=null,hslRayShots=[],hslRayCooldown=0,hslRayPressed=false;
let hslShopOpen=false,hslShopUiKey="";
function newHslRunToken(){
 hslRunToken=(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
 return hslRunToken;
}
function getHslRewards(){
 if(hslRewardState)return hslRewardState;
 let data={};
 try{data=JSON.parse(localStorage.getItem(HSL_REWARD_KEY)||"{}")||{};}catch{}
 hslRewardState={
  unlocked:data.unlocked===true,
  wallet:Math.max(0,Math.floor(Number(data.wallet)||0)),
  owned:Array.isArray(data.owned)?data.owned.filter(k=>Object.hasOwn(HSL_REWARDS,k)):[],
  trail:['sun','blue'].includes(data.trail)?data.trail:'',
  ray:data.ray===true,
  claimed:Array.isArray(data.claimed)?data.claimed.filter(t=>typeof t==="string").slice(-128):[]
 };
 return hslRewardState;
}
function saveHslRewards(){
 try{localStorage.setItem(HSL_REWARD_KEY,JSON.stringify(getHslRewards()));return true;}catch{return false;}
}
function awardHslNormalClear(){
 if(practiceMode||difficulty!=="normal")return false;
 const s=getHslRewards(),id=hslRunToken||newHslRunToken();
 if(s.claimed.includes(id))return false;
 const before={...s,owned:s.owned.slice(),claimed:s.claimed.slice()};
 s.unlocked=true;s.wallet+=Math.max(0,Math.trunc(lynx.coins));s.claimed=[...s.claimed.slice(-127),id];
 if(!saveHslRewards()){hslRewardState=before;return false;}return true;
}
function hslRayEquipped(){
 const s=getHslRewards();
 return !practiceMode&&s.unlocked&&s.ray&&s.owned.includes("ray");
}
function shootHslRay(){
 if(gameState!=="playing"||hslShopOpen||!hslRayEquipped()||hslRayCooldown>0)return false;
 const d=lynx.facing<0?-1:1;
 hslRayShots.push({x:lynx.x+lynx.width*.5+d*15,y:lynx.y+lynx.height*.42,d,life:22});
 hslRayCooldown=70;playSfx('pop',.32);return true;
}
function tickHslRay(){
 if(hslRayCooldown>0)hslRayCooldown--;
 if(!hslRayEquipped()){hslRayShots.length=0;return;}
 const hits=(p,e)=>p.x>=e.x-6&&p.x<=e.x+e.w+6&&p.y>=e.y-4&&p.y<=e.y+e.h+4;
 for(let i=hslRayShots.length-1;i>=0;i--){
   const p=hslRayShots[i];p.x+=p.d*19;p.life--;
   const x=p.x-cameraX;
   artLine('#a0ebff',2.4,[[x-p.d*13,p.y],[x,p.y]]);
   campaignOval('#ffee9b',x,p.y,4,3);
   const e=campaignRoster.find(e=>!e.dead&&e.mode!=="idle"&&hits(p,e));
   let scored=false;
   if(e){e.dead=true;scored=true;lynx.score+=60;}
   if(!scored&&currentLevel===3&&scorpionBoss.active&&hits(p,scorpionBoss))scored=damageScorpionBoss('ray');
   if(!scored&&currentLevel===6&&eagleBoss.active&&hits(p,eagleBoss))scored=damageEagleBoss('ray');
   if(!scored&&getStage(currentLevel).world===4)scored=hitGreeceRay(p,hits);
   if(scored){spawnParticles(p.x,p.y,'#ffe17a',5);playSfx('hit',.27);}
   if(scored||p.life<=0)hslRayShots.splice(i,1);
 }
}
function hslShopButtonSync(){
 const s=getHslRewards(),b=document.getElementById('campaignShopButton');
 if(!b)return;
 const visible=(gameState==="start"||gameState==="win")&&!practiceMode;
 const ray=gameState==="playing"&&hslRayEquipped();
 const key=visible+"|"+s.unlocked+"|"+s.wallet+"|"+ray;
 if(key===hslShopUiKey)return;hslShopUiKey=key;
 b.hidden=!visible;
 b.textContent=s.unlocked?"Replay shop · "+s.wallet+" coins":"Replay shop (locked)";
 const touchRay=document.getElementById('tc-ray');
 if(touchRay)touchRay.hidden=!ray;
}
function renderHslShop(){
 const state=getHslRewards(), container=document.getElementById('campaignShopItems'), info=document.getElementById('campaignShopInfo');
 container.replaceChildren();
 if(!state.unlocked){info.textContent="Clear the full campaign on Normal to unlock the shop and bank your run coins.";return;}
 info.textContent=state.wallet+" banked coins. Items are for campaign replays, not practice runs.";
 for(const [id,item] of Object.entries(HSL_REWARDS)){
   const card=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('p'),b=document.createElement('button');
   const bought=state.owned.includes(id),selected=id==="ray"?state.ray:state.trail===id;
   title.textContent=item.name;desc.textContent=item.detail;b.type='button';
   b.textContent=bought?(selected?"Unequip":"Equip"):item.cost+" coins";
   b.disabled=!bought&&state.wallet<item.cost;
   b.setAttribute('aria-label',(bought?b.textContent:"Buy")+" "+item.name);
   b.addEventListener('click',()=>{
      if(!bought&&state.wallet<item.cost)return;
      const old={...state,owned:state.owned.slice(),claimed:state.claimed.slice()};
      if(!bought){state.wallet-=item.cost;state.owned.push(id);}
      if(id==="ray")state.ray=!selected;else state.trail=selected?"":id;
      if(!saveHslRewards()){hslRewardState=old;renderHslShop();info.textContent="This browser did not save the change.";return;}
      renderHslShop();hslShopButtonSync();
   });
   card.append(title,desc,b);container.append(card);
 }
}
function wireHslShop(){
 const dlg=document.getElementById('campaignShop'),button=document.getElementById('campaignShopButton');
 button.addEventListener('click',()=>{hslShopOpen=true;renderHslShop();dlg.showModal();});
 document.getElementById('campaignShopClose').addEventListener('click',()=>dlg.close());
 dlg.addEventListener('close',()=>{hslShopOpen=false;button.focus();});
}
