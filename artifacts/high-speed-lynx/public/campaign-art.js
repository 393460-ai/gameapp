const snowArt = {
 sky: ['#222e55','#667aa6','#ffac91','#ffe7ba'],
 snow: ['#f7fcff','#bfdcf5','#83adc9'],
 rock: ['#263952','#16263d','#0d1729']
};
function artPoly(fill,pts) {
 ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
 for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
 ctx.closePath();ctx.fill();
}
function artRand(a,b=0) { const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v); }
function artLine(c,w,pts) {
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
 for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();
}
function summitSkyB(){
 const grd=ctx.createLinearGradient(0,0,0,H);
 snowArt.sky.forEach((c,i)=>grd.addColorStop([0,.29,.62,1][i],c));
 ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
 const sunX=620-cameraX*.004, sunY=91;
 const halo=ctx.createRadialGradient(sunX,sunY,12,sunX,sunY,104);
 halo.addColorStop(0,'#ffdead');halo.addColorStop(.43,'#ffd4a5a0');halo.addColorStop(1,'#ffd4a500');
 ctx.fillStyle=halo;ctx.fillRect(sunX-104,sunY-104,208,208);
 ctx.fillStyle='#ffe6b9';ctx.beginPath();ctx.arc(sunX,sunY,28,0,Math.PI*2);ctx.fill();
 for(let i=0;i<18;i++){
  const x=((i*127-cameraX*.035)%(W+210)+W+210)%(W+210)-100;
  const y=48+artRand(i,8)*114;
  artPoly(i%2?'#ffdab435':'#fbd1c64a',[[x,y],[x+45+artRand(i)*82,y-4],[x+116,y],[x+43,y+3]]);
 }
 const layers=[
  {step:350,base:262,amp:143,drift:.10,left:'#9b91b5',right:'#6a729d',cap:'#f4ced0',ice:'#b5a8cc'},
  {step:270,base:287,amp:114,drift:.22,left:'#6e84a8',right:'#4c658a',cap:'#dce9ff',ice:'#a1bada'},
  {step:185,base:323,amp:86,drift:.37,left:'#536f91',right:'#3a5676',cap:'#b4cee7',ice:'#789bbd'}
 ];
 for(const L of layers){
  const movement=cameraX*L.drift, first=Math.floor(movement/L.step)-1;
  for(let k=first;k<first+Math.ceil(W/L.step)+4;k++){
   const x=k*L.step-movement;
   const q=artRand(k,L.step), px=x+L.step*(.43+.18*q), py=L.base-(L.amp*(.72+.6*q));
   const a=x-L.step*.39, b=x+L.step*1.22, foot=L.base+62;
   artPoly(L.left,[[a,foot],[x+L.step*.13,L.base-44],[px-25,py+27],[px,py],[px+41,py+47],[b,foot],[b,H],[a,H]]);
   artPoly(L.right,[[px,py],[px+41,py+47],[b,foot],[b,H],[px+74,H],[px+14,py+65],[px-12,py+30]]);
   artPoly(L.cap,[[px-53,py+72],[px-25,py+27],[px,py],[px+41,py+47],[px+49,py+62],[px+21,py+51],[px+27,py+72],[px+1,py+54],[px-15,py+69],[px-14,py+49]]);
   artPoly(L.ice,[[px,py],[px+41,py+47],[px+49,py+62],[px+21,py+51],[px+27,py+72],[px+1,py+54],[px+3,py+31]]);
   artPoly('#ebf4ff46',[[px-25,py+39],[px-26,py+87],[px-66,py+128],[px-52,py+86]]);
   artPoly('#10274233',[[px+26,py+79],[px+51,py+104],[px+98,py+136],[px+67,py+124]]);
  }
 }
 const mist=ctx.createLinearGradient(0,187,0,336);mist.addColorStop(0,'#e8efff00');mist.addColorStop(.56,'#d9e8fb80');mist.addColorStop(1,'#adcae0db');
 ctx.fillStyle=mist;ctx.fillRect(0,187,W,149);
 for(let i=0;i<11;i++){
  const at=cameraX*.51, step=91, k=Math.floor(at/step)-1+i;
  const x=k*step-at, y=184+artRand(k)*42, h=30+artRand(k,4)*44;
  artPoly(i%2?'#628ba293':'#7196acaa',[[x-20,y+h],[x-12,y+36],[x-5,y+37],[x-11,y+25],[x-5,y+27],[x,y],[x+9,y+28],[x+5,y+27],[x+13,y+43],[x+8,y+42],[x+24,y+h]]);
 }
 for(let i=0;i<40;i++){
  const y=(i*83.1+frameCount*(.22+(i%3)*.09))%(H+16)-8;
  const drift=cameraX*(.19+(i%5)*.05);
  const x=((i*231.709-drift-frameCount*.24)%(W+40)+W+40)%(W+40)-20;
  ctx.fillStyle=i%7===0?'#fff7db80':'#eafdff87';ctx.fillRect(x,y,i%6===0?7:2,i%7===0?2:1);
 }
}
function summitGroundB(t,sx) {
 const y=t.y,w=t.w;
 const rock=ctx.createLinearGradient(0,y,0,Math.max(y+1,H));
 snowArt.rock.forEach((c,i)=>rock.addColorStop(i*.5,c));
 ctx.fillStyle=rock;ctx.fillRect(sx,y,w,H-y);
 ctx.save();ctx.beginPath();ctx.rect(sx,y,w,H-y);ctx.clip();
 for(let j=0;j<Math.ceil(w/49);j++){
  const x=sx+j*49, n=t.x+j*49,r=artRand(n),h=22+r*61;
  artPoly(j%3===0?'#49718c78':'#0d1e39a6',[[x-10,y+16],[x+22,y+8],[x+53,y+36],[x+30,y+h],[x-13,y+h+12]]);
  artLine('#668eaa66',1.2,[[x+21,y+14],[x+15,y+35],[x+29,y+59],[x+23,y+92]]);
  artPoly('#72b9e073',[[x+34,y+14],[x+43,y+12],[x+40,y+36],[x+33,y+29]]);
  if(r>.52)artPoly('#3d6c8c84',[[x+5,y+72],[x+34,y+63],[x+40,y+91],[x+13,y+108]]);
 }
 const lip=[[sx,y+13],[sx,y+1]];
 for(let xx=0;xx<=w;xx+=14)lip.push([sx+xx,y+artRand(t.x+xx,9)*2]);
 lip.push([sx+w,y],[sx+w,y+12]);
 for(let xx=w;xx>=0;xx-=15)lip.push([sx+xx,y+10+artRand(t.x+xx,7)*8]);
 artPoly('#cbe9ff',lip);
 ctx.fillStyle='#f7fcff';ctx.fillRect(sx,y,w,3);
 ctx.fillStyle='#9cc7e5';
 for(let xx=7;xx<w-8;xx+=22)ctx.fillRect(sx+xx,y+5+artRand(t.x+xx)*3,6+artRand(xx)*6,1);
 ctx.restore();
 if(w>180){
  const xx=sx+68;
  artLine('#23364a',4,[[xx,y+1],[xx,y-22]]);
  artPoly('#e59554',[[xx-1,y-22],[xx+14,y-20],[xx+18,y-16],[xx+12,y-13],[xx-1,y-14]]);
 }
}
function summitPandaB(o){
 const sx=o.x-cameraX, y=o.y, floor=groundAt(o.x-30,false);
 const branch=y+30, trunk=sx-44, forest=currentLevel===6;
 ctx.save();ctx.lineJoin='round';
 artPoly('#241e29',[[trunk-13,floor],[trunk-9,branch-41],[trunk-4,branch-68],[trunk+5,branch-37],[trunk+11,floor]]);
 artPoly('#654c4b',[[trunk-6,floor],[trunk-5,branch-34],[trunk-3,branch-50],[trunk+2,branch-18],[trunk+4,floor]]);
 for(let i=0;i<3;i++){
  const yy=branch-55+i*22, r=21+i*8;
  artPoly(forest?'#577150':'#24404c',[[trunk-r,yy+22],[trunk,yy-11],[trunk+r,yy+20],[trunk+8,yy+16],[trunk,yy+23],[trunk-8,yy+17]]);
  artPoly(forest?'#92a674':'#a9cadd',[[trunk-r*.72,yy+14],[trunk,yy-10],[trunk+r*.68,yy+12],[trunk+6,yy+8],[trunk-3,yy+14]]);
 }
 artPoly('#372b33',[[trunk-5,branch-6],[sx+62,branch],[sx+56,branch+11],[sx+14,branch+15],[trunk,branch+28]]);
 artPoly('#76514a',[[trunk,branch+2],[sx+56,branch+3],[sx+47,branch+9],[sx+13,branch+11],[trunk+3,branch+22]]);
 artPoly(forest?'#bad490':'#ddf1ff',[[trunk+2,branch-7],[sx+59,branch-3],[sx+62,branch+2],[sx+24,branch+4],[trunk+2,branch+1]]);
 artLine('#b68a6e',2,[[trunk+4,branch+11],[sx-14,branch+5],[sx+8,branch+7]]);
 ctx.fillStyle='#30445888';ctx.beginPath();ctx.ellipse(sx+24,branch,27,4,0,0,Math.PI*2);ctx.fill();
 const wind=o.state==='windup', wobble=wind?Math.sin(frameCount*.9):0;
 const ell=(x,dy,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(sx+x,y+dy+wobble,rx,ry,0,0,Math.PI*2);ctx.fill();};
 ell(12,27,8,4,'#15273e');ell(26,27,8,4,'#15273e');
 ell(19,18,17,12,'#16243b');ell(21,19,10,9,'#dae9ef');
 ell(9,3,6,6,'#14253d');ell(29,3,6,6,'#14253d');
 ell(19,9,15,12,'#f3f6f7');ell(14,8,4.5,5,'#27374a');ell(25,8,4.5,5,'#27374a');
 ell(15,7,1.3,1.5,wind?'#ffc861':'#f0fcff');ell(25,7,1.3,1.5,wind?'#ffc861':'#f0fcff');ell(20,13,3,2,'#1c293a');
 ctx.fillStyle='#423049';ctx.fillRect(sx+31,y+19,21,8);
 ctx.fillStyle='#1c334b';ctx.fillRect(sx+31,y+14+wobble,23,8);
 ctx.fillStyle='#81a2b1';ctx.fillRect(sx+34,y+14+wobble,18,3);
 ctx.fillStyle=wind?'#ffb651':'#a86f42';ctx.fillRect(sx+47,y+12+wobble,6,11);
 const dir=(wind?(o.targetX>o.x?1:-1):(o.shotDir||1));
 const muzzleX=dir<0?sx+32:sx+54;
 if(wind){
  const tx=o.targetX-cameraX,ty=o.targetY;
  ctx.setLineDash([6,6]);artLine('#ff975ad9',1.8,[[muzzleX,y+17],[tx,ty]]);ctx.setLineDash([]);
  ctx.strokeStyle='#ffab66';ctx.lineWidth=2;ctx.beginPath();ctx.arc(tx,ty,11+Math.sin(frameCount*.5)*2,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#3b2434';ctx.fillRect(tx-23,ty-31,46,14);ctx.font='bold 9px Arial';ctx.textAlign='center';ctx.fillStyle='#ffeccb';ctx.fillText('CANNON',tx,ty-21);
 }
 ctx.restore();
}
function summitTreeB(o) {
 const x=o.x+o.w/2-cameraX,y=o.y,h=o.h,w=o.w;
 artPoly('#2a2739',[[x-9,y+h],[x-8,y+h*.34],[x-2,y+4],[x+4,y+h*.35],[x+10,y+h]]);
 artPoly('#725a55',[[x-4,y+h],[x-3,y+h*.28],[x,y+18],[x+3,y+h*.66],[x+4,y+h]]);
 for(let j=0;j<4;j++){
  const top=y+j*h*.13, r=w*(.34+j*.11);
  artPoly(j%2?'#2e5864':'#214656',[[x-r,top+h*.5],[x-r*.54,top+h*.34],[x-r*.57,top+h*.36],[x,top],[x+r*.64,top+h*.33],[x+r*.54,top+h*.31],[x+r,top+h*.47],[x+r*.4,top+h*.41],[x+r*.13,top+h*.49],[x-r*.15,top+h*.43]]);
  artPoly('#c7deed',[[x,top],[x+r*.54,top+h*.28],[x+r*.18,top+h*.23],[x-r*.04,top+h*.31],[x-r*.29,top+h*.23],[x-r*.45,top+h*.27]]);
  artLine('#477580',1,[[x-r*.28,top+h*.32],[x,top+h*.39],[x+r*.21,top+h*.35]]);
 }
}
const ACT_PALETTES={
 1:['#553b80','#ea9c82','#f7d199','#8f5a72','#a95b59','#ffd694','#5a3347','#f4a861'],
 2:['#2a6987','#aae0d7','#f6dfa0','#548f90','#8eaa76','#e9d78a','#356156','#9ae496'],
 3:['#19112b','#532941','#aa574b','#372139','#673746','#e4a371','#38263b','#ffbd7c'],
 4:['#26475e','#669586','#ffdb95','#607987','#435e59','#b7dbb4','#354c4c','#c0e398'],
 6:['#17273e','#3b6861','#f9d69a','#356354','#234a3d','#c3e2b6','#2f3939','#9bc474'],
 7:['#170a39','#4c205b','#d7bae9','#342454','#26386d','#b8d6ff','#271c45','#63d9fa'],
 8:['#4b3444','#9d6561','#fac289','#615463','#563e4b','#c88d5d','#3b394a','#e9a177'],
 9:['#271e2c','#713b46','#ffa36b','#523c43','#272a38','#edb28a','#30333e','#ff9b71'],
 10:['#386d91','#aee2df','#ffe0a2','#8b9c7e','#ba996b','#f3c68e','#6e6051','#b1db84'],
 11:['#6a547d','#eea479','#ffdcad','#ae806c','#c08862','#ffcf9b','#7a4d55','#ffcf8c'],
 12:['#171b35','#543546','#f1b477','#39283b','#685043','#efd09b','#322c3e','#f4b686'],
 13:['#101c32','#4e3949','#ffcd88','#33364d','#212c40','#f6aa67','#252738','#ffc980'],
 14:['#121735','#394e78','#c5daef','#36405f','#253653','#b5d2ec','#252940','#b1dbff'],
 15:['#141f2b','#374b54','#e1d685','#283b47','#1c2c33','#a4cbb8','#1e333a','#e9bf64'],
 16:['#1b152a','#54282f','#fb9a61','#632f3a','#382735','#e78a63','#2f2436','#ffa16c']
};
const ACT_ART_TEXT={
 1:'Wind-carved mesas, buried sandstone and copper dunes',2:'Palm groves, clear-water color and green-edged banks',
 3:'Layered cavern vaults, crystal seams and warm torchlight',4:'Pine-lined slopes with cairns and a waterfall ridge',
 5:'Alpine sunset, textured cliffs and rooted panda perches',6:'Tall forest trunks, high canopy and mossy branches',
 7:'Purple skyline, rooftop signs and cool-lit ledges',8:'Sand-hazed ruins, fractured roofs and cracked stone',
 9:'Firelit city views, structural beams and metal floors',10:'Irrigated fields, mudbrick houses and Giza on the skyline',
 11:'Sandstone causeway, desert ridges and a close view of Giza',12:'Torchlit chambers, masonry and painted pyramid walls',
 13:'Amber shopfronts, wet pavement and signs at street level',14:'Moonlit towers, roof equipment and blue trim',
 15:'Power-yard towers and industrial hazard striping',16:'Blackout-red skyline, smoke and amber road edges'
};
function repeatWorld(step,speed,op) {
 const off=cameraX*speed, first=Math.floor(off/step)-1;
 for(let k=first;k<first+Math.ceil(W/step)+4;k++)op(k,k*step-off);
}
function ovalArt(c,x,y,a,b) {ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill();}
function brushSky(p, light=true, lightX=627, lightY=76) {
 const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,p[0]);g.addColorStop(.50,p[1]);g.addColorStop(1,p[2]);
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(light){
  const x=lightX-cameraX*.003;
  const arc=ctx.createRadialGradient(x,lightY,7,x,lightY,75);
  arc.addColorStop(0,p[2]+'dc');arc.addColorStop(1,p[2]+'00');
  ctx.fillStyle=arc;ctx.fillRect(x-75,lightY-75,150,150);
  ovalArt(p[2],x,lightY,21,21);
 }
}
function artMesa(p) {
 for(let layer=0;layer<3;layer++){
  const y=318+layer*9;
  repeatWorld(215-layer*27,.09+layer*.21,(k,x)=>{
   const h=65+artRand(k,layer+1)*102-layer*16;
   const w=132+artRand(k,9)*77;
   artPoly(p[3+layer%2],[[x-48,y],[x+10,y-28],[x+50,y-h],[x+w-28,y-h-6],[x+w,y-17],[x+w+49,y+25],[x+w+49,H],[x-48,H]]);
   artPoly(p[1]+'93',[[x+50,y-h],[x+w-28,y-h-6],[x+w-21,y-h+7],[x+43,y-h+13]]);
   artPoly(p[6]+'67',[[x+w-29,y-h-5],[x+w,y-17],[x+w+49,y+25],[x+w+15,y+40],[x+w-45,y-29]]);
   artLine(p[5]+'77',2,[[x+33,y-h+28],[x+w-12,y-h+24]]);
  });
 }
}
function artPalm(x,y,h,lean,shade,tone) {
 const a=x+lean,b=y-h;
 artLine(shade,6,[[x,y],[x+lean*.45,b+h*.48],[a,b]]);
 artLine(tone+'ad',1.4,[[x-1,y],[x+lean*.45-1,b+h*.48],[a-1,b]]);
 for(let j=0;j<6;j++){
  const dir=j<3?-1:1, n=j%3, w=23+n*8;
  artPoly(n===1?tone:shade,[[a,b],[a+dir*(w*.39),b-15+n*7],[a+dir*w,b-5+n*11],[a+dir*(w*.56),b+n*8],[a+dir*(w*.42),b+4+n*7]]);
 }
}
function artCavern(p,giza) {
 ctx.fillStyle=p[0];ctx.fillRect(0,0,W,H);
 for(let layer=0;layer<3;layer++)repeatWorld(225-layer*38,.16+layer*.29,(k,x)=>{
  const y=61+layer*21+artRand(k,layer)*65, w=212-layer*30;
  if(giza){
   ctx.fillStyle=p[3+layer%2];ctx.fillRect(x,y,w-3,253);
   for(let b=0;b<7;b++)artLine(p[6],1,[[x,y+b*30],[x+w-4,y+b*30]]);
   artLine(p[5]+'7e',2,[[x+12,y+114],[x+w-16,y+114]]);
  }else{
   artPoly(p[3+layer%2],[[x-50,0],[x+w,0],[x+w,y],[x+w-26,y+20],[x+w*.5,y+7],[x+w*.32,y+51],[x,y+29],[x-50,y-17]]);
   artPoly(p[1],[[x,y-9],[x+w*.38,y+6],[x+w*.58,y-12],[x+w-13,y-7],[x+w-30,y+5],[x+w*.42,y+20],[x+13,y+11]]);
  }
 });
 repeatWorld(giza?165:200,.56,(k,x)=>{
  const y=236+artRand(k)*38;
  const light=ctx.createRadialGradient(x,y,2,x,y,61);
  light.addColorStop(0,p[7]+'9a');light.addColorStop(1,p[7]+'00');ctx.fillStyle=light;ctx.fillRect(x-61,y-61,122,122);
  if(giza){
   ctx.fillStyle='#2d2631';ctx.fillRect(x-3,y+8,6,18);
   artPoly(k%2?'#ffca7d':'#f29668',[[x-6,y+8],[x-9,y-2],[x-2,y-15-Math.sin(frameCount*.11+k)*3],[x+7,y-3],[x+5,y+7]]);
  }else{
   artPoly('#db9caa',[[x-10,y+19],[x-6,y-7],[x+2,y-20],[x+12,y],[x+9,y+22]]);
   artLine('#f9e3c8',1.2,[[x+2,y-20],[x+3,y+17]]);
  }
 });
}
function artForest(p, giant) {
 brushSky(p,true,635,80);
 for(let layer=0;layer<3;layer++){
  const pace=.12+layer*.18, dist=giant?122-layer*17:115-layer*19;
  repeatWorld(dist,pace,(k,x)=>{
   const r=artRand(k,layer+4),y=170+layer*42;
   if(!giant&&layer===0){
    artPoly(p[3],[[x-71,267],[x+15,109-r*80],[x+132,265],[x+132,H],[x-71,H]]);
    artPoly(p[5],[[x-18,153-r*26],[x+15,109-r*80],[x+46,152-r*33],[x+18,145-r*27],[x+9,159-r*33]]);
   }else if(giant){
    const tw=12+layer*8+r*14, top=-50+r*100;
    artPoly(p[4],[[x-tw,H],[x-tw*.43,top+32],[x,top],[x+tw*.56,top+40],[x+tw,H]]);
    artLine(p[5]+'70',1.5,[[x-tw*.52,H],[x-4,top+35],[x-5,top+12]]);
    artPoly(p[3],[[x-47,y-88],[x-17,y-131],[x+17,y-145],[x+47,y-114],[x+55,y-86],[x+14,y-63],[x-23,y-73]]);
    artLine(p[6],7,[[x+3,y+30],[x+30,y-14],[x+62,y-24]]);
   }else{
    const h=72+56*r, foot=y+105, top=foot-h;
    for(let j=0;j<3;j++)artPoly(layer%2?p[4]:p[3],[[x-21-j*6,top+35+j*21],[x,top+j*16],[x+22+j*6,top+35+j*21],[x+3,top+29+j*20]]);
    ctx.fillStyle=p[6];ctx.fillRect(x-2,foot-22,4,23);
   }
  });
 }
 if(giant){
  const haze=ctx.createLinearGradient(0,125,0,345);haze.addColorStop(0,'#faffc500');haze.addColorStop(1,'#d6e8ac4a');ctx.fillStyle=haze;ctx.fillRect(0,125,W,220);
  repeatWorld(163,.35,(k,x)=>artPoly('#fff2ba16',[[x,0],[x+19,0],[x-58,314],[x-103,314]]));
 }
}
function artBuilding(p,stage,k,x,layer,foot) {
 const r=artRand(k,stage+layer*5), w=56+r*31, top=foot-64-r*111-layer*20;
 if(stage===8||stage===16){
  artPoly(p[3+layer%2],[[x,foot],[x,top+15],[x+w*.17,top+18],[x+w*.27,top],[x+w*.62,top+18],[x+w*.69,top+37],[x+w,top+24],[x+w,foot]]);
 }else{
  ctx.fillStyle=p[3+layer%2];ctx.fillRect(x,top,w,foot-top);
  artPoly(p[6],[[x+w*.78,top],[x+w,top-4],[x+w,foot],[x+w*.78,foot]]);
  ctx.fillStyle=p[5]+'94';ctx.fillRect(x+1,top+1,w-2,2);
 }
 for(let j=0;j<Math.min(8,(foot-top-24)/18);j++){
  const y=top+12+j*18;
  for(let i=0;i<3;i++){
   if(artRand(k*17+j,i+stage)<(stage===16?.69:.28))continue;
   ctx.fillStyle=(j+i+stage)%4===0?p[7]+'ba':p[5]+(layer===0?'47':'92');
   ctx.fillRect(x+8+i*(w-14)/3,y,layer?7:4,stage===13?5:3);
  }
 }
 if(layer===1){
  if(stage===13||stage===7){
   const y=Math.min(295,top+73);
   ctx.fillStyle=p[6];ctx.fillRect(x+8,y,w*.70,16);
   artLine(p[7],1.1,[[x+9,y+15],[x+9,y],[x+w*.68,y],[x+w*.68,y+15]]);
   ctx.font='bold 8px monospace';ctx.fillStyle=p[7];ctx.fillText((stage===13?['NIGHT MARKET','RAMEN','ARCADE']:['BYTE','SKYLINE','LINK'])[Math.abs(k)%3],x+12,y+11);
  }else if(stage===14){
   artLine(p[5],1,[[x+w*.55,top-16],[x+w*.55,top+1],[x+w*.76,top+2]]);
   ovalArt(p[7],x+w*.55,top-17,2,2);
  }else if(stage===15){
   artLine(p[7]+'9e',2,[[x+9,top+23],[x+w*.83,top+23],[x+w*.83,top+47]]);
   artLine(p[5]+'76',1,[[x+4,top+13],[x+w-5,top+42],[x+4,top+60]]);
  }
 }
}
function artCity(p,stage) {
 brushSky(p,[7,8,14].includes(stage),stage===14?674:610,stage===14?49:86);
 for(let layer=0;layer<2;layer++)repeatWorld(layer?110:81,layer?.42:.14,(k,x)=>artBuilding(p,stage,k,x,layer,layer?365:319));
 if(stage===9||stage===16||stage===8){
  repeatWorld(150,.27,(k,x)=>{
   const y=167+artRand(k,stage)*67;
   for(let j=0;j<4;j++)ovalArt(stage===16?'#3d253d9c':'#553b4d72',x-j*10,y-j*6,16+j*6,9+j*4);
   if(stage!==8)artPoly('#f795627a',[[x-11,y+15],[x+2,y-5-Math.sin(frameCount*.18+k)*10],[x+9,y+7],[x+17,y+16]]);
  });
 }
 if(stage===14||stage===7||stage===13){
  for(let i=0;i<31;i++){
   const x=((i*91.7-frameCount*.9-cameraX*.18)%(W+40)+W+40)%(W+40)-15;
   const y=(i*51.4+frameCount*4.2)%(H+29)-15;
   artLine(stage===7?'#f8c6fa4c':'#d3e7ff3e',1,[[x,y],[x-4,y+11]]);
  }
 }
}
function artPyramid(x,y,w,h,p) {
 artPoly(p[5],[[x-w*.5,y],[x,y-h],[x+w*.38,y]]);
 artPoly(p[4],[[x,y-h],[x+w*.56,y],[x+w*.38,y]]);
 for(let i=1;i<12;i++){const t=i/12;artLine(p[4]+'aa',1,[[x-t*w*.5,y-h+h*t],[x+t*w*.38,y-h+h*t]]);}
}
function artGiza(p,stage) {
 if(stage===12){ artCavern(p,true);return; }
 brushSky(p,true,618,58);artMesa(p);
 const drift=(cameraX*.006);
 artPyramid(517-drift,275,stage===10?154:278,stage===10?86:150,p);
 artPyramid(672-drift,280,stage===10?106:177,stage===10?60:93,p);
 if(stage===10)repeatWorld(157,.48,(k,x)=>{
  const y=291+artRand(k)*10;
  ctx.fillStyle=p[4];ctx.fillRect(x,y-28,63,42);
  artPoly(p[5],[[x-4,y-25],[x+24,y-44],[x+63,y-39],[x+68,y-25]]);
  ctx.fillStyle=p[6];ctx.fillRect(x+13,y-12,13,25);ctx.fillRect(x+46,y-15,10,10);
  artLine('#87a762',4,[[x-35,y+19],[x+99,y+20],[x+108,y+25]]);
  if(k%2===0)artPalm(x+98,y+12,54,-5,'#3d6b4f','#80b66e');
 });
}
function extraBackdrop() {
 const id=currentLevel,p=ACT_PALETTES[id]; if(!p)return;
 ctx.save();
 if(id===1||id===2){
  brushSky(p,true,id===1?619:512,75);artMesa(p);
  if(id===2){
   repeatWorld(125,.45,(k,x)=>artPalm(x,329,41+artRand(k,4)*57,(artRand(k)-.5)*34,'#466c56','#94b47a'));
   repeatWorld(198,.65,(k,x)=>{ovalArt('#4a979a',x+28,347,73,9);artLine('#c0e4db',1,[[x-16,344],[x+49,344]]);});
  }
 }else if(id===3)artCavern(p,false);
 else if(id===4||id===6)artForest(p,id===6);
 else if(id>=10&&id<=12)artGiza(p,id);
 else artCity(p,id);
 ctx.restore();
}
function strataB(wx,y,w,height,kind=currentLevel) {
 const p=ACT_PALETTES[kind];if(!p||w<1||height<2)return;
 const x=wx-cameraX;
 if(x>W+40||x+w<-40)return;
 const top=Math.max(x,-4), end=Math.min(x+w,W+4), depth=Math.max(2,height);
 ctx.save();ctx.beginPath();ctx.rect(top,y,end-top,depth);ctx.clip();
 const g=ctx.createLinearGradient(0,y,0,y+depth);g.addColorStop(0,p[6]);g.addColorStop(1,p[0]);ctx.fillStyle=g;ctx.fillRect(top,y,end-top,depth);
 const cap=kind<=3||kind===10||kind===11?10:5;
 ctx.fillStyle=p[5];ctx.fillRect(top,y,end-top,cap);
 ctx.fillStyle=p[7];ctx.fillRect(top,y,end-top,2);
 const step=kind>=7?31:49,first=Math.max(0,Math.floor((top-x)/step));
 for(let i=first;x+i*step<end;i++){
  const ax=x+i*step,r=artRand(wx+i*step,kind);
  if(kind>=7&&kind!==10&&kind!==11){
   artLine(p[5]+'67',1,[[ax+step-3,y+cap],[ax+step-3,y+depth]]);
   if(i%3===1&&kind!==8){ctx.fillStyle=p[7]+'b4';ctx.fillRect(ax+8,y+cap+3,9,2);}
   if(kind===8||kind===16)artLine(p[0],1,[[ax+3,y+2],[ax+13,y+11],[ax+9,y+20],[ax+23,y+25]]);
   if(kind===15&&i%2===0)artPoly(p[7]+'bc',[[ax+3,y],[ax+14,y],[ax+20,y+cap],[ax+10,y+cap]]);
  }else{
   artPoly(p[4]+'76',[[ax-11,y+cap+9],[ax+24,y+cap],[ax+45,y+cap+17],[ax+35,y+cap+32+r*26],[ax-12,y+cap+32]]);
   artLine(p[5]+'65',1,[[ax+4,y+cap+14],[ax+20,y+cap+10],[ax+37,y+cap+14]]);
   if(kind===2||kind===4||kind===6||kind===10)artLine(p[7]+'cc',1.5,[[ax+10,y+4],[ax+13,y],[ax+18,y+3]]);
  }
 }
 ctx.restore();
}
const ridgeRunway=[
  {x:410,y:172,w:149},{x:582,y:146,w:158},{x:775,y:158,w:171},
  {x:1435,y:151,w:158},{x:1624,y:124,w:167},{x:1835,y:115,w:181}
];
function sliceRunwayArt(){
 for(const p of ridgeRunway){
  const x=p.x-cameraX,y=p.y;
  if(x<-p.w-20||x>W+20)continue;
  artPoly('#263a52',[[x,y],[x+p.w,y],[x+p.w-9,y+9],[x+11,y+14]]);
  artPoly('#779ebd',[[x+3,y+3],[x+p.w-4,y+3],[x+p.w-11,y+7],[x+9,y+9]]);
  artLine('#e7f7ff',2,[[x,y],[x+p.w,y]]);
  for(let i=22;i<p.w-12;i+=28)artLine('#b0d4e7aa',1,[[x+i,y+2],[x+i+7,y+7]]);
 }
}
function sliceMountainSigns(){
 if(currentLevel!==5)return;
 for(const [wx,label,mark] of [[4960,'SLIDE ZONE','→'],[5425,'KEEP RIGHT','→']]){
  const x=wx-cameraX,y=groundAt(wx,false)-11;
  if(x< -95||x>W+20)continue;
  artLine('#284258',4,[[x,y+10],[x,y-25]]);
  ctx.fillStyle='#283e51';ctx.fillRect(x-9,y-28,86,18);
  ctx.fillStyle='#f7c774';ctx.fillRect(x-9,y-28,3,18);
  ctx.fillStyle='#fff0cb';ctx.font='bold 9px system-ui';ctx.textAlign='left';ctx.fillText(mark+' '+label,x-3,y-16);
 }
}
function slicePanel(title,sub,color,y=60){
 ctx.save();ctx.globalAlpha=1;
 const ww=270,xx=(W-ww)/2;
 ctx.fillStyle='#101d32ed';ctx.beginPath();ctx.roundRect(xx,y,ww,39,6);ctx.fill();
 ctx.fillStyle=color;ctx.fillRect(xx,y+6,3,27);
 ctx.textAlign='center';ctx.fillStyle=color;ctx.font='bold 12px system-ui';ctx.fillText(title,W/2,y+15);
 ctx.fillStyle='#deebfb';ctx.font='10px system-ui';ctx.fillText(sub,W/2,y+30);ctx.restore();
}
function sliceSnowFront(){
 const sx=avalanche.x-cameraX;
 const dist=lynx.x-avalanche.x;
 const onset=Math.max(0,campaignSnowCue/105);
 const proximity=Math.max(0,Math.min(1,(590-dist)/280));
 const w=31+proximity*92+onset*31;
 const face=Math.max(-12,Math.min(100,sx+avalanche.radius*.9));
 ctx.save();ctx.beginPath();ctx.rect(0,94,W,H-119);ctx.clip();
 const haze=ctx.createLinearGradient(0,0,w,0);
 haze.addColorStop(0,'#e0f6fff0');haze.addColorStop(.36,'#b8ddfaac');haze.addColorStop(1,'#bfebff00');
 ctx.fillStyle=haze;ctx.fillRect(0,94,w,H-119);
 // Visible snow spray signals the wave, not the damage boundary. The core keeps its actual hitbox.
 for(let k=0;k<7;k++){
   const y=158+k*31, r=15+(k%3)*9;
   ovalArt(k%2?'#d9f1ffd2':'#fbfdffe1',face*.66-10+Math.sin(frameCount*.14+k)*10,y,r,r*.71);
 }
 for(let k=0;k<23;k++){
   const x=(k*43+frameCount*(2+k%4*.8))%(w+20)-3,y=100+(k*59+frameCount*.31)%(H-132);
   artLine(k%3?'#f3fbffa9':'#87c3ef9f',k%3+1,[[x-9,y+1],[x+1,y-2],[x+8,y-3]]);
 }
 ctx.restore();
 if(campaignSnowCue>0)campaignSnowCue--;
 if(avalanche.hitCueTimer===0)slicePanel('◀  AVALANCHE   /   RUN RIGHT',dist<285?'The snow is closing in. Dash for space.':'No backtracking until the ridge clears.','#bfeaff',57);
}
function sliceEagleArt(b,groundY) {
 if(b.defeated)return;
 const x=b.x-cameraX,y=b.y;
 const cx=x+b.w*.5, flip=b.dir;
 const p=b.state==='recover'?5:Math.sin(frameCount*.23)*10;
 const perched=b.state==='recover';
 ctx.save();
 if(b.state==='telegraph'){
  const tx=b.targetX-cameraX, ty=groundY;
  const countdown=Math.max(.10,b.stateTimer/46);
  ctx.setLineDash([7,6]);artLine('#ffb36ecf',2,[[cx,y+30],[tx,ty-2]]);ctx.setLineDash([]);
  artPoly('#ff824a4d',[[tx-40,ty],[tx-27,ty-10],[tx+27,ty-10],[tx+40,ty]]);
  artLine('#ffba7e',2,[[tx-40,ty],[tx+40,ty]]);
  artLine('#ffe4b6',3,[[tx-40,ty],[tx-40+80*countdown,ty]]);
 }
 if(perched){
  ovalArt('#83f9b746',cx,y+43,45,7);
  artLine('#b5f3ac',2,[[cx-32,y+41],[cx-42,y+41],[cx-42,y+30]]);
  artLine('#b5f3ac',2,[[cx+32,y+41],[cx+42,y+41],[cx+42,y+30]]);
 }
 for(const dir of [-1,1]){
  artPoly('#211d32',[[cx,y+18],[cx+dir*30,y+3],[cx+dir*52,y-5-p],[cx+dir*68,y-1-p],[cx+dir*56,y+12-p],[cx+dir*61,y+18-p],[cx+dir*43,y+17],[cx+dir*30,y+33],[cx+dir*16,y+37]]);
  artPoly('#885542',[[cx,y+20],[cx+dir*34,y+7],[cx+dir*62,y-p],[cx+dir*45,y+16-p],[cx+dir*27,y+31]]);
  for(let i=0;i<4;i++)artLine('#e5a66c9c',1.5,[[cx+dir*(23+i*6),y+24-i*3],[cx+dir*(29+i*7),y+15-i*2-p*.45]]);
 }
 ovalArt(b.hitFlash>0?'#ffce79':'#91644d',cx,y+25,28,16);
 const hx=cx+flip*22;
 artPoly('#e4d8c6',[[hx-flip*14,y+3],[hx+flip*12,y+3],[hx+flip*15,y+16],[hx+flip*8,y+24],[hx-flip*10,y+20],[hx-flip*17,y+11]]);
 artPoly('#f3ae5b',[[hx+flip*9,y+13],[hx+flip*22,y+16],[hx+flip*11,y+20],[hx+flip*13,y+16]]);
 ctx.fillStyle='#262339';ctx.fillRect(hx+flip*4,y+8,5,3);
 if(perched)artLine('#ecac61',2,[[cx-9,y+35],[cx-7,y+42],[cx-12,y+43],[cx+12,y+43],[cx+9,y+35]]);
 ctx.restore();
}
function sliceEagleSignals(){
 if(currentLevel!==6)return;
 if(campaignEagleCue>0){
  campaignEagleCue--;
  slicePanel(eagleBoss.defeated?'EYRIE CLEARED':'CLEAN HIT',eagleBoss.defeated?'The path is open. Run through the gate.':'Wait for the next landing.','#ffd58a',60);
 }else if(eagleBoss.active&&eagleBoss.state==='recover'){
  slicePanel('OPENING', 'Dash through it, or stomp from above.','#a8f4ae',60);
 }else if(eagleBoss.active&&eagleBoss.state==='telegraph'){
  slicePanel('DIVE INCOMING','Get off the orange landing mark.','#ffc487',60);
 }else if(campaignEyrieIntroCue>0){
   campaignEyrieIntroCue--;slicePanel('GIANT EAGLE','“One more step, and the sky is mine.”','#d5eaff',60);
 }
}
function sliceNestBackdrop(){
 if(currentLevel!==6)return;
 const xa=15400,xb=17205,rise=x=>270-118*((x-(xa+xb)*.5)/((xb-xa)*.5))**2;
 if(cameraX>xb+40||cameraX+W<xa-40)return;
 const x0=Math.max(xa,Math.floor(cameraX/32)*32-32),x1=Math.min(xb,cameraX+W+64);
 ctx.save();
 const pts=[];
 for(let x=x0;x<x1;x+=24)pts.push([x-cameraX,rise(x)-94]);
 pts.push([x1-cameraX,rise(x1)-94],[x1-cameraX,268],[x0-cameraX,268]);
 const grad=ctx.createLinearGradient(0,112,0,268);grad.addColorStop(0,'#341f29');grad.addColorStop(.6,'#52383a');grad.addColorStop(1,'#80614a');
 ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=grad;ctx.fill();ctx.clip();
 for(let wx=Math.floor(x0/25)*25;wx<x1+20;wx+=25){
   const x=wx-cameraX,y=rise(wx)-97, shake=artRand(wx,6);
   artLine('#241d2a',6,[[x-30,y-5],[x+9,y+48],[x-12,y+96],[x+23,y+129]]);
   artLine(shake>.48?'#a97651':'#704b42',2+shake*2,[[x-28,y-5],[x+12,y+48],[x-9,y+98],[x+23,y+129]]);
   if(wx%4===0)artLine('#dda67995',1,[[x+3,y+42],[x+27,y+27],[x+30,y+10]]);
 }
 for(let j=0;j<6;j++){
   const row=[];
   for(let wx=x0;wx<=x1;wx+=21)row.push([wx-cameraX,rise(wx)-94+j*18+Math.sin(wx*.09+j)*4]);
   if(row.length>1){artLine('#32232a',8,row);artLine(j%2?'#8a5945':'#bd8255',2.4,row.map(([x,y])=>[x,y-1]));}
 }
 ctx.restore();
 for(let i=Math.floor(x0/179);i*179<x1;i++){
  const x=i*179-cameraX,y=rise(i*179)-69;
  artPoly('#e9d4a0',[[x,y+7],[x+13,y-3],[x+33,y-5],[x+24,y+4],[x+8,y+9]]);
  artLine('#99774c',1,[[x-4,y+10],[x+28,y-3]]);
 }
}

