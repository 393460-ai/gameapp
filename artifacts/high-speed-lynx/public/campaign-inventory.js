"use strict";

const CAMPAIGN_POWER_UPS = Object.freeze({
    star: Object.freeze({ key:"Q", name:"Super Star", timer:"starTimer", duration:480, color:"#FFE18D" }),
    magnet: Object.freeze({ key:"M", name:"Magnet", timer:"magnetTimer", duration:420, color:"#E8ADFF" }),
});

let campaignInventory = { star:0, magnet:0, collected:new Set() };
let campaignInventoryButtons = null;

function resetCampaignInventory() {
    campaignInventory = { star:0, magnet:0, collected:new Set() };
}

function serializeCampaignInventory() {
    return {
        star:campaignInventory.star,
        magnet:campaignInventory.magnet,
        collected:[...campaignInventory.collected]
    };
}

function restoreCampaignInventory(data) {
    resetCampaignInventory();
    if (!data || typeof data!=="object") return;
    if (Array.isArray(data.collected)) {
        for (const key of data.collected.slice(0,4096)) {
            if (typeof key!=="string" || !/^\d{1,3}:\d{1,3}$/.test(key)) continue;
            const [stage,slot]=key.split(":").map(Number);
            if (stage>=1 && stage<=STAGES.length && slot>=0 && slot<=999) {
                campaignInventory.collected.add(stage+":"+slot);
            }
        }
    }
    for (const type of Object.keys(CAMPAIGN_POWER_UPS)) {
        const count=data[type];
        if (Number.isSafeInteger(count) && count>=0) {
            campaignInventory[type]=Math.min(count,campaignInventory.collected.size);
        }
    }
}

function campaignPowerUpKey(p) {
    if (!p || !Number.isInteger(p.slot) || p.slot<0 || p.slot>999) return null;
    return currentLevel+":"+p.slot;
}

function isCampaignPowerUpCollected(p) {
    return Boolean(p?.collected || campaignInventory.collected.has(campaignPowerUpKey(p)));
}

function closestCampaignPowerUp() {
    const px=lynx.x+lynx.width*.5, py=lynx.y+lynx.height*.53;
    let closest=null, best=Infinity;
    for (const p of powerUps) {
        if (!Object.hasOwn(CAMPAIGN_POWER_UPS,p.type) || !campaignPowerUpKey(p) || isCampaignPowerUpCollected(p)) continue;
        const bob=Math.sin(frameCount*.07+(p.bobOffset||0))*5;
        const dx=p.x+10-px, dy=p.y+10+bob-py;
        // Use an ellipse rather than exact overlap: near enough to deliberately pick up,
        // but items above another route still need a jump or climb.
        const distance=(dx/51)**2+(dy/62)**2;
        if (distance<=1 && distance<best) { closest=p; best=distance; }
    }
    return closest;
}

function campaignInventoryUsable() {
    if (gameState!=="playing"||CampaignStory.active()) return false;
    return !document.querySelector("dialog[open]");
}

function collectCampaignPowerUp() {
    if (!campaignInventoryUsable()) return false;
    const p=closestCampaignPowerUp();
    if (!p) return false;
    const key=campaignPowerUpKey(p), type=p.type, spec=CAMPAIGN_POWER_UPS[type];
    campaignInventory.collected.add(key);
    campaignInventory[type]++;
    if (!practiceMode && !saveGame().ok) {
        campaignInventory[type]--;
        campaignInventory.collected.delete(key);
        showGameStatus("Couldn’t save this pickup. It’s still available to collect.",true);
        return false;
    }
    p.collected=true;
    playSfx("powerup",.68);
    spawnParticles(p.x+10,p.y+10,spec.color,12);
    showGameStatus(spec.name+" stored · "+spec.key+" to use.",false);
    updateCampaignInventoryButtons();
    return true;
}

