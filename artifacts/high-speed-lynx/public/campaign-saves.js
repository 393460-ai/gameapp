"use strict";

const CAMPAIGN_SAVE_SLOTS=[1,2,3];
let campaignSaveDialogOpen=false;

function campaignSlotKey(slot){
    // Keep the original key for Save 1. Existing games need no destructive migration.
    return slot===1?SAVE_KEY:`${SAVE_KEY}:slot-${slot}`;
}

function readActiveCampaignSlot(){
    try{
        const slot=Number(localStorage.getItem(`${SAVE_KEY}:active-slot`));
        return CAMPAIGN_SAVE_SLOTS.includes(slot)?slot:1;
    }catch{return 1;}
}

function setActiveCampaignSlot(slot){
    if(!CAMPAIGN_SAVE_SLOTS.includes(slot))return false;
    try{
        const key=`${SAVE_KEY}:active-slot`;
        localStorage.setItem(key,String(slot));
        if(localStorage.getItem(key)!==String(slot))return false;
        activeCampaignSlot=slot;
        return true;
    }catch{return false;}
}

function paintCampaignSaveMenu(){
    const list=document.getElementById("campaignSaveList");
    list.replaceChildren();
    for(const slot of CAMPAIGN_SAVE_SLOTS){
        const data=loadGame(slot,true);
        const st=data?getStage(data.currentLevel):null;
        const row=document.createElement("div"), info=document.createElement("div");
        const title=document.createElement("strong"), desc=document.createElement("p"), button=document.createElement("button");
        row.className="campaign-save-row";
        title.textContent=`Save ${slot}`+(slot===activeCampaignSlot?" · Active":"");
        const diff=data?.difficulty;
        const details=["easy","normal","hard"].includes(diff)?` · ${diff[0].toUpperCase()+diff.slice(1)}`:"";
        desc.textContent=data?.completed?`Campaign cleared${details}`:st
            ?`Act ${st.code} · ${st.name}${details}${data.checkpointResume?.active?" · Checkpoint":""}`
            :"Empty · Starts at Act 1.1";
        info.append(title,desc);
        const stay=slot===activeCampaignSlot&&st&&!data.completed&&!["start","win"].includes(gameState);
        button.type="button";
        button.textContent=stay?"Back to run":data?.completed?"Play again":st?"Continue":"New Game";
        button.setAttribute("aria-label",`${button.textContent}, Save ${slot}`);
        button.addEventListener("click",()=>switchCampaignSave(slot));
        row.append(info,button);list.append(row);
    }
}

function openCampaignSaveMenu(){
    const dialog=document.getElementById("campaignSaveDialog");
    if(practiceMode||dialog.open)return;
    document.getElementById("campaignNewDifficulty").value=difficulty;
    document.getElementById("campaignSaveError").textContent="";
    paintCampaignSaveMenu();
    clearGameInputAndClock();
    campaignSaveDialogOpen=true;
    dialog.showModal();
}

function switchCampaignSave(slot){
    if(practiceMode||!CAMPAIGN_SAVE_SLOTS.includes(slot))return;
    const dialog=document.getElementById("campaignSaveDialog");
    const error=document.getElementById("campaignSaveError");
    const target=loadGame(slot,true), from=activeCampaignSlot;
    if(slot===from&&target&&!target.completed&&!["start","win"].includes(gameState)){
        if(gameState==="paused")gameState=_prevState;
        dialog.close();
        return;
    }
    // Keep the outgoing run's checkpoint even when the player didn't hit Save.
    // During a clear animation or cutscene the last entered act stays saved.
    if(slot!==from&&["playing","paused","intro"].includes(gameState)){
        const result=saveGame();
        if(!result.ok){error.textContent="Couldn't save this run. Your save file was not switched.";return;}
    }
    if(!setActiveCampaignSlot(slot)){
        error.textContent="Couldn't switch save files. Browser storage isn't available.";
        return;
    }
    const chosenDifficulty=document.getElementById("campaignNewDifficulty").value;
    if(target&&!target.completed){
        continueFromSave();
    }else{
        difficulty=["easy","normal","hard"].includes(chosenDifficulty)?chosenDifficulty:"normal";
        const result=startNewCampaign();
        if(!result.ok&&slot!==from){
            setActiveCampaignSlot(from);
            if(loadGame())continueFromSave();else gameState="start";
            paintCampaignSaveMenu();
            error.textContent="Couldn't create the new save file. Your previous save is still there.";
            return;
        }
    }
    dialog.close();
    updateGameActionBar();
}

function wireCampaignSaveMenu(){
    const dialog=document.getElementById("campaignSaveDialog");
    document.getElementById("campaignSaveButton").addEventListener("click",openCampaignSaveMenu);
    document.getElementById("campaignSaveClose").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("close",()=>{
        campaignSaveDialogOpen=false;
        clearGameInputAndClock();
    });
}