let campaignEyrieIntroCue=0,campaignEyrieLineSeen=false;

// Optional upper lanes reward a clean jumping rhythm; the existing lower route stays intact.
const HSL_FAST_LANES={
 17:[1140,6140,11200,16320],18:[1850,5150,9260,16550],19:[1500,5260,8980,12640],
 20:[1390,5420,9350,15770],21:[1600,5110,8820,13200],
 1:[4200,12200],2:[3070,9690],3:[6370],4:[3450,9870],6:[4610],
 7:[3020,11180],8:[6950,13660],9:[7510],10:[4520,13600],
 11:[4460,13710],12:[5400,10350],13:[4620,13950],14:[5040,14400],
 15:[6520],16:[4320,11750]
};
let campaignLanePlatforms=[], campaignLaneRide=false, campaignLastFootstep=-100;
let campaignLaneCarry=0, campaignLaneGroup=null, campaignLaneShown=new Set(), campaignLaneCue=0;

function resetSpeedRouteRun(){
 campaignLaneRide=false;campaignLaneGroup=null;campaignLaneCarry=0;campaignLaneCue=0;
 campaignLastFootstep=-100;
}

// Snap candidate platform chains to solid takeoff and rejoin points. A missed
// jump should put you back on the regular path, not require a route restart.
function speedRouteFloor(x,id){
 const oasis=id===2&&oasisPoolAt(x);
 let floor=oasis?Infinity:campaignTerrain(x,id);
 const ordinary=id<=3?desertPlatforms:id<=6?(id===6?mtnPlatforms:[]):id<=9?cityTerrain.filter(t=>t.isRoof):[];
 for(const t of ordinary){
  if(x<t.x||x>t.x+t.w||t.crumble||!Number.isFinite(t.y))continue;
  floor=Math.min(floor,t.y);
 }
 return floor;
}
function planSpeedRoute(id,anchor,count){
 const stage=getStage(id);
 for(const shift of [0,-65,65,-130,130,-190,190,-255,255,-320,320,-380,380,-570,570,-760,760]){
  const start=anchor+shift,step=226;
  if(start<460||start+(count-1)*step+320>(stage.bossX?stage.checkpointX-650:stage.len-530))continue;
  const entryFloors=(id===14?[-119,-101,-83]:[-98,-54]).map(dx=>speedRouteFloor(start+dx,id));
  const launch=id===14?Math.max(...entryFloors):entryFloors[0];
  if(!Number.isFinite(launch)||launch>H||(id===14&&launch-Math.min(...entryFloors)>34))continue;
  const route=[];
  for(let i=0;i<count;i++){
   const x=start+i*step,w=i===0?209:i===count-1?198:193;
   const floors=Array.from({length:8},(_,j)=>speedRouteFloor(x+3+j*(w-6)/7,id)).filter(y=>Number.isFinite(y)&&y<=H);
   if(!floors.length)break;
   const floor=Math.min(...floors), last=route.at(-1);
   let y=Math.max(115,Math.min(floor-30-i*9,launch-33-i*11));
   if(last)y=Math.min(last.y+23,Math.max(last.y-38,y));
   if(y>floor-16||(!last&&launch-y>82))break;
   route.push({x,y,w,first:i===0,last:i===count-1,i});
  }
  if(route.length!==count)continue;
  const finish=route.at(-1), rejoin=speedRouteFloor(finish.x+finish.w+39,id);
  if(!Number.isFinite(rejoin)||rejoin>H)continue;
  return route;
 }
 return [];
}