function activateCampaignPowerUp(type) {
    if (!campaignInventoryUsable() || !Object.hasOwn(CAMPAIGN_POWER_UPS,type)) return false;
    const spec=CAMPAIGN_POWER_UPS[type];
    if (lynx[spec.timer]>0 || campaignInventory[type]<=0) return false;
    campaignInventory[type]--;
    // Persist the spent charge before applying the effect. Active timers are session-only;
    // reloading cannot repeatedly refresh an activated Star.
    if (!practiceMode && !saveGame().ok) {
        campaignInventory[type]++;
        showGameStatus("Couldn’t save the charge. "+spec.name+" was not used.",true);
        return false;
    }
    lynx[spec.timer]=spec.duration;
    playSfx("powerup",.84);
    spawnParticles(lynx.x+lynx.width*.5,lynx.y+lynx.height*.5,spec.color,23);
    showGameStatus(spec.name+" active.",false);
    updateCampaignInventoryButtons();
    return true;
}

function setCampaignInventoryButtonLabel(button,label,description) {
    if (button.textContent!==label) button.textContent=label;
    if (button.getAttribute("aria-label")!==description) button.setAttribute("aria-label",description);
}

function updateCampaignInventoryButtons() {
    if (!campaignInventoryButtons) {
        const bar=document.getElementById("gameActionBar");
        if (!bar) return;
        const make=(id,key,action)=>{
            const btn=document.createElement("button");
            btn.type="button";btn.id=id;btn.hidden=true;
            btn.setAttribute("aria-keyshortcuts",key);
            btn.addEventListener("click",action);
            bar.appendChild(btn);
            return btn;
        };
        campaignInventoryButtons={
            collect:make("campaignCollectPowerUp","E",collectCampaignPowerUp),
            star:make("campaignUseStar","Q",()=>activateCampaignPowerUp("star")),
            magnet:make("campaignUseMagnet","M",()=>activateCampaignPowerUp("magnet")),
        };
    }
    const buttons=campaignInventoryButtons;
    const playing=campaignInventoryUsable(), p=playing?closestCampaignPowerUp():null;
    // Keep the same footprint while moving to avoid shifting the touch buttons.
    buttons.collect.hidden=!playing;
    buttons.collect.disabled=!p;
    setCampaignInventoryButtonLabel(buttons.collect,p?"Pick up "+CAMPAIGN_POWER_UPS[p.type].name+" · E":"Pick up · E",
        p?"Pick up "+CAMPAIGN_POWER_UPS[p.type].name+" (E)":"Move near a power-up to pick it up (E)");
    for (const type of Object.keys(CAMPAIGN_POWER_UPS)) {
        const button=buttons[type], spec=CAMPAIGN_POWER_UPS[type], count=campaignInventory[type];
        button.hidden=!playing;
        button.disabled=!count || lynx[spec.timer]>0;
        const active=lynx[spec.timer]>0;
        setCampaignInventoryButtonLabel(button,spec.name+" ×"+count+" · "+spec.key,
            spec.name+" ("+spec.key+"), "+count+" stored"+(active?", active":""));
    }
}

function drawCampaignPowerUpPrompt() {
    if (!campaignInventoryUsable()) return;
    const p=closestCampaignPowerUp();
    if (!p) return;
    const label="E / PICK UP  "+CAMPAIGN_POWER_UPS[p.type].name.toUpperCase();
    const x=Math.max(67,Math.min(W-67,p.x+10-cameraX));
    const y=Math.max(90,p.y-15);
    ctx.save();
    ctx.font="bold 10px Arial";
    let w=ctx.measureText(label).width+16;
    ctx.fillStyle="rgba(24,19,33,.9)";ctx.fillRect(x-w/2,y-12,w,17);
    ctx.strokeStyle=CAMPAIGN_POWER_UPS[p.type].color;ctx.lineWidth=1;ctx.strokeRect(x-w/2,y-12,w,17);
    ctx.fillStyle="#FFF2DB";ctx.textAlign="center";ctx.fillText(label,x,y);
    ctx.restore();
}
