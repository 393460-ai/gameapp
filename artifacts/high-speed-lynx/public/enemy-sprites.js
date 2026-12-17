"use strict";
// 56 × 42 sprite space; art may overscan, but gameplay hitboxes stay unchanged.
// Paths/palettes are shared across frames; gait and tells are picked by the simulation.
const ENEMY_PATHS=new Map();
function esPath(s){
 if(!ENEMY_PATHS.has(s)){
  // Animated limb paths are transient; bound the cache for long sessions.
  if(ENEMY_PATHS.size>=1600)ENEMY_PATHS.delete(ENEMY_PATHS.keys().next().value);
  ENEMY_PATHS.set(s,new Path2D(s));
 }
 return ENEMY_PATHS.get(s);
}
function esShade(y,h,top,mid,bottom){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(.48,mid);g.addColorStop(1,bottom);return g;}
function esFill(s,paint,line="#172138",w=1.8){const p=esPath(s);ctx.fillStyle=paint;ctx.fill(p);if(line){ctx.lineWidth=w;ctx.strokeStyle=line;ctx.stroke(p);}}
function esTrace(s,paint,w=1.9){ctx.strokeStyle=paint;ctx.lineWidth=w;ctx.stroke(esPath(s));}
function esOval(x,y,rx,ry,paint,line=null,w=1.7,r=0){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,r,0,Math.PI*2);ctx.fillStyle=paint;ctx.fill();
 if(line){ctx.strokeStyle=line;ctx.lineWidth=w;ctx.stroke();}
}
function esLamp(x,y,r,color){
 ctx.save();ctx.globalAlpha=.28;esOval(x,y,r*1.65,r*1.65,color);ctx.restore();
 esOval(x,y,r,r,color);esOval(x-.7,y-.85,r*.34,r*.34,"#fff8db");
}
function esBolt(x,y,r=1.25){esOval(x,y,r,r,"#92acb2","#253044",.65);}
const ENEMY_ART={
 beetle(e,t,warm){
  ctx.save();
  if(e.mode==="active"){ctx.translate(26,28);ctx.rotate(t*.42);ctx.translate(-26,-28);}
  for(let i=0;i<3;i++){
   const x=15+i*8,d=Math.sin(t*.72+i*2)*3.2;
   ctx.beginPath();ctx.moveTo(x,32);ctx.lineTo(x-4+d,37);ctx.lineTo(x+2+d,40);ctx.strokeStyle="#382339";ctx.lineWidth=3;ctx.stroke();
   ctx.beginPath();ctx.moveTo(x+1,32);ctx.lineTo(x-1+d,36);ctx.strokeStyle="#ca804f";ctx.lineWidth=1;ctx.stroke();
  }
  const red=esShade(6,32,"#ffc77c","#bd5443","#542946");
  esFill("M6 28C7 16 16 9 26 9C37 9 44 15 46 29C44 37 15 39 8 33Z",red,"#412941",2.5);
  esFill("M36 20C42 16 50 19 52 25C55 32 47 36 40 34Z",esShade(19,16,"#aa7463","#684254","#2d263e"));
  esTrace("M25 10C28 17 29 26 27 36","#69344a",2.2);
  esTrace("M9 25C11 17 17 14 21 13","#ffdc9b",2.2);
  for(const [x,y] of [[14,25],[20,30],[32,18],[36,24]])esOval(x,y,2.5,2.2,"#733946");
  esTrace("M42 21Q43 15 47 13 M48 22Q51 17 55 19","#301d36",2);
  esLamp(47,26,2.6,warm?"#ff9263":"#ffc651");
  ctx.restore();
 },
 frog(e,t,warm){
  const h=warm?5+Math.sin(t*.69)*1.2:0;ctx.save();ctx.translate(0,-h);
  esFill("M15 26Q2 24 3 32Q4 39 12 38L25 33Q28 29 21 27Z",esShade(20,20,"#5aa889","#3b776d","#26495a"));
  esFill("M11 35Q4 37 6 40L17 40L22 37L25 40L33 40L34 36Z","#7cae74","#294957");
  esFill("M9 28C9 13 24 12 34 17C39 9 51 10 54 19C58 28 49 36 36 37C24 41 13 36 9 28Z",esShade(10,30,"#b7e6a0","#5eaa83","#315568"));
  esFill("M25 27Q34 23 47 24Q56 26 52 31Q48 38 29 36Q23 33 25 27Z",esShade(24,15,"#fff1c4","#dccb71","#96a468"),"#4c6d60",1);
  esOval(39,14,6,6,"#d8df86","#365653");esOval(39.5,14,2.9,4.1,"#263e4c");esOval(41,12.5,1.4,1.3,"#ffefd0");
  esOval(50,17,5.2,5.3,"#d8df86","#365653");esOval(50.8,17,2.6,3.7,"#263e4c");
  esTrace("M20 26Q23 17 30 18 M39 29Q47 29 53 25","#3b675e",1.7);
  for(const [x,y] of [[18,25],[23,21],[25,29],[31,23]])esOval(x,y,1.9,1.5,"#3d7d73");
  esFill("M40 34Q41 38 37 41L49 41L52 38L55 40L57 38L51 33Z","#91c68b","#3c6661",1.2);
  ctx.restore();
 },
 scorpion(e,t,warm){
  if(e.mode==="idle"||e.mode==="tell"){
   const a=e.mode==="tell"?1-e.timer/e.def.tell:0;
   esFill("M2 39Q9 36 15 35Q22 31 28 34Q34 27 44 35Q49 37 56 39Z",esShade(28,14,"#f1b982","#ab725f","#59394b"),"#654458",1.2);
   esTrace("M8 38L18 37L24 33L27 37L34 37L39 33L43 37L49 38","#5e394d",1.2);
   if(a>.35){esLamp(30,35,1.7,"#ffe16a");esLamp(36,34,1.8,"#ffe16a");}
   for(let i=0;i<6;i++){const x=7+i*8,y=36-Math.abs(Math.sin(t*.29+i))*a*10;esOval(x,y,2.3,1.3,"#eeb487be");}return;
  }
  esTrace("M18 29Q3 25 6 12Q8 4 18 8Q23 10 22 16","#3b2439",6.4);
  esTrace("M18 28Q4 24 8 12Q10 6 18 9Q21 12 21 16","#c66b62",3.2);
  esFill("M16 8Q23 3 26 10L22 18L19 14Z","#eea475","#5d3c53",1.1);
  for(let i=0;i<4;i++){const x=12+i*6,f=Math.sin(t*.7+i)*3;ctx.beginPath();ctx.moveTo(x,31);ctx.lineTo(x-5+f,36);ctx.lineTo(x+1+f,40);ctx.strokeStyle="#532d45";ctx.lineWidth=2;ctx.stroke();}
  esFill("M9 29Q17 18 31 21Q43 21 45 31L37 36L16 35Z",esShade(18,20,"#ef977d","#c25b61","#6d3d58"),"#492e48",2);
  for(const x of [18,24,30]){ctx.beginPath();ctx.moveTo(x,22);ctx.quadraticCurveTo(x+5,27,x+2,35);ctx.strokeStyle="#773e56";ctx.lineWidth=1.4;ctx.stroke();}
  esFill("M37 29Q44 22 55 25L57 29L50 29L57 35Q51 39 41 35Z",esShade(23,15,"#ffbd83","#c66963","#764253"),"#492e48",1.5);
  esLamp(39,27,2.2,"#ffe496");
 },
 goat(e,t,warm){
  const gait=e.mode==="active"?6:1.5;
  for(let i=0;i<4;i++){const x=13+i*7,k=Math.sin(t*.54+i*2)*gait;ctx.beginPath();ctx.moveTo(x,28);ctx.lineTo(x-2+k*.55,34);ctx.lineTo(x+k,39);ctx.strokeStyle=i%2?"#a6acaa":"#657987";ctx.lineWidth=4.1;ctx.stroke();esOval(x+k+1,39,3.5,1.8,"#28364a");}
  esFill("M7 19Q1 16 3 11L12 16Q25 10 36 18Q39 25 32 30Q19 34 10 29Z",esShade(12,21,"#fff3cc","#c9beb0","#758e97"),"#3a5064");
  const dip=warm?3:0;ctx.save();ctx.translate(0,dip);
  esFill("M27 20Q30 10 35 10Q44 6 51 15L55 23L50 29L42 29L40 34L36 27Q30 26 27 20Z",esShade(10,24,"#fff1cb","#d6c9b6","#84919b"),"#3a5064",1.8);
  esFill("M38 13Q34 7 32 3Q39 3 43 13L41 15Z","#ba936e","#493d4a");
  esFill("M45 13Q44 4 39 1Q48 0 50 12L48 15Z","#d9a779","#493d4a");
  esFill("M34 17L27 14L25 17L33 21Z","#c5a991","#5f5862",1.1);
  esOval(45,17,2.6,2.3,"#243344");esOval(45.7,16.4,.8,.7,"#fff2cd");esOval(52,24,2,1.2,"#475365");
  esTrace("M47 28L50 27 M13 20Q20 17 26 18","#fff2d6",1.3);ctx.restore();
 },
 hawk(e,t,warm){
  const lift=warm?-2:Math.sin(t*.43)*6,m=26;
  esFill("M26 26L13 34L6 34L13 25L4 30L1 26L15 19Z","#714a4b","#3c2a44");
  ctx.save();ctx.translate(0,lift);
  esFill("M27 23C19 20 12 14 1 11Q11 8 22 11Q31 13 35 20L32 29L29 23L25 27L23 22L20 25L19 20L15 21Z",esShade(8,21,"#e6b992","#9f6451","#58354d"),"#402c48");
  esTrace("M6 12Q17 13 22 17 M17 16L23 23 M22 16L28 22","#efc199",1);ctx.restore();
  esFill("M15 23Q21 17 32 17Q34 11 42 12Q49 12 48 19Q55 19 54 25L49 25L47 29Q42 29 40 25Q31 33 19 28Z",esShade(11,21,"#edd4a5","#b27758","#674450"),"#422e46");
  esFill("M47 19Q55 20 56 24Q56 28 52 29L52 25L48 24Z","#dfaa59","#5b4050",1.1);
  esTrace("M27 22Q31 24 39 23 M29 26L36 25","#eec79d",1.25);
  esLamp(44,17,2.0,warm?"#ff9d72":"#ffe1a1");
 },
 skate(e,t,warm){
  esOval(16,33,10,8,"#18273b","#10182c",1.6);esOval(40,33,10,8,"#18273b","#10182c",1.6);
  esOval(16,33,5,5,"#304f73","#82a8c6",1.2);esOval(40,33,5,5,"#304f73","#82a8c6",1.2);
  for(const x of [16,40]){ctx.save();ctx.translate(x,33);ctx.rotate(t*.65);esTrace("M-4 0H4 M0-4V4","#97bad3",1.1);ctx.restore();}
  esFill("M4 29L11 23L20 17L27 7L39 7L49 16L53 27L46 32H11Z",esShade(6,27,"#add9ed","#6767b2","#32335e"),"#212343",2);
  esFill("M24 16L30 10L40 10L46 15L41 19H26Z","#2e365e","#82bdf2",1.1);
  esFill("M9 25L16 21L46 21L51 25L46 28H9Z","#445580",null);esLamp(48,23,2.8,warm?"#fff7b8":"#80efff");
  esTrace("M14 27L33 27","#85dffc",1.7);esBolt(21,25);
 },
 salvage(e,t,warm){
  esFill("M7 27H44Q51 29 50 37Q47 42 12 41Q5 40 5 34Z","#2c2b43","#1d2538",2.3);
  for(const x of [13,23,33,43]){esOval(x,35,3.2,3.2,"#8a8588");esOval(x,35,1.5,1.5,"#443b49");}
  esTrace("M10 29L44 29 M9 39L45 39","#62606e",1.4);
  esFill("M10 27L11 14L18 7L34 7L42 14V27L38 31H14Z",esShade(6,25,"#b5a896","#a17865","#594a56"),"#372f43");
  esFill("M18 11L33 11L36 16L33 20H18Z","#414358","#9caaad",1.15);
  esTrace("M34 22L43 18L47 21","#c29a6d",2.4);
  ctx.save();ctx.translate(43,18);ctx.rotate(warm?-.13:.10);
  esFill("M0 3L6 0L8 13L15 15L14 20L6 20L0 14Z",esShade(0,20,"#ceaa86","#8b776a","#3d3d50"),"#362c43",1.5);
  esTrace("M5 17H13","#f5bd70",1.4);ctx.restore();
  esLamp(14,23,2.4,warm?"#fff1ab":"#ffae74");
 },
 lift(e,t,warm){
  esTrace("M8-8L10 40 M47-8L45 40","#4b5066",2.4);
  esTrace("M9-8L11 38 M48-8L46 39","#b9b7ad80",.8);
  esFill("M11 7L17 3H39L46 8V32L39 37H17L10 32Z",esShade(0,40,"#bdcfd6","#6e8098","#3b3c62"),"#242845",2);
  esFill("M17 10H39L41 14V29L38 32H17L15 29V14Z","#35435f","#a2bac1",1.1);
  esTrace("M27 11V30 M19 30L36 12","#788fa7",1);
  esLamp(23,19,2.9,warm?"#fff5ad":"#b8d7ff");esLamp(32,19,2.9,warm?"#fff5ad":"#b8d7ff");
  for(const [x,y] of [[13,32],[43,32],[13,9],[43,9]])esBolt(x,y);
 },
 sentry(e,t,warm){
  const asleep=e.mode==="idle",stride=e.mode==="active"?Math.sin(t*.7)*5:0;
  ctx.save();ctx.translate(0,asleep?1:0);
  esFill("M12 40L15 32L18 25H36L39 33L43 40H34L30 34L27 32L24 36L21 40Z",esShade(24,16,"#ccac7e","#9e7e68","#634b4c"),"#4a3b45");
  if(e.mode==="active"){esTrace("M20 33L"+(16+stride)+" 39 M34 33L"+(39-stride)+" 39","#57444b",3);}
  esFill("M11 28L14 14L20 12H33L40 15L44 28L36 33H21Z",esShade(12,21,"#d9bd8a","#aa8d72","#69544d"),"#574550",1.8);
  esFill("M15 17L15 8L21 1L34 1L41 7L41 17L34 22L23 22Z",esShade(1,22,"#f0d59d","#c5a87e","#886b5f"),"#634c53",1.9);
  esTrace("M20 7L24 4M34 5L39 9 M17 18L24 18 M31 18L39 18 M25 23L30 27L34 23","#785c58",1.25);
  esOval(24,12,2.8,1.65,asleep?"#655347":"#ffe171");esOval(33,12,2.8,1.65,asleep?"#655347":"#ffe171");
  esFill("M38 19Q48 18 53 22L52 32L46 38L39 33L37 25Z",esShade(18,21,"#ecca8c","#b59171","#755459"),"#563c4c",1.5);
  esTrace("M44 24L48 23L51 26L48 30L44 30L42 27Z","#f5d396",1.15);ctx.restore();
 },
 // These five share the same outline, shadow value and warm rim light as the campaign roster.
 scarab(e,t,warm){
  const rolled=e.mode==="active",pulse=Math.sin(t*.58);
  ctx.save();
  if(rolled){ctx.translate(28,25);ctx.rotate(t*.28);ctx.translate(-28,-25);}
  const dark="#17283f",shell=esShade(7,30,warm?"#dafbff":"#9bebff","#287ac1","#193259");
  for(let i=0;i<6;i++){
   const x=12+i*6,step=Math.sin(t*.62+i*2.7)*(rolled?1:3);
   esTrace(`M${x} 29l${-4+step} 5 ${-3+step*.3} 4`,dark,3.4);
   esTrace(`M${x} 29l${-4+step} 5`,"#487bb1",1.35);
  }
  esFill("M6 29C3 19 10 10 19 8Q27 3 37 7Q46 9 47 23L45 34Q31 40 14 36Z",shell,dark,2.35);
  esFill("M26 8Q36 3 41 9Q45 11 45 23L40 31Q34 34 30 30Q34 20 26 8Z",esShade(6,26,"#97eaff","#4b9cd2","#204671"),"#214369",1.45);
  esTrace("M19 9Q28 14 29 26L25 36 M8 24Q13 13 20 12 M12 28Q16 20 24 19","#7bcee9",1.15);
  esFill("M38 21Q42 16 49 18L54 21L55 30L49 35L42 33L39 29Z",esShade(17,19,"#89d8eb","#3a79aa","#1d3657"),dark,1.65);
  esTrace("M43 20Q45 11 50 12M50 21Q53 14 56 16","#35557c",2.1);
  esFill("M51 26L58 22L56 29L52 32Z","#94e1da",dark,1);
  esLamp(48,24,1.65,warm?"#ffe090":"#a7ffef");
  if(warm)esTrace(`M8 ${17+pulse}Q15 5 29 6`,"#fff6bb",1.8);
  ctx.restore();
 },
 sandworm(e,t,warm){
  const hidden=e.mode==="idle",strike=e.mode==="active";
  const progress=warm?Math.max(0,1-e.timer/(e.def.tell||1)):1;
  esFill("M0 41Q7 34 15 35Q24 29 30 35Q39 33 43 37Q52 35 57 41Z",esShade(31,12,"#f4c88b","#b48068","#654555"),"#654255",1.25);
  for(let i=0;i<6;i++){
   const x=6+i*8,y=39-(hidden?1:8)*Math.abs(Math.sin(t*.4+i));esOval(x,y,i%2?2.2:3.2,1.2,"#ffd995b8");
  }
  if(hidden){esTrace("M15 36L21 35L25 37L31 34L37 37L42 37","#6d4857",1.3);return;}
  ctx.save();ctx.translate(0,warm?14*(1-progress):0);ctx.rotate(strike?.17:0);
  const sand=esShade(3,37,"#fbe2a7","#ba775b","#633c51");
  esFill("M11 41Q10 33 16 28Q20 23 17 18L36 14Q42 24 35 29Q28 33 29 42Z",sand,"#4c2d46",2.25);
  for(const p of ["M13 35Q23 37 31 31","M17 28Q24 31 35 25","M19 20Q28 25 37 19"])esTrace(p,"#794854",2.7);
  for(const p of ["M14 34Q21 35 29 31","M17 27Q25 29 32 24","M19 19Q25 22 33 18"])esTrace(p,"#e4a67b",1);
  esFill("M17 20C9 11 15 3 24 1Q37-3 43 4L49 8Q55 12 49 20L44 23L31 23Z",sand,"#4c2d46",2.2);
  esFill(strike?"M33 9Q46 4 54 9L55 16Q50 24 41 24L36 21Z":"M36 11Q46 8 51 12L47 20L38 21Z","#442139","#743e50",1.25);
  for(const x of [39,44,49]){
    esFill(`M${x} 9l4 1 -2 5Z M${x} 21l4-1 -3-3Z`,"#ffe9bc",null);
  }
  esTrace("M17 10Q21 2 31 3M21 13Q24 9 28 8","#ffe2a6",1.3);
  esLamp(30,9,1.95,warm?"#fff490":"#e7a35b");ctx.restore();
 },
 tyrant(e,t,warm){
  const run=e.mode==="active",h=warm?1:Math.sin(t*(run?.45:.2))*.8;
  const body=esShade(5,34,"#b9c48e","#687b69","#324052"),near=esShade(20,20,"#839875","#4a695f","#313e50"),line="#243247";
  ctx.save();ctx.translate(0,h);
  esFill("M34 25Q25 34 22 30Q15 35 8 31Q2 29-4 21Q9 25 15 21Q21 16 27 19Z",body,line,1.7);
  for(let i=0;i<2;i++){
    const stride=Math.sin(t*.53+i*Math.PI)*(run?4:1),x=28+i*5;
    ctx.save();ctx.translate(x,26);ctx.rotate(stride*.08);
    esFill("M-5-5Q4-7 6 0L3 6L6 10L11 12L11 15L2 15L-2 10L-4 6L-7 1Z",i?near:"#465365",line,1.3);
    esTrace("M-3 0L0 5L3 9M5 13h5",i?"#a9ad79":"#77817c",.65);ctx.restore();
  }
  esFill("M15 22Q15 16 21 14Q26 12 34 13L39 8L45 9L47 16L40 24Q39 32 27 33Q20 32 15 28Z",body,line,1.75);
  esFill("M26 30Q36 25 38 16L43 14L45 19L40 28L35 32Z","#a3a481","#4d625d",.7);
  for(const [x,y] of [[17,21],[19,22],[21,19],[23,18],[24,24],[28,18],[30,23],[34,17],[36,20],[14,24],[11,26]]){
    esTrace(`M${x} ${y}l2-1 1 .7`,"#a0af85",.65);
  }
  esTrace("M38 22L40 26L44 25 M39 23L42 27L45 26",line,1.5);
  const jaw=warm||run?4:1;ctx.save();ctx.translate(41,8);ctx.rotate(warm?-.13:run?.13:0);
  esFill("M-4 4Q-3-3 3-5L11-5Q17-4 19-1L19 4L14 7L5 8L1 11L-4 9Z",body,line,1.6);
  esFill(`M4 6L16 4L17 ${6+jaw}L13 ${9+jaw}L5 ${10+jaw}L1 10Z`,"#422b42",line,1);
  esFill(`M2 11Q11 ${12+jaw} 17 ${8+jaw}L17 ${10+jaw}Q13 ${14+jaw} 6 ${14+jaw}Z`,near,line,.9);
  for(let j=0;j<4;j++)esFill(`M${7+j*2.3} ${7-j*.45}l2-.3 -1.1 2.2Z`,"#ffedc5",null);
  esTrace("M3 0L8-1L13 0M11 2L16 1","#c4cb93",.95);
  esLamp(8,1,1.4,warm?"#fff39c":"#e7b961");esOval(16,1.8,.8,.6,"#233248");ctx.restore();
  if(run)for(let i=0;i<3;i++)esOval(6-i*3,39-i*.7,2.7,1.15,"#eac78e99");
  ctx.restore();
 },
 ibis(e,t,warm){
  const flight=e.mode==="active",wing=warm?-.54:Math.sin(t*.35)*(flight?.63:.35);
  const edge="#243146",paper=esShade(1,34,"#fff8d9","#dedac7","#87929a"),
        slate=esShade(4,24,"#add4d1","#597d87","#263d51");
  esFill("M21 23L5 26L3 31L21 28L12 37L22 33L30 23Z",slate,edge,1.6);
  ctx.save();ctx.translate(27,25);ctx.rotate(wing);
  esFill("M-3 1Q-12-7-24-14Q-12-15-2-10Q6-6 7 3L4 9L0 6L-2 8L-6 4L-9 5L-12 1Z",paper,edge,1.65);
  esFill("M-24-14Q-16-14-9-11L-9-7L-5-4L-7 2L-11 1Z",slate,"#405162",1);
  esTrace("M-16-11L-6-5M-10-8L1 0","#fcf3d3",1);ctx.restore();
  esFill("M15 25Q21 17 32 20Q32 8 40 7Q46 5 48 11L46 16Q40 17 39 14Q37 19 40 25Q37 35 26 33Q20 33 15 25Z",paper,edge,1.6);
  esFill("M38 9Q42 5 48 8L50 12L47 17L42 16L39 18L38 15Z",slate,edge,1);
  esFill("M48 11Q59 10 59 18Q58 24 54 25Q57 18 48 15Z","#e4a362","#684151",1.22);
  esTrace("M26 30L30 35L36 35 M31 31L36 34L40 33","#ad735e",1.3);
  esTrace("M22 24Q28 25 32 23 M21 26Q27 29 33 26","#a6a798",1.12);
  esLamp(46,11,1.6,warm?"#ffdf72":"#9ae8e4");
  if(warm){
    for(let i=0;i<4;i++){const a=t*.25+i*1.5;esOval(53+Math.cos(a)*6,25+Math.sin(a)*3,1.5,1,"#ffde8ac8");}
  }
 },
 jackal(e,t,warm){
  const run=e.mode==="active",dip=(warm?3:0)+Math.sin(t*.41)*.75;
  const stone=esShade(7,34,"#f2d29e","#ab8067","#654856"),edge="#41364b";
  ctx.save();ctx.translate(0,dip);
  const step=Math.sin(t*.62)*(run?5:1);
  esFill("M13 23Q4 22 3 14Q2 7 6 6Q6 16 15 15L18 18Z",stone,edge,1.4);
  for(let i=0;i<4;i++){
    const x=15+i*8,d=step*(i%2?-1:1);
    esFill(`M${x} 24l4 2 ${d} 6 2 5 3 1 -1 3 -6-1 -2-5 ${-d} -4Z`,i%2?stone:"#906f66",edge,1.2);
  }
  esFill("M9 22Q8 16 16 14Q26 17 33 13Q39 9 45 12L49 18Q46 25 39 28L29 30L19 27L12 29Z",stone,edge,1.7);
  esFill("M34 17L36 9L34 1L37-1L44 9L46 12L48 9L53 12L57 14L55 18L49 22L44 22L40 26Z",stone,edge,1.65);
  esFill("M41 10L45 1L47 2L47 10Z",stone,edge,1.15);
  esFill("M39 10L36 2L41 10Z","#754c54",null);
  esFill("M55 13L58 14L56 16L54 16Z","#463548",null);
  esTrace("M11 20L19 18L23 20L27 17L32 18M13 24L19 24L23 26M28 22L34 20L35 23M43 17L46 20L52 18","#77505a",1.02);
  esTrace("M15 16L19 17 M29 16L32 15 M41 12L46 13","#ffdfad",1.1);
  esTrace("M38 12L36 18L39 23","#408894",2.55);esTrace("M38 13L37 20","#a1ece1",.9);
  esLamp(48,14,1.35,warm?"#fff18b":"#b0f5e7");
  if(warm){esFill("M49 19L55 18L54 22L50 24L46 23Z","#63405a",edge,.72);esFill("M51 19L53 19L52 21Z","#ffe5b8",null);}
  ctx.restore();
 },
 crowdBot(e,t,warm){
  esFill("M13 30L7 35L9 40H23L25 36L24 32H32L34 38H47L49 35L41 28Z","#3d526f","#24364f",2);
  esFill("M11 28V16L17 10L37 10L46 17V29L38 34H20Z",esShade(8,26,"#acc3ca","#688e9f","#35526e"),"#273b52",2);
  esFill("M17 12V6Q27 0 37 6V12L33 17H22Z",esShade(2,17,"#d4e3df","#829da5","#526e86"),"#294056",1.7);
  esFill("M22 8H34V13H22Z","#293e55",null);
  esLamp(29,10,2,warm?"#ffe5ad":"#afd8eb");
  esFill("M38 17L49 16L54 21L53 28L49 32H40L36 26Z",esShade(16,16,"#fde6ba","#c18d70","#685776"),"#58445b",1.5);
  esTrace("M43 20H48L51 23L48 28H43L40 24Z",warm?"#fff2b8":"#f6be8b",1.3);esBolt(15,24);
 },
 spotDrone(e,t,warm){
  esTrace("M9 9H45 M16 8L14 16 M40 8L42 16","#526f93",2.2);
  esOval(8,9,10,2.2,"#9bc5d8","#334b68",1);esOval(48,9,10,2.2,"#9bc5d8","#334b68",1);
  esFill("M8 20L16 13H41L49 21L45 29L35 35H20L10 30Z",esShade(12,22,"#b8cbdf","#697aa0","#39465f"),"#233753",2);
  esOval(28,25,10,9,"#283d56","#abc2d5",1.6);
  esOval(28,25,6,5,warm?"#ffe09b":"#72cadd","#4d729a",1);
  esOval(30,23,2,1.7,"#f6fbff");
  esBolt(14,23);esBolt(43,23);esTrace("M22 16H34","#d9e9f7",1.2);
 }
};
function renderEnemySprite(e,t){
 const f=ENEMY_ART[e.type];
 if(!f)return;
 const d=e.def,warm=e.mode==="tell";
 const x=e.x-cameraX,y=e.y,h=e.h,w=e.w;
 if(!d.air&&!(e.type==="scorpion"&&e.mode==="idle")){
  const foot=campaignTerrain(e.x+w*.5);
  esOval(x+w*.48,foot+1,w*.54,4,"#11243755");
  esOval(x+w*.48,foot,w*.31,2,"#101d3244");
 }
 ctx.save();
 ctx.translate(x+w*.5,y+h);
 ctx.scale(e.dir<0?-w/56:w/56,h/42);
 ctx.translate(-28,-42);
 ctx.lineCap="round";ctx.lineJoin="round";
 f(e,t,warm);
 ctx.restore();
}
// Egyptian riders keep a single silhouette plus distinct moving legs, tack and weapon poses.
function renderEgyptMount(e){
 const camel=e.kind==="camel",charging=e.state==="charge",tell=e.state==="telegraph";
 const throwing=e.state==="recover"&&camel&&e.timer>55;
 const x=e.x-cameraX,y=e.y,t=frameCount*(charging?.62:.37)+e.x*.008;
 const bob=Math.sin(t)*(.8+(charging?1.15:0)),edge="#392b43";
 esOval(x+e.w*.5,y+e.h,e.w*.53,3.4,"#3b293b75");
 ctx.save();ctx.translate(x+e.w*.5,y+e.h);ctx.scale(e.dir<0?-e.w/56:e.w/56,e.h/42);ctx.translate(-28,-42);
 ctx.lineCap="round";ctx.lineJoin="round";
 const skin=camel?esShade(4,34,"#efd59a","#bc8860","#72505a"):esShade(5,35,"#dfae8d","#9b5e56","#5b364c");
 const limb=camel?"#bc8d67":"#936059";
 const b=camel?20:23,foot=41;
 for(const n of [1,3,0,2]){
   const root=n<2?13+n*4:39+(n-2)*4;
   const step=Math.sin(t+n*1.9)*(charging?7:camel?3.8:2.8), lift=Math.max(0,Math.cos(t+n*1.9))*(charging?6:2.5);
   const knee=root+step*.55+(n<2?-2:2),ax=root+step,ay=foot-lift;
   ctx.beginPath();ctx.moveTo(root,b+bob);ctx.lineTo(knee,32-lift*.45);ctx.lineTo(ax,ay);
   ctx.strokeStyle=edge;ctx.lineWidth=n%2?4.1:5.2;ctx.stroke();
   ctx.strokeStyle=n%2?(camel?"#876168":"#69464e"):limb;ctx.lineWidth=n%2?2.3:3.2;ctx.stroke();
   esOval(ax+.8,ay,camel?3.1:2.7,1.7,edge);esOval(ax+1,ay-.65,1.5,.45,"#c49479");
 }
 ctx.save();ctx.translate(0,bob);
 if(camel){
  esFill("M7 26Q5 18 11 15L18 12Q23 7 30 12Q35 19 40 18L42 13L44 6Q45 2 45-1L49-3L51 0L55 1Q60 2 61 6L58 9L53 9L51 7L49 19Q48 26 44 29Q36 33 29 30L19 31Q12 31 7 26Z",skin,edge,1.85);
  esFill("M38 23Q44 18 46 10L49 6L51 8L49 20Q47 28 39 29L34 27Z",esShade(7,23,"#f4d79d","#dbad80","#9e7264"),null);
  esTrace("M45 12L47 6L52 5 M9 24Q16 21 22 23 M15 28L20 28 M52 8L58 8","#f1c888",.8);
  esOval(53,3.1,1.1,1.05,edge);esOval(58.8,5.8,.85,.75,"#674556");esTrace("M7 21Q1 24 4 33",edge,2.1);
  esFill("M6 30L6 34L2 35L0 33L3 29Z","#64424e",edge,.75);
 }else{
  esFill("M6 25Q6 17 15 16Q25 11 34 17L38 15Q38 8 42 4L43-2L48 2L51 0L52 6L58 11L60 16L57 20L49 19L46 16L44 28L36 32L25 32L17 29L12 32Z",skin,edge,1.9);
  esFill("M38 19Q35 11 41 5L44 0L47 5L45 10L48 15L44 23L40 25Z",esShade(0,25,"#725367","#4d344d","#302841"),edge,.8);
  esFill("M9 20Q0 19-4 27Q-2 31-7 36Q-1 35 3 31L8 24Z","#51384f",edge,.9);
  esTrace("M49 7L54 12L56 14 M49 17L56 18 M18 29Q24 31 30 28","#e6ae8f",.85);
  esOval(51,9,1.2,1.05,edge);esOval(58,15,.85,.7,"#62414f");
 }
 // Woven saddlecloth, bridle rings and a contrasting chest strap keep the mount legible.
 esFill("M12 18Q23 12 36 17L37 23L34 29L20 31L16 27Z",esShade(13,18,"#80ceca","#3a8690","#37536f"),"#3b4760",1.12);
 esFill("M21 15Q27 13 34 17L33 20L21 20L17 18Z","#694651",edge,.8);
 esTrace("M15 22L20 28L24 24L28 27L34 23 M16 24L19 29L24 29L29 28L34 26","#ffe0a0",1.1);
 esTrace(camel?"M40 19L45 26 M51 5L55 8L52 11 M51 12Q45 19 35 13":"M39 19L45 24 M49 9L54 18L56 17 M53 16Q43 20 35 13","#604253",1.25);
 for(const [qx,qy] of [[38,21],[21,25],[32,24],[camel?53:54,camel?8:16]])esOval(qx,qy,.95,.95,"#f3c87e","#624858",.42);
 const lean=charging?.2:tell?-.15:throwing?.18:.03;
 ctx.save();ctx.translate(28,15);ctx.rotate(lean);ctx.translate(-28,-15);
 // Human anatomy and cloth layers: bent knee, leather sandal, collar, arm and separate face.
 esFill("M24 12L33 14L35 22L30 28L25 27L25 25L29 21L23 20L20 17Z",esShade(11,19,"#dca47f","#b47c65","#714d56"),edge,1.25);
 esFill("M25 24L30 26L34 25L34 28L30 30L24 29Z","#6b4553",edge,.8);
 esTrace("M27 24L31 25 M26 26L31 27","#ecc291",.8);
 esFill("M19 15L21 4L24-2L31-3L35 0L34 9L31 16L34 19L26 23L20 19Z",esShade(-3,26,"#f5e5ba","#c9b38f","#785e68"),edge,1.42);
 esFill("M21 7Q26 10 33 5L33 9Q27 14 21 11Z","#41959a","#594b60",.8);
 esTrace("M23 8Q28 10 33 7 M21 17Q27 19 33 17","#f8cc8c",1.15);
 esFill("M23 2L26-2L29 0L28 5L34 10L39 10L39 13L33 14L25 11Z",esShade(-2,18,"#e0ae83","#b87d67","#76515b"),edge,1.04);
 esFill("M21-4Q21-11 27-13Q34-13 36-7L37-2L32 3L26 1L21 3L16 8Q18 2 17-3Z",esShade(-13,22,"#8cc6bd","#50979c","#375774"),edge,1.3);
 esFill("M28-8L34-7L36-4L38-2L35-.5L35 1L32 3L28 1L27-4Z",esShade(-8,12,"#f0bd92","#b97863","#875563"),edge,.75);
 esTrace("M22-7L29-10L34-8 M19-3L26-6 M20 0L26-3 M19 4L23 0","#f4ca88",.85);
 esTrace("M31-5L34-5","#473243",.75);esOval(33,-4.6,.8,.62,"#362b3e");
 esTrace("M32-.2L34-.2","#773e4d",.6);
 ctx.restore();
 // The spear is always part of the rider silhouette; telegraph lifts the tip behind the shoulder.
 if(!throwing){
   const hold=camel?(tell?-.62:throwing?.05:-.31):(tell?-.52:charging?-.13:-.63);
   const sx=tell?30:35,sy=tell?3:10;
   ctx.save();ctx.translate(sx,sy);ctx.rotate(hold);
   esTrace("M-20 0H24","#432e45",2.1);esTrace("M-20-.35H24","#d9a776",.88);
   esFill("M21-2.4L28-2L33 0L27 2.9L21 2.4Z",esShade(-3,6,tell?"#fff8ba":"#e4e1cf","#a2c2c7","#4f7287"),"#425365",.78);
   esTrace("M21-1.5V1.6 M23-1.5V1.6","#76544f",.75);
   esOval(0,0,2.2,1.65,"#d59b77",edge,.6);
   ctx.restore();
 }
 ctx.restore();ctx.restore();
}
function renderEgyptPhoenixArt(b,boss,pursuing=false){
 const age=frameCount,phase2=b.phase===2||pursuing,ember=!boss,hot=phase2||ember;
 const x=b.x-cameraX,y=b.y,w=b.w,h=b.h,down=b.state==="recover"||b.state==="fall";
 const ready=b.state==="telegraph"||b.state==="rise",lunge=pursuing||b.state==="dive"||b.state==="sweep";
 const wing=down?.28:ready?-.43:Math.sin(age*(boss?.17:.31))*(lunge?.46:.28);
 const edge=hot?"#452745":"#202b4a";
 const blue=esShade(-27,69,"#aedbed","#527db9","#252e5b");
 const deep=esShade(-23,66,"#83c2e2","#3e548f","#252541");
 const red=esShade(-30,72,"#ffd693","#dc6653","#682e56");
 const fiery=esShade(-22,65,"#ffe1a1","#ef8359","#873b58");
 ctx.save();ctx.translate(x+w*.5,y+h*.53);
 ctx.scale((b.dir===-1?-1:1)*w/(boss?91:59),h/(boss?82:44));
 ctx.translate(-28,-21);ctx.lineCap="round";ctx.lineJoin="round";
 if(lunge)ctx.rotate(-.075);
 if(phase2){
   const glow=ctx.createRadialGradient(25,20,2,25,20,boss?59:35);
   glow.addColorStop(0,"#ffb96d5e");glow.addColorStop(.47,"#ff734237");glow.addColorStop(1,"#d6555700");
   esOval(25,20,boss?64:36,boss?49:29,glow);
   if(boss)for(let i=0;i<12;i++){
     const v=age*.025+i*2.41,r=32+i*1.8;
     esOval(26+Math.cos(v)*r,21+Math.sin(v)*r*.64,1.05+i%3*.28,1.75,"#f99a6ab0",null,0,v);
   }
 }
 // Ribbon-shaped tail feathers trail behind rather than fanning into a second wing.
 const tail=Math.sin(age*.22)*1.9;
 esFill("M20 26Q3 31-16 23Q-11 30-28 31Q-13 39 4 34Q-6 43-17 43Q-4 51 12 41L25 29Z",hot?red:deep,edge,1.55);
 esFill("M17 27Q1 34-17 48Q-6 48 1 44Q-4 52-1 56Q16 47 22 33L27 28Z",hot?fiery:red,edge,1.35);
 esFill("M17 28Q8 38-1 40Q-4 43-9 45Q9 45 20 34L24 29Z",hot?red:blue,edge,1.2);
 esTrace(`M-21 ${31+tail}Q-7 34 8 30 M-11 49Q9 40 19 33 M5 48Q13 40 17 36`,hot?"#ffb780":"#9fd2ef",1.16);
 function wingPose(far){
   ctx.save();ctx.translate(27,22);
   ctx.rotate((far?-.16:.07)+wing*(far?-.78:1));
   if(far){ctx.scale(.84,.78);ctx.transform(1,0,.18,1,0,0);}
   const mantle=far?(hot?red:deep):(hot?fiery:blue), tips=far?red:(hot?red:deep);
   esFill("M-6 4Q-19-7-26-11Q-34-17-43-28Q-32-25-27-24L-40-41Q-29-37-23-33L-30-51Q-17-44-12-34L-16-54Q-4-48 0-33Q2-24 11-12L12-2Q6 7-6 4Z",mantle,edge,1.7);
   esFill("M-7 2Q-23-7-28-15L-42-27Q-32-26-26-21L-39-40Q-27-35-21-27L-29-50Q-17-43-11-35L-16-53Q-5-49 2-29Q-3-24-8-24L-11-16L-17-15L-16-8Z",tips,edge,1.16);
   // Scarlet primaries remain visible through both phase palettes, not just on the crest.
   if(!far){
      esFill("M-38-39Q-26-34-15-23L-18-20Q-29-27-38-39Z",red,edge,.6);
      esFill("M-29-50Q-18-43-10-28L-15-27Q-23-40-29-50Z",red,edge,.6);
      if(phase2)esFill("M-15-52Q-7-48 0-30L-5-28Q-12-40-15-52Z",blue,edge,.7);
   }
   for(const f of [
     "M-41-27Q-28-24-14-12","M-38-39Q-23-29-11-16","M-28-48Q-18-38-7-20","M-15-51Q-8-44-1-24",
     "M-22-13Q-12-7-5-6","M-17-17Q-11-10 0-9","M-9-23Q-4-16 5-13","M-2-23Q2-18 8-16"
   ])esTrace(f,far?"#fda780":hot?"#ffe0a1":"#a8d4ea",1);
   esFill("M-4 1Q-9-3-9-9L-6-11L-5-8L-3-12L0-10L0-15L4-14L8-11L12-4L9 1L4 5Z",mantle,edge,1.2);
   ctx.restore();
 }
 ctx.save();ctx.translate(11,-5);ctx.scale(-.86,.87);ctx.translate(-44,7);wingPose(true);ctx.restore();
 esFill("M11 27Q14 11 29 10Q30 1 38-2Q44-4 50 1L54 7L52 16Q48 21 42 23Q39 32 29 35Q23 38 18 34Z",hot?red:blue,edge,1.72);
 esFill("M33 7Q36 0 43 0Q50 1 52 6L50 14L42 20L39 28L34 30L33 23L37 17L39 10Z",hot?fiery:esShade(0,31,"#d2eef0","#79a8c9","#435483"),null);
 esFill("M36 6Q35-4 30-9Q38-9 42-3Q40-9 38-13Q48-11 49-2L52-5L53 3L48 4L43 1Z",hot?fiery:red,edge,1.1);
 esTrace("M34-7L39-3 M40-11L46-5 M37 8L40 5","#ffe0a1",.9);
 esFill("M51 6L57 6L62 9L60 13L56 15L55 11L50 11Z",esShade(5,10,"#fff1b0","#efa15f","#a05d63"),"#683f57",1.06);
 esTrace("M52 10Q56 10 58 12","#96535b",.75);
 esLamp(49,6.3,boss?1.9:1.6,hot?"#fff381":"#9feaff");
 wingPose(false);
 esTrace("M19 27Q23 30 26 28 M23 31Q28 33 31 30 M27 25Q31 27 34 24 M32 20Q36 22 39 19",hot?"#ffcd9a":"#aedff0",1.05);
 if(down){
   esTrace("M25 32L24 38L20 39L18 42 M24 39L26 42 M35 30L36 37L41 38L44 41 M38 38L39 42","#d98865",1.65);
   esTrace("M25 33L25 36 M35 32L36 36","#fbc28f",.74);
 }
 ctx.restore();
}