function buildFastLanes(id){
 campaignLanePlatforms=[];campaignLaneShown.clear();resetSpeedRouteRun();
 if(id===5){
  // Use the real Snowline shelves rather than placing another path over them.
  for(const [i,p] of ridgeRunway.entries())campaignLanePlatforms.push({...p,native:true,group:i<3?0:1,first:i%3===0,last:i%3===2});
 }else{
  for(const [group,anchor] of (HSL_FAST_LANES[id]||[]).entries()){
   const count=(id===6||id===9||id===16)?3:4;
   const route=planSpeedRoute(id,anchor,count);
   for(const p of route){
    campaignLanePlatforms.push({...p,group});
    for(let k=0;k<4;k++)coins.push({x:p.x+25+k*43,y:p.y-21-(k%2)*2,type:k===3&&p.last?"chip":"gold",collected:false,bobOffset:k*1.2});
   }
  }
 }
}

function landFastLane(grounded){
 const foot=lynx.y+lynx.height, middle=lynx.x+lynx.width*.5;
 const lane=campaignLanePlatforms.find(p=>middle>=p.x&&middle<p.x+p.w&&foot>=p.y&&foot<=p.y+(lynx.dy>0?lynx.dy+.7:1));
 campaignLaneRide=Boolean(lane)&&lynx.dy>=0&&!lynx.airDashActive&&!lynx.isClimbing&&gameState==="playing";
 if(!campaignLaneRide){
  if(grounded||lynx.isClimbing)campaignLaneCarry=0;
  return grounded;
 }
 lynx.y=lane.y-lynx.height;lynx.dy=0;campaignLaneGroup=lane.group;campaignLaneCarry=36;
 if(!campaignLaneShown.has(lane.group)){
  campaignLaneShown.add(lane.group);campaignLaneCue=64;
  playSfx("lanePickup",.33);
 }
 return true;
}

