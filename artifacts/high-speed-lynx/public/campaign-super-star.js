"use strict";

const SUPER_STAR_BOSS_IDS=new Set([3,6,9,15]);
const superStarDefeated=new Set();
function rememberStarVictory() {
    if(!SUPER_STAR_BOSS_IDS.has(currentLevel))return;
    superStarDefeated.add(currentLevel);
    if(!practiceMode)saveGame();
}
function restoreStarBossVictories(ids) {
    superStarDefeated.clear();
    if(Array.isArray(ids))for(const id of ids)if(SUPER_STAR_BOSS_IDS.has(id))superStarDefeated.add(id);
    applySavedStarVictory();
}
function applySavedStarVictory() {
    if(!superStarDefeated.has(currentLevel))return;
    const b=currentLevel===3?scorpionBoss:currentLevel===6?eagleBoss:currentLevel===9?cityBoss:mechBoss;
    b.hp=0;b.active=false;b.defeated=true;
    if(currentLevel===9){b.laser=null;b.miniDrones=[];}
}
// One contact with the powered-up player ends a normal encounter or boss fight.
// Scripted escape sequences are not combat encounters and still play out.
function superStarTouches(e) {
    return e&&!e.dead&&!e.defeated&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&
        Number.isFinite(e.w)&&Number.isFinite(e.h)&&campaignOverlap(e.x-3,e.y-3,e.w+6,e.h+6);
}
function superStarBurst(x,y,big=false) {
    spawnParticles(x,y,"#FFF3AB",big?24:10);
    spawnParticles(x,y,"#6FEAFF",big?17:5);
    playSfx(big?"boss":"stomp",big?.64:.31);
    if(big)triggerShake(7);
}
function superStarSweep(list, eligible=()=>true) {
    for(let i=list.length-1;i>=0;i--){
        const e=list[i];
        if(!eligible(e)||!superStarTouches(e))continue;
        e.dead=true;list.splice(i,1);lynx.score+=90;
        superStarBurst(e.x+e.w*.5,e.y+e.h*.5);
    }
}
function applySuperStarContacts() {
    if(gameState!=="playing"||lynx.starTimer<=0||CampaignStory.active())return;
    const st=getStage(currentLevel),id=st.id;
    superStarSweep(campaignRoster,e=>
        (e.type!=="sandworm"||e.mode==="active"||(e.mode==="recover"&&e.timer>e.def.recover-13))&&
        (e.type!=="scorpion"||e.mode!=="idle"));
    if(st.world===1){
        superStarSweep(desertObjs,e=>["rat","snake","scorpion","burrower","charger"].includes(e.type)&&
            (e.type!=="burrower"||e.state==="emerged"));
        if(id===3&&scorpionBoss.active&&superStarTouches(scorpionBoss)&&damageScorpionBoss("star"))rememberStarVictory();
    }else if(st.world===2){
        superStarSweep(mtnObjs,e=>["bear","goat","eagle","foxAmbush","pandaCannon"].includes(e.type)&&
            (e.type!=="foxAmbush"||e.state!=="hidden"));
        if(id===6&&eagleBoss.active&&superStarTouches(eagleBoss)&&damageEagleBoss("star"))rememberStarVictory();
    }else if(st.world===3){
        superStarSweep(cityObjs,e=>["drone","bot","turret"].includes(e.type));
        if(id===9&&cityBoss.active){
            for(let i=cityBoss.miniDrones.length-1;i>=0;i--){
                const e=cityBoss.miniDrones[i];
                if(!campaignOverlap(e.x-9,e.y-7,18,14))continue;
                cityBoss.miniDrones.splice(i,1);lynx.score+=45;superStarBurst(e.x,e.y);
            }
            if(superStarTouches(cityBoss))damageCityBoss("star");
        }
    }else if(st.world===4){
        for(const e of greeceEnemies){if(superStarTouches(e))greekFoeDown(e,false);}
        const b=greeceBoss;
        if(b.active&&superStarTouches(b))greekBossHit(b,st,false,true);
    }else if(st.world===5){
        superStarSweep(egyptDefenders);superStarSweep(egyptPhoenixes);
        const b=egyptPhoenix;
        if(id===12&&b.active&&!b.escapeActive&&!b.escaped&&b.state!=="fall"&&b.state!=="rise"&&superStarTouches(b)){
            b.hp=0;b.state="fall";b.timer=56;b.y=Math.min(240,b.y);b.alive=true;
            b.starFelled=true;egyptShots=[];
            if(b.phase===2){b.secondPhaseDown=true;unlockGroundSlam();}
            lynx.score+=550;superStarBurst(b.x+b.w*.5,b.y+b.h*.5,true);
            if(!practiceMode)saveGame();
        }
    }else if(st.world===6){
        superStarSweep(nightfallDrones);superStarSweep(nightfallGroundEnemies);
        const b=mechBoss;
        if(id===15&&b.active&&superStarTouches(b)){
            b.hp=0;b.defeated=true;b.active=false;lynx.score+=1200;
            superStarBurst(b.x+b.w*.5,b.y+b.h*.5,true);playSfx("win",.7);rememberStarVictory();
        }
    }
}
function drawSuperStarHalo() {
    if(lynx.starTimer<=0)return;
    const cx=lynx.x-cameraX+lynx.width*.5,cy=lynx.y+lynx.height*.55,t=frameCount*.11;
    ctx.save();
    const glow=ctx.createRadialGradient(cx,cy,2,cx,cy,31);
    glow.addColorStop(0,"rgba(255,246,172,.38)");glow.addColorStop(1,"rgba(255,195,65,0)");
    ctx.fillStyle=glow;ctx.fillRect(cx-32,cy-32,64,64);
    for(let i=0;i<4;i++){
        const a=t+i*Math.PI/2,x=cx+Math.cos(a)*24,y=cy+Math.sin(a)*20,r=2.1+Math.sin(t+i)*.7;
        ctx.fillStyle=i%2?"#A4F4FF":"#FFF0A3";
        ctx.beginPath();ctx.moveTo(x-r*2,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r*2,y);
        ctx.lineTo(x,y+r);ctx.closePath();ctx.fill();
    }
    ctx.restore();
}
