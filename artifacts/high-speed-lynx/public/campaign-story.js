/* High Speed Lynx — The Stolen Sunrise
 * The game owns controls and saves. Call start(id) at a narrative trigger,
 * pause gameplay while active(), call update() on fixed ticks and draw(ctx)
 * after the normal scene. Space/Enter advance with input(); Escape skips.
 * input(x,y) also handles taps expressed in canvas/world coordinates.
 * seen() returns completed or explicitly skipped IDs for persistent runs. Reset on a genuinely
 * new run or restore from a slot; never reset on a checkpoint retry.
 */
(() => {
  "use strict";
  const line = (speaker,text,color) => Object.freeze({speaker,text,color});
  const voice = {
    speed:"#8de3ff", story:"#ffd47c", scorpion:"#ffc184", eagle:"#d5ecff",
    guardian:"#f0a1ed", poseidon:"#adf4dd", zeus:"#ffdf86", phoenix:"#ffae8a", mech:"#ffd18c"
  };
  const intro = Object.freeze([
    line("Speed","I race the sunrise every morning. Today it just… stopped.",voice.speed),
    line("The Stolen Sunrise","A thread of daylight slips under the sand. Speed follows it.",voice.story)
  ]);
  const ending = Object.freeze([
    line("The Stolen Sunrise","The mech tears through its own power line. Across the world, the sun begins to rise.",voice.story),
    line("Speed","Rematch tomorrow, sunrise.",voice.speed),
    line("The Stolen Sunrise","Far below, a red feather lifts against the morning wind.",voice.story)
  ]);
  const scenes = Object.freeze({
    opening:intro,
    scorpion:Object.freeze([
      line("Cavern Scorpion","My tunnel was warm before you came. Give back the light, runner!",voice.scorpion),
      line("Cavern Scorpion","Wait. Look at the walls. The light is flowing away from both of us.",voice.scorpion)
    ]),
    eagle:Object.freeze([
      line("Giantwood Eagle","I saw the light leave my nest. Thought it was you climbing after it.",voice.eagle),
      line("Giantwood Eagle","Then I saw an old road in the sky. Every missing ray went down it, straight to that neon tower.",voice.eagle)
    ]),
    guardian:Object.freeze([
      line("Tower Guardian","Cute speed, little lynx. Too bad you raced all the way up here just to watch me keep morning locked down.",voice.guardian),
      line("Tower Guardian","Nightfall tapped the old roads and wired daylight straight into my grid. I'm literally running on stolen dawn.",voice.guardian),
      line("Speed","Cool. Guess I'm unplugging you.",voice.speed)
    ]),
    poseidon:Object.freeze([
      line("Poseidon","I blamed the storm. But your missing daylight runs beneath my sea, against the tide.",voice.poseidon),
      line("Poseidon","You want my passage? First show me you can cross water that fights back.",voice.poseidon)
    ]),
    zeus:Object.freeze([
      line("Zeus","I will seal the roads. Athens keeps the light it has left. The rest can fend for itself.",voice.zeus),
      line("Speed","Athens isn't the whole sky. If you close one road, I'll find another.",voice.speed)
    ]),
    phoenix:Object.freeze([
      line("Giza Phoenix","This is the last flame Nightfall hasn't taken. You won't touch it.",voice.phoenix),
      line("Speed","I'm going after the machine, not your flame.",voice.speed),
      line("Giza Phoenix","That's what I thought the first runner meant. Show me.",voice.phoenix)
    ]),
    mech:Object.freeze([
      line("Nightfall Mech","I didn't put out the sun. I put it to work. Every dawn belongs to Nightfall now.",voice.mech),
      line("Speed","Then let's see how well your city runs without that cable.",voice.speed)
    ]),
    ending
  });
  const routes=Object.freeze({
    "1-2":["DUNES TO FOOTHILLS","The stolen light snakes under the foothills. Speed follows it into the mountains."],
    "2-3":["FOREST TO SKYLINE","From the eagle's nest, Speed heads for the neon tower."],
    "3-4":["SKYLINE TO SACRED GROVE","Speed follows the tower's stolen daylight down an ancient road to Greece."],
    "4-5":["FROM ROME TO GIZA","With the roads closing behind him, Speed leaves Rome for the last flame in Giza."],
    "5-6":["PYRAMID ESCAPE","Speed reaches Nightfall on one heart. The phoenix is still behind him."]
  });
  const completed=new Set();
  let current=null, currentId=null, index=0, chars=0, skipBounds=null;
  function active(){return current!==null;}
  function reset({seen:saved=[]}={}){
    current=currentId=null;index=chars=0;skipBounds=null;completed.clear();
    if(Array.isArray(saved))for(let id of saved){
      if(id==="intro")id="opening";
      if(typeof id==="string"&&Object.hasOwn(scenes,id))completed.add(id);
    }
  }
  function seen(){return [...completed];}
  function start(id){
    if(id==="intro")id="opening";
    if(id==="mecha")id="mech";
    if(id==="cyber")id="guardian";
    if(active()||!Object.hasOwn(scenes,id)||completed.has(id))return false;
    currentId=id;current=scenes[id];index=0;chars=3;skipBounds=null;
    return true;
  }
  function skip(){
    if(!active())return false;
    completed.add(currentId);current=currentId=null;index=chars=0;skipBounds=null;
    return true;
  }
  function update(){
    if(!active())return false;
    chars=Math.min(current[index].text.length,chars+1.8);
    return true;
  }
  function input(x,y){
    if(!active())return false;
    if(skipBounds&&Number.isFinite(x)&&Number.isFinite(y)&&
       x>=skipBounds.x&&x<=skipBounds.x+skipBounds.w&&
       y>=skipBounds.y&&y<=skipBounds.y+skipBounds.h)return skip();
    const text=current[index].text;
    if(chars<text.length)chars=text.length;
    else if(index+1<current.length){index++;chars=3;}
    else skip();
    return true;
  }
  function worldOf(v){
    if(v&&typeof v==="object")v=v.code??v.world;
    const m=String(v??"").match(/^([1-6])(?:\.[1-9][0-9]*)?$/);
    return m?Number(m[1]):0;
  }
  function travel(fromCode,toCode){
    const route=routes[`${worldOf(fromCode)}-${worldOf(toCode)}`];
    return route?{title:route[0],subtitle:route[1],speaker:"The Stolen Sunrise",text:route[1]}:null;
  }
  function rounded(c,x,y,w,h,r){
    r=Math.max(0,Math.min(r,w*.5,h*.5));
    c.beginPath();
    c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
  }
  function wrap(c,text,max){
    const rows=[];
    let row="";
    for(const word of text.split(" ")){
      const sample=row?`${row} ${word}`:word;
      if(!row||c.measureText(sample).width<=max)row=sample;
      else{rows.push(row);row=word;}
    }
    if(row)rows.push(row);
    return rows;
  }
  function draw(c,{width=c.canvas.width,height=c.canvas.height,displayWidth=c.canvas.clientWidth||width}={}){
    if(!active())return false;
    const msg=current[index],w=width,h=height;
    const ratio=Math.max(1,Math.min(3,w/Math.max(275,displayWidth)));
    // A shrinking CSS canvas needs larger logical lettering, not a narrower card.
    let unit=Math.min(ratio,Math.min(w/275,h/158));
    const family="system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    let margin,pad,ps,px,textSize,lineH,labelSize,labelH,rows,panelH;
    c.save();c.textAlign="left";c.textBaseline="top";c.lineJoin="round";
    for(let attempt=0;attempt<4;attempt++){
      margin=13*unit;pad=13*unit;ps=Math.min(w-margin*2,644*unit);px=(w-ps)*.5;
      textSize=16*unit;lineH=21*unit;labelSize=11*unit;labelH=23*unit;
      c.font=`600 ${textSize}px ${family}`;
      rows=wrap(c,msg.text,ps-pad*2);
      panelH=pad*2+labelH+rows.length*lineH+34*unit;
      if(panelH+margin*2<=h||attempt===3)break;
      unit*=Math.max(.72,(h-2)/(panelH+margin*2));
    }
    const py=Math.max(margin,Math.min(h-panelH-margin,h*.49));
    c.fillStyle="#080c17a6";c.fillRect(0,0,w,h);
    rounded(c,px,py,ps,panelH,10*unit);
    const pane=c.createLinearGradient(0,py,0,py+panelH);
    pane.addColorStop(0,"#202a3c");pane.addColorStop(1,"#111927");
    c.fillStyle=pane;c.fill();c.strokeStyle="#728398";c.lineWidth=Math.max(1,unit*.7);c.stroke();
    c.fillStyle=msg.color;rounded(c,px+pad,py+pad-3*unit,18*unit,2.5*unit,1.3*unit);c.fill();
    c.font=`800 ${labelSize}px ${family}`;
    c.fillText(msg.speaker.toUpperCase(),px+pad,py+pad+4*unit);
    c.font=`600 ${textSize}px ${family}`;c.fillStyle="#fff9e9";
    const by=py+pad+labelH;
    let shown=Math.floor(chars);
    for(let r=0;r<rows.length&&shown>0;r++){
      const clip=rows[r].slice(0,shown);
      c.fillText(clip,px+pad,by+r*lineH);
      shown-=rows[r].length+1;
    }
    const footY=py+panelH-pad-19*unit;
    c.fillStyle="#a7bac9";c.font=`600 ${11*unit}px ${family}`;
    const mobile=displayWidth<560;
    const prompt=mobile?"Tap to continue":"Space / Enter";
    c.fillText(prompt,px+pad,footY+4*unit);
    const skipW=mobile?57*unit:81*unit,skipH=25*unit,sx=px+ps-pad-skipW,sy=footY-2*unit;
    rounded(c,sx,sy,skipW,skipH,6*unit);c.fillStyle="#324359";c.fill();
    c.textAlign="center";c.fillStyle="#f7e6bd";c.font=`700 ${11*unit}px ${family}`;
    c.fillText(mobile?"Skip":"Esc · Skip",sx+skipW*.5,sy+6*unit);
    if(ps>270*unit){
      const cx=px+ps*.5-currDiff(current.length,unit);
      for(let i=0;i<current.length;i++){
        rounded(c,cx+i*10*unit,footY+10*unit,5*unit,4*unit,2*unit);
        c.fillStyle=i===index?msg.color:"#61738b";c.fill();
      }
    }
    // Expand the tap affordance vertically to make the skip target easier to hit.
    skipBounds={x:sx-8*unit,y:sy-10*unit,w:skipW+16*unit,h:skipH+20*unit};
    c.restore();
    return true;
  }
  function currDiff(count,unit){return (count-1)*5*unit+2.5*unit;}
  window.CampaignStory=Object.freeze({active,start,update,input,skip,draw,reset,seen,travel,intro,opening:intro,ending});
})();