function speedRouteMultiplier(){
 if(campaignLaneRide)return 1.43;
 if(campaignLaneCarry<=0)return 1.16;
 const group=campaignLanePlatforms.filter(p=>p.group===campaignLaneGroup);
 const last=group.at(-1);
 if(!last||lynx.x+lynx.width<group[0].x-30||lynx.x>last.x+last.w+35||lynx.y+lynx.height>Math.max(...group.map(p=>p.y))+20){
  campaignLaneCarry=0;return 1.16;
 }
 return 1.43;
}

function drawSpeedRouteCue(){
 if(campaignLaneCarry>0&&!campaignLaneRide)campaignLaneCarry--;
 if(campaignLaneCue<=0)return;
 campaignLaneCue--;
 ctx.save();
 ctx.globalAlpha=Math.min(1,campaignLaneCue/15);ctx.font="bold 11px system-ui";ctx.textAlign="left";
 ctx.fillStyle="#1a2538e8";ctx.fillRect(W-141,42,131,22);
 ctx.fillStyle="#ffe4a0";ctx.fillRect(W-141,42,3,22);ctx.fillText("»  SPEED ROUTE",W-130,57);
 ctx.restore();
}

function drawSpeedRouteSign(x,y){
 const sx=x-cameraX;
 if(sx>W+20||sx+128<-20)return;
 ctx.save();ctx.textAlign="left";
 artLine("#252b3a",4,[[sx+15,y],[sx+15,y-35]]);
 artPoly("#24283e",[[sx,y-42],[sx+111,y-42],[sx+122,y-32],[sx+111,y-22],[sx,y-22]]);
 artLine("#f6cc7d",2,[[sx+2,y-40],[sx+109,y-40],[sx+118,y-32]]);
 ctx.fillStyle="#ffe5ac";ctx.font="bold 11px system-ui";ctx.fillText("↑  SPEED ROUTE",sx+9,y-28);
 ctx.restore();
}

