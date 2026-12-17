"use strict";
// 56 × 42 sprite space; art may overscan, but gameplay hitboxes stay unchanged.
// Paths/palettes are shared across frames; gait and tells are picked by the simulation.
const ENEMY_PATHS=new Map();
function esPath(s){if(!ENEMY_PATHS.has(s))ENEMY_PATHS.set(s,new Path2D(s));return ENEMY_PATHS.get(s);}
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
// Mounted guards: their bodies read as different animals even without the rider or UI tell.
function renderEgyptMount(e){
 const camel=e.kind==="camel",charging=e.state==="charge",tell=e.state==="telegraph";
 const x=e.x-cameraX,y=e.y,t=frameCount*(charging?.58:.39)+e.x*.008;
 esOval(x+e.w*.48,y+e.h,e.w*.52,3.3,"#412c435d");
 ctx.save();ctx.translate(x+e.w*.5,y+e.h);ctx.scale(e.dir<0?-e.w/56:e.w/56,e.h/42);ctx.translate(-28,-42);
 ctx.lineCap="round";ctx.lineJoin="round";
 const skin=camel?esShade(10,30,"#ebcb8a","#b9895c","#71565b"):esShade(10,30,"#d09d78","#8c584e","#542f48");
 const limb=camel?"#ad7c60":"#7e4e4e",edge="#392b43";
 // Four articulated legs, with different stride lengths for canter and camel walk.
 for(let i=0;i<4;i++){
   const root=13+i*9, step=Math.sin(t+i*2.1)*(charging?7:camel?3.5:2), lift=Math.max(0,Math.cos(t+i*2.1))*(charging?5:2);
   ctx.beginPath();ctx.moveTo(root,26);ctx.lineTo(root+step*.55+(i<2?-2:2),35-lift*.4);ctx.lineTo(root+step,41-lift);
   ctx.strokeStyle=edge;ctx.lineWidth=i%2?4:4.8;ctx.stroke();
   ctx.strokeStyle=limb;ctx.lineWidth=i%2?2:2.7;ctx.stroke();
   esOval(root+step+.9,40.6-lift,2.8,1.45,edge);
 }
 if(camel){
  esFill("M7 26Q4 23 8 20Q11 14 18 14Q23 7 30 13Q35 18 39 18L43 13L45 6Q46 0 49-1L55 0Q58 1 59 5L55 8L51 7L50 16L47 26Q44 30 36 31Q27 32 19 31L9 29Z",skin,edge,2.2);
  esTrace("M43 12L46 4L52 3 M10 25Q17 22 23 24","#f2d395",1.15);esOval(52,2,1.3,1.5,"#2e2c41");esOval(58,5,.9,1.1,"#715155");
  esTrace("M7 24Q2 28 3 33","#715156",2);
 }else{
  esFill("M7 27Q7 17 17 17Q27 12 36 19L38 16Q38 8 43 5L44-1L48 4L51 1L52 7L57 13L54 20L48 19L45 16L44 30L33 33L21 31L12 32Z",skin,edge,2.25);
  esFill("M39 17Q35 10 42 5L44 1L47 7L44 10L47 17L42 24L39 24Z","#412d43",null);
  esTrace("M9 23Q2 21 1 29Q-2 33-4 36","#392941",3.6);
  esTrace("M48 8L52 11L53 14 M48 21L53 19","#e6b08a",1.2);esOval(50.2,11,1.6,1.5,"#251e31");
 }
 esFill(camel?"M14 18Q24 13 35 19L34 29L19 31L14 25Z":"M15 19Q24 13 35 19L35 28L19 31L13 27Z",esShade(14,18,"#e3bd82","#b76b63","#7d4757"),"#623d52",1.2);
 esTrace("M17 23L21 28L25 24L29 28L33 23","#ffcf8b",1.4);
 // A seated rider silhouette and reins always remain distinct, even facing left.
 esFill("M18 16L19 3L25-3L31-2L35 5L33 14L28 21L21 19Z",esShade(-3,25,"#eed5ae","#8faaa0","#405977"),"#334052",1.6);
 esFill("M22 5L30 5L39 10L36 13L27 11L24 13Z","#b9876a","#4a4450",1.2);
 esTrace(camel?"M37 12L51 7":"M36 12L54 15","#e7c08b",1.15);
 esFill("M22-5Q22-14 29-13Q35-11 36-5L32-1L28 3L22 0L19 4L17 0Z",esShade(-13,18,"#ffebbc","#d6aa80","#846675"),"#514355",1.65);
 esFill("M28-6L35-6L34-2L30 0L28-2Z","#9c624f",null);esOval(32,-4,1.1,.85,"#342b3b");
 esTrace("M23-11Q30-13 34-8 M20-6L29-8 M19-2L23-3","#f7db9e",1.1);
 if(!camel&&tell){esTrace("M26 9L45-14","#6a564c",2.2);esFill("M45-14L56-14L55-10L59-7L40-8Z","#f5a34f","#725052",1);}
 ctx.restore();
}
function renderEgyptPhoenixArt(b,boss,pursuing=false){
 const x=b.x-cameraX,y=b.y,w=b.w,h=b.h,hot=b.phase===2||pursuing||!boss;
 const landed=b.state==="recover"||b.state==="fall", fl=landed?1:Math.sin(frameCount*(boss?.14:.29))*6;
 ctx.save();ctx.translate(x+w*.5,y+h*.52);ctx.scale(w/(boss?87:55),h/(boss?83:42));ctx.translate(-28,-21);
 ctx.lineCap="round";ctx.lineJoin="round";
 if(boss&&hot){ctx.shadowColor="#ee583f";ctx.shadowBlur=10;}
 const blue=esShade(-15,52,"#aee4ec","#3976b5","#303458"),red=esShade(-15,52,"#ffce8c","#dc5a50","#852e50");
 esFill("M24 25Q10 43-7 48Q3 39 7 30Q-3 37-18 36Q-2 30 6 19L24 22Z",hot?red:blue,"#3b294c",2.4);
 for(const dir of [-1,1]){
   ctx.save();ctx.translate(27,21);ctx.scale(dir,1);ctx.translate(-27,-21);
   ctx.rotate(dir*fl*.011);
   esFill("M26 19Q30 9 36 2Q48-10 61-7Q60-3 52 3L63 0Q62 7 52 13L61 10Q60 15 51 20L55 20Q51 27 38 30L28 30Z",dir===1?red:blue,"#372b49",2);
   for(const [a,v] of [[40,4],[47,2],[50,9],[48,16]])esTrace("M34 23L"+a+" "+v,dir===1?"#ffd09e":"#a0d5ed",1.18);
   ctx.restore();
 }
 ctx.shadowBlur=0;
 esFill("M14 23Q18 14 28 15Q34 7 43 9Q51 10 52 18L48 26Q43 30 37 26Q33 34 23 33Q17 30 14 23Z",hot?red:blue,"#382943",2.2);
 esFill("M36 13L38 4L41 11L44 4L46 12L51 10L50 16Z","#f4b569","#643f57",1.15);
 esFill("M47 17L56 20L50 22L50 26L45 24L47 21Z","#ffcf7d","#654258",1.08);
 esLamp(44,17,1.85,"#ffdc91");
 esTrace("M21 24Q24 28 32 26 M22 20Q26 23 29 22",hot?"#fbb79a":"#b5e1ef",1.35);
 if(landed)esTrace("M25 30L25 35L21 37 M34 29L35 34L40 36","#f0b275",1.7);
 ctx.restore();
}