function polishFootsteps(){
 if(!lynx.grounded||Math.abs(campaignRunVx)<2||lynx.dashActive||frameCount-campaignLastFootstep<Math.max(10,Math.round(26-Math.abs(campaignRunVx)*2)))return;
 campaignLastFootstep=frameCount;
 const world=getStage(currentLevel).world;
 const cue=world===2?(currentLevel===5?"snowStep":"pawScrape"):world===3?"metalStep":world===6?"rainStep":world===5?"stoneStep":"pawScrape";
 playSfx(cue,currentLevel===12?.24:.18);
}
function drawFastLanes(){
 const world=getStage(currentLevel).world,palette=ACT_PALETTES[currentLevel];
 for(const p of campaignLanePlatforms){
  const x=p.x-cameraX,y=p.y,w=p.w;
  if(p.first&&x>-125&&x<W+120){
   const signX=p.x-106,signFloor=speedRouteFloor(signX,currentLevel);
   if(Number.isFinite(signFloor)&&signFloor<=H)drawSpeedRouteSign(signX,signFloor);
   else if(x+w>=-20&&x<=W+20)drawSpeedRouteSign(p.x+10,p.y);
  }
  if(x+w<-20||x>W+20)continue;
  if(p.native){
   artLine("#ffe6a7",1.6,[[x+5,y-1],[x+w-5,y-1]]);
   for(let i=16;i<w-12;i+=32)artLine("#f5c67a",1.4,[[x+i,y+7],[x+i+5,y+3],[x+i+10,y+7]]);
   continue;
  }
  const ground=Math.min(350,campaignTerrain(p.x+p.w*.5));
  ctx.save();
  // Repeat the world's own materials, with the same clear gold edge on any speed lane.
  const trunk=world===2,metal=world===3||world===6, edge=trunk?"#443440":metal?"#263243":"#714d44";
  const cap=trunk?"#b7d8cb":metal?"#8099a2":"#d7a979";
  if(ground>=y+20){
   for(const off of [18,w-22]){
    artPoly(edge,[[x+off-3,y+7],[x+off+4,y+7],[x+off+7,ground],[x+off-5,ground]]);
    artLine(cap+"92",1,[[x+off,y+10],[x+off+2,ground-2]]);
   }
   if(metal)artLine(edge,3,[[x+22,y+13],[x+w-24,y+33],[x+w-16,y+14]]);
   if(trunk)artLine(edge,6,[[x+17,y+35],[x+55,y+10],[x+w-57,y+9],[x+w-21,y+34]]);
  }
  ctx.fillStyle=edge;ctx.fillRect(x,y,w,12);
  ctx.fillStyle=cap;ctx.fillRect(x,y,w,3);
  ctx.fillStyle="#ffe6a7";ctx.fillRect(x,y,w,1);
  for(let k=12;k<w-6;k+=25){
   artLine(metal?"#bcddd3":"#f0d9ad",1.4,[[x+k,y+9],[x+k+5,y+6],[x+k+10,y+9]]);
   if(metal||currentLevel===12){ctx.fillStyle=edge;ctx.fillRect(x+k+1,y+3,2,2);}
  }
  if(p.last){
   artLine(palette?.[7]||"#ffe5a7",2.8,[[x+w-37,y-9],[x+w-30,y-14],[x+w-37,y-19]]);
  }
  ctx.restore();
 }
}
