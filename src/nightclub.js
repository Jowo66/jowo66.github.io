/* ============================================================
   CASA SOFIA NIGHTCLUB - low-poly 3D (engine: lp3d.js)
   The room is baked once; the floor, hologram DJ, moshpit, lasers
   and speakers are drawn live and pulse to a 124 BPM clock
   (locked to the music when the sound is on).
   ============================================================ */
const cv=document.getElementById('bar'),ctx=cv.getContext('2d');
const W=960,H=540,TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const el=id=>document.getElementById(id);
const F=660,CY=262,FLOOR=1.35,ZB=11.5,XW=6.2,CEIL=-2.9,BOOTH_Y=FLOOR-1.25,DJZ=10.7;
const P=(x,y,z)=>[W/2+x*F/z,CY+y*F/z];
const nz=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const CAM={P,f:F,floorY:FLOOR,amb:[.34,.3,.4],fogC:[26,10,46],fogK:z=>clamp((z-5)/16,0,.35),
  lights:[{d:nz([0,-1,0]),c:[230,190,255],k:.85},{d:nz([-1,-.2,0]),c:[255,70,150],k:.85},{d:nz([1,-.2,0]),c:[60,235,255],k:.85},
    {d:nz([0,-.1,1]),c:[39,232,255],k:.6},{d:nz([0,-.2,-1]),c:[255,235,255],k:.55}]};
const HCOLS=[[39,232,255],[255,46,136],[255,179,71],[157,255,58],[199,125,255],[255,90,70]];
const SERIF='"Shippori Mincho B1","Noto Sans",serif',SANS='Rajdhani,"Noto Sans","Segoe UI",sans-serif';
const quad=(c,a,b,d,e)=>{c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.closePath()};
const ent=(parts,x,z,o)=>Object.assign({parts:LP.compile(parts),x,z,yaw:0,sc:1,ph:0,clock:0,arms:{}},o||{});
const box=(x,y,z,w,h,d,c,o)=>Object.assign({p:[x,y,z],s:[w,h,d],c},o||{});
const EMBED=/[?&]embed/.test(location.search);
const AUDIO=(()=>{try{if(EMBED&&parent&&parent.House)return parent.House}catch(e){}return window.House})();

/* ---------- beat clock: follows the music when it plays, free-runs otherwise ---------- */
let time=0,beat=0,kick=0,bar4=0;
/* inside the OS window the Spotify player lives in the main page, so it keeps playing when this window is closed */
const Spot=(function(){try{if(EMBED&&parent&&parent.Spot)return parent.Spot}catch(e){}return window.Spot})();
const SP=Spot?Spot.session:{playing:false,bpm:122,t:null,genre:null,raw:null,aid:null};
const bpmNow=()=>SP.playing?SP.bpm:((AUDIO&&AUDIO.bpm)||124);
function updBeat(dt){
  const ph=!SP.playing&&AUDIO&&AUDIO.phase?AUDIO.phase():-1;
  if(ph>=0)beat=ph;else beat+=dt*bpmNow()/60;
  const fr=beat-Math.floor(beat);kick=Math.exp(-fr*5.5);bar4=Math.floor(beat/4);
}

/* ---------- baked room ---------- */
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
function textQuad(c,txt,TL,TR,BL,w,h,col,font){
  c.save();c.setTransform((TR[0]-TL[0])/w,(TR[1]-TL[1])/w,(BL[0]-TL[0])/h,(BL[1]-TL[1])/h,TL[0],TL[1]);
  c.font=font;c.textAlign='center';c.textBaseline='middle';c.shadowColor=col;c.shadowBlur=10;c.fillStyle=col;c.fillText(txt,w/2,h/2);c.shadowBlur=0;c.restore();
}
function bake(){
  const c=bg.getContext('2d');
  c.fillStyle='#05030a';c.fillRect(0,0,W,H);
  let g=c.createLinearGradient(0,P(0,CEIL,ZB)[1],0,P(0,FLOOR,ZB)[1]);g.addColorStop(0,'#0c0618');g.addColorStop(1,'#1a0a30');
  c.fillStyle=g;quad(c,P(-XW,CEIL,ZB),P(XW,CEIL,ZB),P(XW,FLOOR,ZB),P(-XW,FLOOR,ZB));c.fill();
  // back wall panels
  c.fillStyle='rgba(39,232,255,.12)';for(let x=-6;x<=6;x+=1.5)quad(c,P(x-.03,CEIL,ZB),P(x+.03,CEIL,ZB),P(x+.03,FLOOR,ZB),P(x-.03,FLOOR,ZB)),c.fill();
  // side walls with LED strips
  [-1,1].forEach(sd=>{
    const x=sd*XW;g=c.createLinearGradient(P(x,0,.8)[0],0,P(x,0,ZB)[0],0);g.addColorStop(0,'#07040f');g.addColorStop(1,'#150a28');
    c.fillStyle=g;quad(c,P(x,CEIL,.8),P(x,CEIL,ZB),P(x,FLOOR,ZB),P(x,FLOOR,.8));c.fill();
    [[-1.7,'#ff2e88'],[.2,'#27e8ff'],[1.0,'#ff2e88']].forEach(([y,col])=>{c.strokeStyle=col;c.lineWidth=2;c.shadowColor=col;c.shadowBlur=8;c.beginPath();const a=P(x,y,.8),b=P(x,y,ZB);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.shadowBlur=0});
  });
  // ceiling truss
  c.fillStyle='#0a0614';quad(c,P(-XW,CEIL,.8),P(XW,CEIL,.8),P(XW,CEIL,ZB),P(-XW,CEIL,ZB));c.fill();
  c.strokeStyle='#2a2438';c.lineWidth=2;for(let z=2;z<ZB;z+=2.6){const a=P(-XW,CEIL+.12,z),b=P(XW,CEIL+.12,z);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
  // floor base
  g=c.createLinearGradient(0,P(0,FLOOR,ZB)[1],0,H);g.addColorStop(0,'#150a24');g.addColorStop(1,'#05020a');
  c.fillStyle=g;quad(c,P(-XW,FLOOR,.8),P(XW,FLOOR,.8),P(XW,FLOOR,ZB),P(-XW,FLOOR,ZB));c.fill();
  // neon signs on the side walls, in many scripts
  const SW=[[-1,3.0,-1.4,'クラブ','#ff2e88'],[-1,6.2,-1.5,'КЛУБ','#ffb347'],[-1,9.0,-1.3,'클럽','#27e8ff'],[1,3.4,-1.5,'نادي','#27e8ff'],[1,6.4,-1.6,'DISCO','#9dff3a'],[1,9.0,-1.3,'Ihe Ụtụtụ','#ff2e88']];
  SW.forEach(([sd,z,y,t,col])=>{
    const x=sd*(XW-.03),zl=sd<0?z:z+1.5,zr=sd<0?z+1.5:z,TL=P(x,y,zl),TR=P(x,y,zr),BL=P(x,y+.6,zl);
    c.fillStyle='#08040f';quad(c,TL,TR,P(x,y+.6,zr),BL);c.fill();c.strokeStyle=col;c.lineWidth=2;c.shadowColor=col;c.shadowBlur=12;quad(c,TL,TR,P(x,y+.6,zr),BL);c.stroke();c.shadowBlur=0;
    textQuad(c,t,TL,TR,BL,100,40,col,'800 28px '+SERIF);
  });
  // exit door
  {const x0=4.3,x1=5.6,y0=FLOOR-2.1;c.fillStyle='#090512';quad(c,P(x0,y0,ZB-.02),P(x1,y0,ZB-.02),P(x1,FLOOR,ZB-.02),P(x0,FLOOR,ZB-.02));c.fill();
   c.strokeStyle='#9dff3a';c.lineWidth=2.5;c.shadowColor='#9dff3a';c.shadowBlur=10;quad(c,P(x0,y0,ZB-.02),P(x1,y0,ZB-.02),P(x1,FLOOR,ZB-.02),P(x0,FLOOR,ZB-.02));c.stroke();c.shadowBlur=0;
   const q=P(4.95,y0-.26,ZB-.02);c.fillStyle='#9dff3a';c.shadowColor='#9dff3a';c.shadowBlur=10;c.font='800 '+Math.round(.24*F/ZB)+'px '+SERIF;c.textAlign='center';c.textBaseline='middle';c.fillText('出口 EXIT',q[0],q[1]);c.shadowBlur=0}
}

/* ---------- people ---------- */
const SKIN=['#f2c9a5','#e0a981','#c68863','#9a6240','#6d4430','#4a2d22','#9fd6c6','#c9b6e8'];
const HAIR=['#1a1423','#ff2e88','#27e8ff','#ffb347','#7c5cff','#e8e8e8','#35d07f','#c0392b'];
const COAT=['#2b3a67','#5b2a86','#8c1d4f','#1f6f78','#7a4a1e','#3a3a46','#a8324a','#2d5a3d','#161320','#d6246e'];
const hsl=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return'#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')};
const rcol=()=>hsl(Math.floor(Math.random()*360),70+Math.random()*25,45+Math.random()*20);
/* a patterned garment is built from thin extra boxes slightly proud of the base, so it shows from front and back */
function garment(L,kind,y0,h,w,d,c,pat,pc){
  L.push({p:[0,y0,0],s:[w,h,d],c});
  if(!pat)return;
  const W2=w+.014,D2=d+.014;
  if(pat==='stripes'||pat==='plaid')for(let k=0;k<4;k++)L.push({p:[0,y0+h*(2*k+.5)/8,0],s:[W2,h/8,D2],c:pc});
  if(pat==='vstripes'||pat==='plaid')for(let k=0;k<4;k++)L.push({p:[-w*.375+k*w*.25,y0,0],s:[w*.07,h,D2],c:pc});
  if(pat==='polka')for(let k=0;k<7;k++){const x=(Math.random()-.5)*(w-.12),y=y0+.03+Math.random()*(h-.1);[-1,1].forEach(sd=>L.push({p:[x,y,sd*(d/2+.004)],s:[.07,.07,.02],c:pc}))}
}
function femParts(l){
  const L=[],sk=l.skin,lg=.15;
  L.push({p:[-.11,0,0],s:[lg,.82,.18],c:sk,sw:.55,ph:0},{p:[.11,0,0],s:[lg,.82,.18],c:sk,sw:.55,ph:Math.PI});
  if(l.outfit==='crop'){
    L.push({p:[0,.78,0],s:[.42,.26,.24],c:sk});                       /* bare midriff */
    garment(L,'top',1.0,.5,.46,.26,l.c1,null);                         /* crop top */
    garment(L,'skirt',.5,.34,.5,.3,l.c2,l.pat,l.pc);                   /* mini skirt */
  }else{
    L.push({p:[0,1.3,0],s:[.44,.2,.25],c:sk});                         /* bare shoulders */
    garment(L,'bodice',.9,.4,.46,.26,l.c1,l.pat,l.pc);                 /* strapless bodice */
    garment(L,'skirt',.4,.52,.54,.32,l.c1,l.pat,l.pc);                 /* knee-length skirt */
  }
  L.push({p:[-.3,.76,0],s:[.12,.72,.14],c:sk,sw:.5,ph:Math.PI,ak:'L'},{p:[.3,.76,0],s:[.12,.72,.14],c:sk,sw:.5,ph:0,ak:'R'});
  L.push({p:[0,1.5,0],s:[.22,.26,.22],c:sk,tp:.82},{p:[0,1.74,0],s:[.25,.09,.25],c:l.hair,tp:.9});
  if(l.bun)L.push({p:[0,1.82,-.08],s:[.16,.16,.16],c:l.hair});else L.push({p:[0,1.1,-.13],s:[.27,.66,.1],c:l.hair,tp:.85});
  L.push({p:[-.14,1.48,.08],s:[.03,.08,.03],c:'#ffb347',e:true},{p:[.14,1.48,.08],s:[.03,.08,.03],c:'#ffb347',e:true});
  return L;
}
function rawParts(l){return (l.fem?femParts(l):LP.human({coat:l.coat,pant:l.pant,skin:l.skin,hair:l.hair,hat:l.hat})).concat(costumeParts(l))}
/* ---------- costumes: new arrivals dress to the culture of the track that is playing ---------- */
const CUL={'Amapiano':'sa','Gqom':'sa','Afro house':'af','Latin house':'la','Soul house':'so','City pop':'cp','Grime':'gr','Brazilian phonk':'br'};
const GREET={sa:['Yebo!','Sharp!','Ewe!','Heita!'],af:['Ayo!','Eyaa!','Wahala!','Jejeje!'],la:['\u00a1VAMOS!','\u00a1Dale!','\u00a1Ay\u00e1!'],so:['Groovy!','Right on!','Soul!'],cp:['\u3044\u3044\u306d!','\u30ca\u30a4\u30b9!','\u30d5\u30a1\u30f3\u30ad\u30fc!'],gr:['Oi oi!','Bruv!','Lyrical!'],br:['\u00ca!','Bora!','Partiu!','T\u00e1 ligado!']};
function themeLook(l,g){
  const c=CUL[g];if(!c)return l;l.cul=c;
  const vivid=()=>pick(['#ffb800','#e63946','#00a86b','#2a6fdb','#ff6b1a','#8f2de0']),a=l.acc={c1:vivid(),c2:pick(['#ffffff','#e63946','#2a6fdb','#00a86b','#ffd23f'])};
  if(c==='sa'){ /* indigo shweshwe-style print, doek or bucket hat, bead collar */
    if(l.fem){l.outfit='dress';l.c1=pick(['#27408b','#7a2e1d','#2d5a8c']);l.pat='plaid';l.pc='#f2efe6'}else{l.coat=vivid();l.hat=null}
  }else if(c==='af'){ /* ankara / dashiki prints and a gele */
    if(l.fem){l.outfit='dress';l.c1=vivid();l.pat='vstripes';l.pc=pick(['#ffd23f','#ffffff','#111018'])}else{l.coat=vivid();l.hat=null}
  }else if(c==='la'){ /* ruffled red dress / white guayabera and a sombrero */
    if(l.fem){l.outfit='dress';l.c1='#d9232d';l.pat='polka';l.pc='#ffffff'}else{l.coat='#efe9da';l.pant='#262033';l.hat=null}
  }else if(c==='so'){ /* 70s: afro, shades, medallion */
    l.hair='#1a0f0a';l.bun=false;if(l.fem){l.outfit='crop';l.c1='#e08a1e';l.c2='#6b2d5c';l.pat='stripes';l.pc='#ffc846'}else{l.coat=pick(['#a0522d','#c97b1a','#6b2d5c']);l.hat=null}
  }else if(c==='cp'){ /* 80s Tokyo pastels with shoulder pads */
    const ps=()=>pick(['#ff9ecf','#7fe0d6','#b9a7ff','#ffd27f','#9ad0ff']);a.c1=ps();
    if(l.fem){l.outfit='crop';l.c1=ps();l.c2=ps();l.pat=null}else{l.coat=ps();l.hat=null}
  }else if(c==='br'){ /* Brazilian funk/phonk: yellow-green-blue streetwear, cap, shades, gold chain */
    const bc=()=>pick(['#ffd200','#009c3b','#002776','#ffffff']);a.c1=bc();
    if(l.fem){l.outfit='crop';l.c1=bc();l.c2=pick(['#009c3b','#002776','#ffd200']);l.pat=null}else{l.coat=bc();l.pant=pick(['#14161e','#1d2b3a','#262033']);l.hat=null}
  }else if(c==='gr'){ /* London: dark tracksuit, cap, chain */
    if(l.fem){l.outfit='crop';l.c1='#1b1f2a';l.c2='#2b2b36';l.pat=null}else{l.coat='#1b1f2a';l.pant='#14161e';l.hat=null}
  }
  return l;
}
function costumeParts(l){
  const c=l.cul;if(!c)return[];const a=l.acc||{c1:'#e63946',c2:'#fff'},f=l.fem,L=[];
  if(c==='sa'){
    if(f){L.push(box(0,1.71,0,.29,.15,.29,a.c1),box(0,1.82,-.03,.15,.12,.15,a.c2))}else{L.push(box(0,1.72,0,.42,.03,.42,a.c1),box(0,1.74,0,.27,.13,.27,a.c1,{tp:.85}))}
    L.push(box(0,1.36,0,.3,.05,.28,a.c2),box(0,1.31,.1,.2,.04,.1,'#ffffff'),box(0,1.27,.12,.1,.04,.06,'#e63946'));
  }else if(c==='af'){
    if(f)L.push(box(0,1.7,0,.3,.1,.3,a.c1),box(0,1.8,0,.5,.12,.3,a.c1,{tp:.8}),box(.18,1.86,0,.14,.1,.14,a.c2));else{L.push(box(0,1.73,0,.25,.1,.25,a.c1,{tp:.9}));for(let k=0;k<3;k++)L.push(box(0,.62+k*.2,0,.47,.06,.28,a.c2))}
    L.push(box(0,1.36,0,.31,.05,.29,'#ffc846',{e:true}));
  }else if(c==='la'){
    L.push(box(0,1.73,0,.72,.03,.72,'#d9b45a'),box(0,1.75,0,.27,.2,.27,'#d9b45a',{tp:.8}),box(0,1.77,0,.28,.04,.28,'#c0242d'));
    if(f)L.push(box(-.16,1.62,.1,.1,.1,.05,'#ff3355'));else L.push(box(0,.5,0,.47,.07,.28,'#c0242d'),box(0,1.2,.14,.08,.14,.02,'#c0242d'));
  }else if(c==='so'){
    L.push(box(0,1.7,-.04,.42,.32,.3,l.hair),box(0,1.4,-.14,.36,.3,.1,l.hair),box(0,1.6,.115,.27,.06,.03,'#2a1a10'),box(0,1.12,.15,.08,.08,.03,'#ffc846',{e:true}),box(0,1.36,0,.3,.05,.28,'#f2efe6'));
  }else if(c==='cp'){
    L.push(box(0,1.6,.115,.27,.06,.03,'#101018'),box(0,1.6,.118,.1,.03,.02,'#ff7ac8',{e:true}),box(-.3,1.42,0,.2,.1,.3,a.c1),box(.3,1.42,0,.2,.1,.3,a.c1),box(0,1.7,0,.25,.04,.25,'#ff6ec7'));
    if(f)L.push(box(0,1.8,-.1,.34,.1,.08,'#ff6ec7'));
  }else if(c==='br'){
    L.push(box(0,1.72,0,.26,.1,.26,a.c1),box(0,1.72,.16,.22,.03,.14,a.c1),box(0,1.6,.115,.27,.06,.03,'#101018'),box(0,1.26,.14,.24,.04,.03,'#ffc846',{e:true}),box(0,1.17,.145,.08,.08,.03,'#ffc846',{e:true}));
    if(!f)L.push(box(0,.95,.135,.14,.14,.02,l.coat==='#ffd200'?'#009c3b':'#ffd200'));
  }else if(c==='gr'){
    L.push(box(0,1.72,0,.26,.1,.26,'#101018'),box(0,1.72,.16,.22,.03,.14,'#101018'),box(0,1.28,.14,.22,.04,.03,'#ffc846',{e:true}),box(0,1.2,.145,.07,.07,.03,'#ffc846',{e:true}));
    if(!f)L.push(box(-.2,.5,.132,.04,.7,.02,'#ffffff'),box(.2,.5,.132,.04,.7,.02,'#ffffff'));
  }
  return L;
}
function walkParts(l){return LP.compile(rawParts(l))}
/* battle dancers get real joints: thigh+shin (knees) and upper arm+forearm (elbows) */
function articulate(raw){
  const legs=raw.filter(p=>p.sw&&Math.abs(p.s[1]-.82)<.01),arms=raw.filter(p=>p.ak),keep=raw.filter(p=>!legs.includes(p)&&!arms.includes(p));
  legs.forEach((lg,i)=>{const s=lg.p[0]<0?'L':'R',x=lg.p[0];
    keep.push({p:[x,.41,0],s:[lg.s[0],.41,lg.s[2]],c:lg.c,ak:'t'+s});
    keep.push({p:[x,0,0],s:[lg.s[0]*.92,.41,lg.s[2]*.92],c:lg.c,ak:'k'+s,pk:'t'+s,pv:[.82,0]})});
  arms.forEach(a=>{const s=a.ak,x=a.p[0],py=a.p[1];
    keep.push({p:[x,py+.36,0],s:[a.s[0],.36,a.s[2]],c:a.c,ak:'u'+s});
    keep.push({p:[x,py,0],s:[a.s[0]*.92,.36,a.s[2]*.92],c:a.c,ak:'e'+s,pk:'u'+s,pv:[py+.72,0]})});
  return keep;
}
function newLook(g){
  const fem=Math.random()<.5,l={fem,bun:Math.random()<.35,skin:pick(SKIN),hair:pick(HAIR),coat:pick(COAT),pant:pick(['#14101e','#262033','#1d2b3a','#2a1a36']),hat:fem?null:pick([null,null,null,'cap'])};
  if(fem){l.outfit=Math.random()<.5?'crop':'dress';l.c1=rcol();l.c2=rcol();l.pat=Math.random()<.45?pick(['stripes','vstripes','polka','plaid']):null;l.pc=pick(['#ffffff','#111018','#ffe14a',rcol()])}
  return themeLook(l,g);
}
const BANGS=['ドン!','BAM!','OOF!','쾅!','БАМ!','¡PUM!','Ewo!','OI!','ぐっ','AIE!'];
const PIT={x:0,z:6.6};
const CAP=40,QUOTA=Math.round(CAP*.3),DOOR={x:4.95,z:11.2};
let battle={on:false,A:null,B:null,turn:0,t:0,phase:'idle',scoreA:0,scoreB:0,round:1,move:null,mv:0};
const STYLES=['mosh','disco','rave','wave','sway','minister'],STYLE_NAMES=['Mosh','Disco','Rave','Wave','Sway','Minister of Enjoyment'];
let style='mosh',styleI=0;
let dancers=[],edge=[],bns=[],sw={removed:0,assigned:0,xt:0},sweeping=false,mode='pogo',modeT=6,spinDir=1,bursts=[],drops=0,flash=0;
function mkDancer(i,isEdge,g){
  const look=newLook(g),a=Math.random()*TAU,r=Math.sqrt(Math.random())*2.9;
  const d={look,x:PIT.x+Math.cos(a)*r,z:PIT.z+Math.sin(a)*r*.8,vx:0,vz:0,ang:a,rad:.7+Math.random()*1.3,seed:Math.random()*9,lunge:0,tgt:null,nextL:rnd(.5,3),spin:0,e:null,state:'dance',alpha:1};
  if(isEdge){d.x=(Math.random()<.5?-1:1)*rnd(5.0,5.8);d.z=rnd(3.6,9.3);d.home=[d.x,d.z]}
  d.e=ent(walkParts(look),d.x,d.z,{sc:rnd(.95,1.06),yaw:rnd(0,TAU)});
  return d;
}
function initCrowd(){for(let i=0;i<24;i++)dancers.push(mkDancer(i));for(let i=0;i<8;i++)edge.push(mkDancer(i,true))}
function burst(x,z,txt){bursts.push({x,z,t:0,txt:txt||pick(BANGS),r:rnd(-.25,.25)})}
function updCrowd(dt){
  modeT-=dt;if(modeT<=0){
    const r=Math.random();mode=mode==='pogo'?(r<.6?'circle':'pogo'):'pogo';
    if(mode==='circle')spinDir=Math.random()<.5?-1:1;modeT=mode==='circle'?rnd(5,8):rnd(7,12);
  }
  const jump=Math.abs(Math.sin(beat*Math.PI));
  const live=dancers.filter(o=>o.state==='dance');
  if(style==='minister'&&!battle.on)updMinister(dt,live);else if(mn.c)endMinister(false);
  dancers.forEach(d=>{
    const e=d.e;e.clock=time;
    if(d.state!=='dance'){movers(d,dt,jump);return}
    if(battle.on){battleDancer(d,live.indexOf(d),dt,jump);return}
    if(style==='minister'){ministerDancer(d,dt,jump,live);return}
    if(style!=='mosh'){choreo(d,live.indexOf(d),dt,jump);return}
    if(mode==='circle'){
      d.ang+=dt*1.5*spinDir*(1.2-d.rad*.25);
      const tx=PIT.x+Math.cos(d.ang)*(d.rad+.35),tz=PIT.z+Math.sin(d.ang)*(d.rad+.35)*.75;
      d.vx=(tx-d.x)/Math.max(dt,.001)*.0;d.x+=(tx-d.x)*Math.min(1,dt*5);d.z+=(tz-d.z)*Math.min(1,dt*5);
      const hx=-Math.sin(d.ang)*spinDir,hz=Math.cos(d.ang)*.75*spinDir;e.yaw=Math.atan2(hx,hz);e.ph+=dt*9;
    }else{
      /* pogo mosh: spring to the pit, push apart, lunge at neighbours */
      let ax=(PIT.x-d.x)*1.1,az=(PIT.z-d.z)*1.1;
      live.forEach(o=>{if(o===d)return;const dx=d.x-o.x,dz=d.z-o.z,q=Math.hypot(dx,dz);if(q<.62&&q>.001){ax+=dx/q*(.62-q)*14;az+=dz/q*(.62-q)*14}});
      ax+=Math.sin(time*2.1+d.seed)*1.4;az+=Math.cos(time*1.7+d.seed*1.3)*1.4;
      d.nextL-=dt;
      if(d.lunge>0){d.lunge-=dt;if(d.tgt&&d.tgt.state==='dance'){const dx=d.tgt.x-d.x,dz=d.tgt.z-d.z,q=Math.hypot(dx,dz);
          if(q>.01){ax+=dx/q*40;az+=dz/q*40;e.yaw=Math.atan2(dx,dz)}
          if(q<.52&&!d.hit){d.hit=true;const t=d.tgt;t.vx+=dx/(q||1)*4.2;t.vz+=dz/(q||1)*4.2;t.spin=.5;t.e.arms.L=-2.8;burst((d.x+t.x)/2,(d.z+t.z)/2);d.lunge=Math.min(d.lunge,.08)}}}
      else if(d.nextL<=0){d.tgt=pick(live.filter(o=>o!==d))||null;d.lunge=.34;d.nextL=rnd(1.2,3.6);d.hit=false}
      d.vx=(d.vx+ax*dt)*Math.pow(.04,dt);d.vz=(d.vz+az*dt)*Math.pow(.04,dt);
      d.x+=d.vx*dt;d.z+=d.vz*dt;
      if(d.lunge<=0){e.yaw+=Math.sin(time*.9+d.seed)*dt*.8}
      e.ph+=dt*(5+Math.hypot(d.vx,d.vz)*3);
    }
    d.x=clamp(d.x,-4.6,4.6);d.z=clamp(d.z,3.8,9.2);
    if(d.spin>0){d.spin-=dt;e.yaw+=dt*16}
    e.x=d.x;e.z=d.z;e.elev=jump*(mode==='circle'?.12:.3)+(d.lunge>0?.1:0);
    e.arms.L=-2.5+Math.sin(beat*Math.PI*2+d.seed)*.5;e.arms.R=-2.6+Math.cos(beat*Math.PI*2+d.seed*1.3)*.5;
    if(d.spin>0)e.arms.L=-2.8;
  });
  edge.forEach(d=>{const e=d.e;e.clock=time;if(d.state!=='dance'){movers(d,dt,jump);return}e.x=d.home[0];e.z=d.home[1]+Math.sin(time*.7+d.seed)*.15;e.elev=jump*.16;e.ph+=dt*2.4;e.yaw=Math.PI*.5*(d.home[0]<0?1:-1)*.5+Math.sin(time+d.seed)*.5;
    e.arms.L=-1.2+Math.sin(beat*Math.PI*2+d.seed)*1.3;e.arms.R=-1.0+Math.sin(beat*Math.PI*2+d.seed+1.5)*1.1});
  /* patrons come and go all night: the crowd size drifts around ~32 (24-38), up to 40 if you hit Hype */
  popT_t-=dt;if(popT_t<=0){popT_t=rnd(10,20);popT=clamp(32+Math.round((Math.random()+Math.random()+Math.random()-1.5)*8),24,38)}
  churnT-=dt;
  if(churnT<=0){churnT=rnd(1.2,3.2);
    const tot=dancers.concat(edge).filter(d=>d.state!=='out').length+arrivals.length;
    const leave=()=>{const pool=dancers.concat(edge).filter(d=>d.state==='dance'&&!d.claimed&&!d.role&&d!==mn.c&&d!==battle.A&&d!==battle.B);
      if(pool.length<=8)return false;const v=pick(pool);v.state='out';v.e.arms.L=-1;burst(v.e.x,v.e.z,pick(['BYE!','\u307e\u305f\u306d','Ciao!','Au revoir','Hamba kahle','See ya','Tchau!']));return true};
    if(tot>popT){leave()}
    else if(tot<popT){arrivals.push(time+rnd(.2,1.2))}
    else if(leave())arrivals.push(time+5);          /* a swap: someone leaves, a new person arrives ~5s later */
  }
  arrivals.sort((x,y)=>x-y);
  if(arrivals.length&&arrivals[0]<=time){arrivals.shift();hype()}
  updBattle(dt);
  bursts.forEach(b=>b.t+=dt);bursts=bursts.filter(b=>b.t<.9);
  dancers=dancers.filter(d=>!d.dead);edge=edge.filter(d=>!d.dead);
  updBouncer(dt);
}
/* ---------- Minister of Enjoyment: a ring forms round one dancer, who performs for 10-20s, then rejoins the crowd ---------- */
let churnT=4,popT=32,popT_t=0;const arrivals=[];
const mn={c:null,t:0,dur:0,mv:-1,mt:0,dir:1,last:null};
function endMinister(rotate){
  const d=mn.c;if(d){endBattleDancer(d);d.e.parts=LP.compile(walkParts(d.look));d.e.arms={};d.e.elev=0;d.role=null;mn.last=d}
  mn.c=null;mn.mv=-1;
}
function updMinister(dt,live){
  if(mn.c&&(mn.c.state!=='dance'||mn.c.dead||!live.includes(mn.c)))endMinister();
  if(mn.c){mn.t+=dt;mn.mt+=dt;if(mn.t>=mn.dur){const old=mn.c;endMinister();burst(old.e.x,old.e.z,'ENJOYED!')}}
  if(!mn.c&&live.length>3){
    const pool=live.filter(o=>o!==mn.last),c=pick(pool.length?pool:live);
    mn.c=c;mn.t=0;mn.dur=rnd(10,20);mn.mv=-1;mn.mt=99;mn.dir=Math.random()<.5?-1:1;
    c.e.parts=LP.compile(articulate(rawParts(c.look)));c.e.arms={};c.spin=0;c.lunge=0;c.role='min';burst(c.e.x,c.e.z-.3,'MINISTER!');
  }
}
function ministerDancer(d,dt,jump,live){
  const e=d.e;d.vx=d.vz=0;d.spin=0;d.lunge=0;
  const c=mn.c;
  if(d===c){
    const ar=e.arms;['uL','uR','eL','eR','tL','tR','kL','kR'].forEach(q=>ar[q]=0);
    const o={elev:0,slide:0,yaw:0,pt:0,rl:0},bpm=bpmNow();
    if(mn.mt*bpm/60>=8||mn.mv<0){let m;do{m=Math.floor(Math.random()*MOVES.length)}while(m===mn.mv);mn.mv=m;mn.mt=0}
    MOVES[mn.mv][1](e,mn.mt*bpm/60,o);
    d.x+=(PIT.x-d.x)*Math.min(1,dt*3);d.z+=(PIT.z-d.z)*Math.min(1,dt*3);
    e.x=d.x+o.slide*.6;e.z=d.z;e.elev=o.elev;e.ph=0;
    const kk=Math.min(1,dt*12);e.pt=(e.pt||0)+(o.pt-(e.pt||0))*kk;e.rl=(e.rl||0)+(o.rl-(e.rl||0))*kk;
    e.yaw+=((Math.PI+o.yaw-e.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*(o.yaw?20:8));
    return;
  }
  const ring=live.filter(o=>o!==c),n=Math.max(1,ring.length),k=Math.max(0,ring.indexOf(d));
  const a=k/n*TAU+time*.3*mn.dir,r=1.7+n*.055;
  const tx=PIT.x+Math.cos(a)*r,tz=PIT.z+Math.sin(a)*r*.72;
  d.x+=(tx-d.x)*Math.min(1,dt*3.5);d.z+=(tz-d.z)*Math.min(1,dt*3.5);d.x=clamp(d.x,-4.7,4.7);d.z=clamp(d.z,3.8,9.2);
  e.x=d.x;e.z=d.z;e.elev=jump*.22;e.ph+=dt*3;e.pt=e.rl=0;
  const want=Math.atan2(PIT.x-d.x,PIT.z-d.z);e.yaw+=((want-e.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*8);
  e.arms.L=-2.7+Math.sin(beat*Math.PI*2+d.seed)*.4;e.arms.R=-2.7-Math.sin(beat*Math.PI*2+d.seed)*.4;
}
/* ---------- dance styles: everyone drifts into a grid and does one routine ---------- */
function choreo(d,k,dt,jump){
  const e=d.e,col=k%9,row=Math.floor(k/9),tx=(col-4)*.9,tz=clamp(4.2+row*.85,3.9,9.0);
  d.x+=(tx-d.x)*Math.min(1,dt*2.6);d.z+=(tz-d.z)*Math.min(1,dt*2.6);d.vx=d.vz=0;d.spin=0;d.lunge=0;
  const bp=beat*Math.PI*2,ph=d.seed;let x=d.x,elev=0,yaw=Math.PI,L,R;
  if(style==='disco'){
    const pt=Math.floor(beat/2)%2;                       /* John Travolta point, alternating sides */
    L=pt?-2.9:-.2;R=pt?-.2:-2.9;L+=Math.sin(bp)*.15;R+=Math.sin(bp)*.15;elev=Math.abs(Math.sin(beat*Math.PI))*.1;yaw=Math.PI+(pt?.35:-.35);e.ph+=dt*3;
    if(Math.floor(beat)%16===15)yaw+=Math.sin(beat*Math.PI*2)*3;
  }else if(style==='rave'){
    L=-2.6+Math.sin(bp*2)*.4;R=-2.6-Math.sin(bp*2)*.4;elev=jump*.55;yaw=0;e.ph+=dt*6;
  }else if(style==='wave'){
    const w=Math.sin(beat*Math.PI*.5*2-d.x*.9);const up=Math.max(0,w);
    L=-.3-up*2.5;R=-.3-up*2.5;elev=up*.35;yaw=Math.PI;e.ph+=dt*2;
  }else{
    x+=Math.sin(beat*Math.PI*.5+ph*.2)*.18;L=-1.2+Math.sin(beat*Math.PI*.5+ph)*.9;R=-1.2-Math.sin(beat*Math.PI*.5+ph)*.9;elev=0;yaw=Math.PI+Math.sin(beat*Math.PI*.5)*.3;e.ph+=dt*1.2;
  }
  e.x=x;e.z=d.z;e.elev=elev;e.arms.L=L;e.arms.R=R;e.yaw+=((yaw-e.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*8);
}
/* ---------- dance battle: two dancers in the middle, everyone else cheering from the sidelines ---------- */
const pulse=x=>Math.max(0,Math.sin(x*Math.PI));
const MOVES=[
 ['ELBOW STRIKE',(e,b,o)=>{const s=Math.floor(b)%2?'L':'R',q=s==='L'?'R':'L',p=pulse(b%1);e.arms['u'+s]=-1.4*p-.2;e.arms['e'+s]=-2.5*p;e.arms['u'+q]=.5*p;e.arms['e'+q]=-1.1;o.elev=p*.1;o.slide=p*.2}],
 ['KNEE STRIKE',(e,b,o)=>{const s=Math.floor(b)%2?'L':'R',p=pulse(b%1);e.arms['t'+s]=-1.7*p;e.arms['k'+s]=2.1*p;e.arms.uL=-.9-p*.5;e.arms.eL=-1.4;e.arms.uR=-.9-p*.5;e.arms.eR=-1.4;o.elev=p*.28}],
 ['ROBOT',(e,b,o)=>{const st=Math.floor(b*2)%2;e.arms.uL=st?-1.57:-.15;e.arms.eL=st?-1.57:-.3;e.arms.uR=st?-.15:-1.57;e.arms.eR=st?-.3:-1.57;e.arms.tL=st?.35:-.35;e.arms.tR=-e.arms.tL}],
 ['MOONWALK',(e,b,o)=>{const w=Math.sin(b*Math.PI);e.arms.tL=w*.55;e.arms.tR=-w*.55;e.arms.kL=Math.max(0,w)*1.0;e.arms.kR=Math.max(0,-w)*1.0;e.arms.uL=-.5;e.arms.eL=-.8;e.arms.uR=.3;e.arms.eR=-.5;o.slide=-(b%4)*.2}],
 ['SPIN',(e,b,o)=>{e.arms.uL=e.arms.uR=-2.2;e.arms.eL=e.arms.eR=-.35;e.arms.tL=-.5;e.arms.kL=.9;e.arms.tR=.2;o.yaw=b*Math.PI*1.6;o.elev=.12}],
 ['DAB',(e,b,o)=>{const p=pulse(b%2/2);e.arms.uR=-2.8;e.arms.eR=-.2;e.arms.uL=-1.5;e.arms.eL=-2.5;e.arms.tL=-.3;e.arms.kL=.5;o.elev=p*.08}],
 ['FIST PUMP',(e,b,o)=>{const p=Math.sin(b*Math.PI*2);e.arms.uL=-2.6;e.arms.uR=-2.6;e.arms.eL=-.9-p*.8;e.arms.eR=-.9+p*.8;e.arms.tL=p*.3;e.arms.tR=-p*.3;o.elev=Math.abs(p)*.15}],
 ['WINDMILL',(e,b,o)=>{const p=b*.5;o.pt=-1.5;o.elev=-.62;o.yaw=b*Math.PI*1.1;e.arms.tL=-1.9+Math.sin(p*6.28)*.3;e.arms.tR=-1.9-Math.sin(p*6.28)*.3;e.arms.kL=.25;e.arms.kR=.25;e.arms.uL=-.9;e.arms.eL=-.4;e.arms.uR=-.9;e.arms.eR=-.4}],
 ['HEADSPIN',(e,b,o)=>{o.pt=Math.PI;o.elev=.42;o.yaw=b*Math.PI*2.4;e.arms.uL=e.arms.uR=-2.9;e.arms.eL=e.arms.eR=-.2;e.arms.tL=-.55;e.arms.tR=.55;e.arms.kL=.4;e.arms.kR=.4}],
 ['SIX-STEP',(e,b,o)=>{const w=Math.sin(b*Math.PI*2);o.pt=1.15;o.elev=-.38;o.yaw=b*.45;e.arms.uL=e.arms.uR=-1.2;e.arms.eL=e.arms.eR=-.1;e.arms.tL=w*.95;e.arms.kL=Math.max(0,-w)*1.2;e.arms.tR=-w*.95;e.arms.kR=Math.max(0,w)*1.2}],
 ['BABY FREEZE',(e,b,o)=>{const sh=Math.sin(b*Math.PI*8)*.02;o.pt=.95+sh;o.rl=.55;o.elev=-.25;e.arms.uL=-1.1;e.arms.eL=-.1;e.arms.uR=-.5;e.arms.eR=-1.9;e.arms.tL=-1.7;e.arms.kL=.9;e.arms.tR=-1.2;e.arms.kR=1.5}],
 ['BACKSPIN',(e,b,o)=>{o.pt=-1.25;o.elev=-.5;o.yaw=-b*Math.PI*1.8;e.arms.tL=-1.6;e.arms.kL=1.7;e.arms.tR=-1.6;e.arms.kR=1.7;e.arms.uL=e.arms.uR=-.7;e.arms.eL=e.arms.eR=-1.6}],
 ['TOPROCK',(e,b,o)=>{const s=Math.floor(b*2)%2?1:-1,p=pulse(b*2%1);o.rl=s*.18;o.yaw=s*.5;o.elev=p*.1;e.arms.tL=s>0?-.9*p:.2;e.arms.kL=s>0?.9*p:0;e.arms.tR=s<0?-.9*p:.2;e.arms.kR=s<0?.9*p:0;e.arms.uL=-1.4*(s>0?1:.3);e.arms.eL=-1.2;e.arms.uR=-1.4*(s<0?1:.3);e.arms.eR=-1.2}],
 ['HIGH KICK',(e,b,o)=>{const s=Math.floor(b)%2?'L':'R',p=pulse(b%1);e.arms['t'+s]=-1.9*p;e.arms['k'+s]=.2*p;e.arms.uL=-1.6;e.arms.eL=-.5;e.arms.uR=-1.0;e.arms.eR=-1.5;o.elev=p*.25}]
];
const SPOT={A:{x:-1.0,z:6.7,yaw:Math.PI/2},B:{x:1.0,z:6.7,yaw:-Math.PI/2}};
function startBattle(){
  const live=dancers.filter(d=>d.state==='dance'&&d!==battle.lastA&&d!==battle.lastB);
  if(live.length<4)return false;
  const A=pick(live),B=pick(live.filter(d=>d!==A));
  battle.A=A;battle.B=B;battle.lastA=A;battle.lastB=B;[A,B].forEach(d=>{d.e.parts=LP.compile(articulate(rawParts(d.look)));d.e.arms={};d.role=d===A?'A':'B'});
  battle.turn=0;battle.t=0;battle.phase='fight';battle.scoreA=battle.scoreB=0;battle.mv=-1;
  return true;
}
function endBattleDancer(d){if(!d)return;d.e.pt=d.e.rl=0;d.e.parts=walkParts(d.look);d.e.arms={};d.e.elev=0;d.role=null;d.vx=d.vz=0}
function stopBattle(){endBattleDancer(battle.A);endBattleDancer(battle.B);battle.A=battle.B=null;battle.phase='idle';dancers.forEach(d=>d.role=null)}
function updBattle(dt){
  if(!battle.on){if(battle.A||battle.B)stopBattle();return}
  if(battle.phase==='idle'){battle.t+=dt;if(battle.t>.4&&!startBattle())battle.t=-2;return}
  const A=battle.A,B=battle.B;
  if(!A||!B||A.state!=='dance'||B.state!=='dance'||A.dead||B.dead){endBattleDancer(A);endBattleDancer(B);battle.A=battle.B=null;battle.phase='idle';battle.t=0;return}
  const turnLen=8*60/bpmNow();battle.t+=dt;
  if(battle.phase==='fight'){
    if(battle.t>=turnLen){battle.t=0;battle.turn++;battle.mv=-1;
      if(battle.turn%2===0){battle.round=battle.turn/2+1}
      if(battle.turn>=6){battle.phase='result';battle.win=battle.scoreA>=battle.scoreB?'A':'B';battle.t=0;[A,B].forEach(d=>burst(d.e.x,d.e.z,d===(battle.win==='A'?A:B)?'WINNER!':'GG'));return}}
    if(battle.mv<0){const prev=battle.move;let m;do{m=Math.floor(Math.random()*MOVES.length)}while(m===prev);battle.move=m;battle.mv=m;
      const pf=battle.turn%2?B:A;burst(pf.e.x,pf.e.z-.3,MOVES[m][0]);
      if(Math.random()<.8){if(battle.turn%2)battle.scoreB+=1+Math.random();else battle.scoreA+=1+Math.random()}
      const side=dancers.filter(d=>d.role==='side'&&d.state==='dance');if(side.length)burst(pick(side).e.x,pick(side).e.z,pick(['OOOH!','おお!','УХ!','와!','WOAH','Eyaa!']))}
  }else if(battle.phase==='result'&&battle.t>turnLen*1.2){stopBattle();battle.t=0;battle.round=1}
}
function battleDancer(d,k,dt,jump){
  const e=d.e;e.clock=time;d.spin=0;d.lunge=0;d.vx=d.vz=0;
  if(!d.role||(d.role!=='A'&&d.role!=='B'))d.role='side';
  if(d.role==='side'){
    const left=k%2===0,i=Math.floor(k/2),tx=(left?-1:1)*(2.3+(i%4)*.62),tz=4.2+Math.floor(i/4)*.85+(i%2)*.15;
    d.x+=(tx-d.x)*Math.min(1,dt*3);d.z+=(tz-d.z)*Math.min(1,dt*3);
    const hype=battle.phase==='result'?1.6:1,pp=Math.sin(beat*Math.PI*2+d.seed);
    e.arms.L=-2.7+Math.sin(beat*Math.PI*2+d.seed)*.35*hype;e.arms.R=-2.7-Math.sin(beat*Math.PI*2+d.seed)*.35*hype;
    e.x=d.x;e.z=d.z;e.elev=jump*(.3*hype);e.ph+=dt*2;
    const want=left?Math.PI/2:-Math.PI/2;e.yaw+=((want-e.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*6);
    return;
  }
  const S=SPOT[d.role],isA=d.role==='A',my=battle.phase==='fight'&&((battle.turn%2===0)===isA);
  const ar=e.arms;['uL','uR','eL','eR','tL','tR','kL','kR'].forEach(q=>ar[q]=0);
  const o={elev:0,slide:0,yaw:0,pt:0,rl:0};
  if(battle.phase==='fight'){
    if(my&&battle.mv>=0)MOVES[battle.mv][1](e,battle.t*bpmNow()/60,o);
    else{ar.uL=ar.uR=-1.1;ar.eL=ar.eR=-2.3;o.elev=Math.abs(Math.sin(beat*Math.PI))*.05;ar.tL=Math.sin(beat*Math.PI)*.12;ar.tR=-ar.tL}   /* watching, nodding */
  }else{
    const won=(battle.win===d.role);
    if(won){ar.uL=ar.uR=-2.7;ar.eL=ar.eR=-.3;o.elev=jump*.45}else{ar.uL=ar.uR=.15;ar.eL=ar.eR=-.2;ar.tL=.1}
  }
  const dir=S.yaw>0?1:-1;
  d.x+=(S.x-d.x)*Math.min(1,dt*3);d.z+=(S.z-d.z)*Math.min(1,dt*3);
  e.x=d.x+dir*o.slide;e.z=d.z;e.elev=o.elev;e.ph=0;const kk=Math.min(1,dt*12);e.pt=(e.pt||0)+(o.pt-(e.pt||0))*kk;e.rl=(e.rl||0)+(o.rl-(e.rl||0))*kk;
  e.yaw+=((S.yaw+o.yaw-e.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*(o.yaw?20:8));
}
/* ---------- hype, capacity and the bouncer ---------- */
const OUTS=['OUT!','出て行け!','ВЫХОД!','나가!','خارج!','¡FUERA!','Biko, no!','AWW!'];
const total=()=>dancers.length+edge.length;
function stepTo(o,tx,tz,sp,dt){const dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz);if(d>.05){const k=Math.min(1,sp*dt/d);o.x+=dx*k;o.z+=dz*k;o.yaw=Math.atan2(dx,dz);o.ph+=dt*sp*3.6}return d}
/* newcomers walk in from the door; escorted guests are marched out of it */
function movers(d,dt,jump){
  const e=d.e;e.clock=time;
  if(d.state==='enter'){
    d.alpha=Math.min(1,d.alpha+dt*1.5);
    if(stepTo(e,d.tx,d.tz,2.3,dt)<.12){d.state='dance';d.x=e.x;d.z=e.z;d.vx=d.vz=0;d.home=d.home?[e.x,e.z]:null}
    e.elev=0;e.arms.L=-2.2+Math.sin(time*9)*.4;e.arms.R=-2.2;
  }else if(d.state==='out'){
    const dist=stepTo(e,DOOR.x,DOOR.z-.05,2.0,dt);
    d.alpha=clamp((dist-.1)/1.3,0,1);if(dist<.2)d.dead=true;
    e.elev=0;e.arms.L=-.4+Math.sin(time*10)*.6;e.arms.R=-.2-Math.sin(time*10)*.6;
  }
}
function hype(){
  flash=Math.max(flash,.35);
  if(total()>=CAP)return 'full';
  const g=curGenre(),d=mkDancer(0,false,g);d.state='enter';d.alpha=0;d.e.x=DOOR.x;d.e.z=DOOR.z-.1;d.e.yaw=Math.PI;
  d.tx=PIT.x+rnd(-1.6,1.6);d.tz=PIT.z+rnd(-1,1);d.x=d.e.x;d.z=d.e.z;dancers.push(d);burst(DOOR.x,DOOR.z-.4,GREET[CUL[g]]?pick(GREET[CUL[g]]):pick(['WOO!','乾杯!','УРА!','야호!','¡VAMOS!','Ayo!']));return 'ok';
}
const BN_PARTS=LP.compile(LP.human({coat:'#0c0c12',pant:'#0c0c12',skin:'#7a4a30',hair:'#0c0c12'}).concat([
  box(0,1.36,0,.66,.14,.3,'#0c0c12'),box(0,.92,.14,.3,.5,.03,'#ff2e88',{e:true}),box(0,1.56,.12,.25,.06,.04,'#000'),box(.13,1.5,0,.03,.1,.04,'#27e8ff',{e:true})]));
function pickVictim(){const pool=dancers.concat(edge).filter(d=>d.state==='dance'&&!d.claimed);return pool.length?pick(pool):null}
const toGo=()=>Math.max(0,QUOTA-sw.removed);
function addBouncer(){
  bns.push({e:ent(BN_PARTS,DOOR.x-.3*bns.length,DOOR.z-.1,{sc:1.2,yaw:Math.PI}),state:'pick',alpha:0,v:null});
}
function updBouncer(dt){
  if(!bns.length&&!sweeping&&total()>=CAP){
    sweeping=true;sw={removed:0,assigned:0,xt:0};addBouncer();burst(DOOR.x-.6,DOOR.z-.6,'FULL!');
  }
  if(!sweeping)return;
  /* if lots of guests still have to go, call in up to two extra bouncers */
  sw.xt-=dt;
  if(sw.xt<=0){sw.xt=2.2;if(toGo()>3&&bns.length<3&&sw.assigned<QUOTA-1){addBouncer();burst(DOOR.x-.6,DOOR.z-.6,pick(['BACKUP!','応援!','ПОДМОГА!']))}}
  bns.forEach(bn=>{
    const e=bn.e;e.clock=time;e.elev=0;
    if(bn.state!=='leave')bn.alpha=Math.min(1,bn.alpha+dt*1.5);
    if(bn.state==='pick'){
      bn.v=sw.assigned<QUOTA?pickVictim():null;
      if(bn.v){bn.v.claimed=true;sw.assigned++;bn.state='go'}else bn.state='leave';
    }
    if(bn.state==='go'){
      const v=bn.v;if(!v||v.dead){bn.state='pick';return}
      e.arms.R=-.3;e.arms.L=-.3;
      if(v.state!=='dance'){bn.state='pick';sw.assigned--;return}
      if(stepTo(e,v.e.x,v.e.z-.55,2.6,dt)<.25){v.state='out';v.e.arms.L=-1;burst(v.e.x,v.e.z,pick(OUTS));bn.state='escort'}
    }else if(bn.state==='escort'){
      const v=bn.v;e.arms.R=-1.35;e.arms.L=-.3;
      const dx=DOOR.x-v.e.x,dz=DOOR.z-v.e.z,L=Math.hypot(dx,dz)||1;
      stepTo(e,v.e.x-dx/L*.62,v.e.z-dz/L*.62,2.9,dt);e.yaw=Math.atan2(dx,dz);
      if(v.dead){sw.removed++;bn.state='pick'}
    }else if(bn.state==='leave'){
      e.arms.R=-.3;bn.alpha=clamp((Math.hypot(DOOR.x-e.x,DOOR.z-e.z)-.1)/1.3,0,1);
      if(stepTo(e,DOOR.x,DOOR.z-.1,2.2,dt)<.2)bn.gone=true;
    }
  });
  bns=bns.filter(q=>!q.gone);
  if(!bns.length){sweeping=false}
}

/* ---------- hologram DJ ---------- */
const DJ_PARTS=LP.compile(LP.human({coat:'#fff',pant:'#fff',skin:'#fff',hair:'#fff'}).concat([
  box(0,1.74,0,.34,.05,.3,'#fff'),box(-.15,1.52,0,.06,.18,.2,'#fff'),box(.15,1.52,0,.06,.18,.2,'#fff')]));
/* three holograms: the DJ and two dancers either side of the stage. They never share a colour, including when one of them glitches into a new one. */
const mkHF=(x,sc,ci,o)=>Object.assign({x,sc,col:HCOLS[ci].slice(),to:HCOLS[ci],ci,g:0,slices:[],ng:rnd(2,5)},o||{});
const HP=mkHF(0,1.5,0,{dj:true,seed:0});
const HL=mkHF(-2.55,1.45,1,{seed:1}),HR=mkHF(2.55,1.45,4,{seed:2});
const HFS=[HP,HL,HR];
const LH=document.createElement('canvas');LH.width=W;LH.height=H;const lh=LH.getContext('2d');
const SCAN=document.createElement('canvas');SCAN.width=4;SCAN.height=4;{const s=SCAN.getContext('2d');s.fillStyle='rgba(0,0,0,.5)';s.fillRect(0,0,4,2)}
const RAIN='アイウ01234567абвгدزحتกขคअआ한글あ';
const rainDrops=Array.from({length:24},()=>({x:rnd(-1.8,1.8),y:rnd(0,3),z:rnd(10.1,11),v:rnd(.4,1),ch:RAIN[ri(0,RAIN.length-1)]}));
let lastBar=-1,djMode='up';
const newSlices=()=>Array.from({length:ri(5,9)},()=>({y:rnd(90,330),h:rnd(6,30),dx:rnd(-40,40)}));
function glitchF(f){                                    /* a new colour that none of the three is wearing or heading for */
  const taken=HFS.map(o=>o.ci),opts=HCOLS.map((_,i)=>i).filter(i=>!taken.includes(i));
  const n=pick(opts);f.ci=n;f.to=HCOLS[n];f.g=.3;f.slices=newSlices();
}
function glitch(){glitchF(HP)}
function glitchAll(){                                   /* the drop: all three change, to three different colours */
  const idx=HCOLS.map((_,i)=>i).sort(()=>Math.random()-.5);
  HFS.forEach((f,k)=>{f.ci=idx[k];f.to=HCOLS[idx[k]];f.g=.3;f.slices=newSlices()});
}
let SCANPAT=null;
let holoN=0;
function drawHolo(){holoN++;HFS.forEach(drawHoloFig)}
function drawHoloFig(f){
  let arms,yaw=Math.PI,ph=0,el=.03+kick*.04;
  if(f.dj)arms=djMode==='up'?{L:-2.5+Math.sin(beat*Math.PI*2)*.45,R:-2.5-Math.sin(beat*Math.PI*2)*.45}:{L:-1.15+Math.sin(beat*Math.PI*4)*.2,R:-1.15+Math.cos(beat*Math.PI*3)*.25};
  else if(f.seed===1){arms={L:-2.6+Math.sin(beat*Math.PI*2)*.5,R:-2.6+Math.cos(beat*Math.PI*2)*.5};yaw=Math.PI+Math.sin(beat*Math.PI)*.5;ph=beat*Math.PI*4;el=Math.abs(Math.sin(beat*Math.PI))*.18}
  else{arms={L:-1.2+Math.sin(beat*Math.PI*2)*1.2,R:-1.2+Math.sin(beat*Math.PI*2+Math.PI)*1.2};yaw=Math.PI-Math.sin(beat*Math.PI)*.5;ph=beat*Math.PI*3;el=Math.abs(Math.cos(beat*Math.PI))*.18}
  const k=f.sc/1.5,e=ent(DJ_PARTS,f.x,DJZ,{y:BOOTH_Y,yaw,sc:f.sc,clock:time,ph,elev:el,bob:f.dj?Math.sin(beat*Math.PI*2)*.03:0,
    holo:[f.col[0],f.col[1],f.col[2],f.dj?.26:.36],arms});
  const bp=P(f.x,BOOTH_Y,DJZ),top=P(f.x,BOOTH_Y-3.4*k,DJZ),col=f.col;
  const RWm=f.dj?520:300,RX=Math.max(0,Math.floor(bp[0]-RWm/2)),RY=Math.max(0,Math.floor(top[1]-40)),RW=Math.min(W-RX,RWm),RH=Math.min(H-RY,Math.ceil(bp[1]-top[1]+90));
  const due=((holoN+HFS.indexOf(f))&1)===0||f.g>0||!f.warm;f.warm=true;   /* each figure re-renders every other frame; the blit below still runs every frame */
  if(due){
  lh.clearRect(RX,RY,RW,RH);
  const rg=lh.createLinearGradient(0,bp[1],0,top[1]);
  rg.addColorStop(0,`rgba(${col},.35)`);rg.addColorStop(1,`rgba(${col},0)`);
  lh.fillStyle=rg;lh.beginPath();lh.moveTo(bp[0]-24*k,bp[1]);lh.lineTo(bp[0]+24*k,bp[1]);lh.lineTo(top[0]+80*k,top[1]);lh.lineTo(top[0]-80*k,top[1]);lh.closePath();lh.fill();
  lh.strokeStyle=`rgba(${col},.9)`;lh.lineWidth=2;lh.beginPath();lh.ellipse(bp[0],bp[1],(34+kick*6)*k,(8+kick*1.5)*k,0,0,TAU);lh.stroke();
  lh.beginPath();lh.ellipse(bp[0],bp[1],20*k,5*k,0,0,TAU);lh.stroke();
  LP.drawEnt(lh,e,CAM,1);
  if(f.dj){
    lh.font='700 13px '+SERIF;lh.textAlign='center';
    rainDrops.forEach(r=>{r.y+=r.v*.064;if(r.y>3){r.y=0;r.ch=RAIN[ri(0,RAIN.length-1)]}const q=P(r.x,BOOTH_Y-r.y,r.z);lh.fillStyle=`rgba(${col},${.65-r.y*.18})`;lh.fillText(r.ch,q[0],q[1])});
  }
  lh.globalCompositeOperation='destination-out';lh.fillStyle=SCANPAT||(SCANPAT=lh.createPattern(SCAN,'repeat'));lh.fillRect(RX,RY,RW,RH);lh.globalCompositeOperation='source-over';
  const sy=((time*90+f.seed*140)%420)+40;lh.fillStyle=`rgba(${col},.1)`;lh.globalCompositeOperation='source-atop';lh.fillRect(RX,sy,RW,10);lh.globalCompositeOperation='source-over';
  }
  ctx.save();ctx.globalCompositeOperation='lighter';
  const fl=.85+.15*Math.sin(time*40+f.seed)+(f.g>0?(Math.random()-.5)*.5:0);ctx.globalAlpha=clamp(fl,.3,1);
  const dh=(dx)=>ctx.drawImage(LH,RX,RY,RW,RH,RX+dx,RY,RW,RH);
  if(f.g>0){dh(0);f.slices.forEach(s=>{if(s.y>=RY&&s.y<RY+RH){const hh=Math.min(s.h,RY+RH-s.y);ctx.drawImage(LH,RX,s.y,RW,hh,RX+s.dx,s.y,RW,hh)}});ctx.globalAlpha=.35;dh(-6);dh(6)}
  else{dh(0);ctx.globalAlpha=.25;dh(0)}
  ctx.restore();
}

/* ---------- props ---------- */
const BOOTH_PARTS=LP.compile([box(0,0,0,5.2,1.25,1.9,'#14101e'),box(0,1.25,-.93,5.2,.05,.06,'#ff2e88',{e:true}),box(-2.55,.05,-.95,.06,1.15,.04,'#27e8ff',{e:true}),box(2.55,.05,-.95,.06,1.15,.04,'#27e8ff',{e:true})]);
const DESK_PARTS=LP.compile([box(0,0,0,2.7,.9,.8,'#1c1428'),box(0,.9,0,2.8,.06,.9,'#2a2238'),box(0,.96,-.12,.9,.03,.5,'#27e8ff',{e:true}),
  ...[-1,-.6,.6,1].map(x=>box(x*.8,.96,.15,.06,.07,.06,'#ff2e88',{e:true}))]);
const SPK_PARTS=LP.compile([box(0,0,0,1.5,3.1,1.1,'#0d0914'),box(0,.2,-.56,1.3,.04,.02,'#27e8ff',{e:true}),box(0,2.9,-.56,1.3,.04,.02,'#ff2e88',{e:true})]);
function woofers(x,z,baseY){
  [[.85,.34],[2.15,.34]].forEach(([h,r],i)=>{
    const c=P(x,baseY-h-(i?.0:0),z-.58),R=F/z*r*(1+kick*.1);
    ctx.fillStyle='#050308';ctx.beginPath();ctx.arc(c[0],c[1],R,0,TAU);ctx.fill();
    ctx.strokeStyle='#3a3050';ctx.lineWidth=2;ctx.beginPath();ctx.arc(c[0],c[1],R*.8,0,TAU);ctx.stroke();
    ctx.fillStyle='#16101f';ctx.beginPath();ctx.arc(c[0],c[1],R*.45*(1+kick*.25),0,TAU);ctx.fill();
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${HP.col},${.08+kick*.2})`;ctx.beginPath();ctx.arc(c[0],c[1],R*.45,0,TAU);ctx.fill();ctx.restore();
  });
}
function drawDecks(){
  [-.7,.7].forEach((dx,i)=>{
    const c=P(dx,BOOTH_Y-.98,DJZ-.55),R=F/(DJZ-.55)*.3,a=time*(i?3.1:-2.6);
    ctx.fillStyle='#08050e';ctx.beginPath();ctx.ellipse(c[0],c[1],R,R*.3,0,0,TAU);ctx.fill();
    ctx.strokeStyle=`rgba(${HP.col},.9)`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(c[0],c[1],R*.92,R*.28,0,0,TAU);ctx.stroke();
    ctx.beginPath();ctx.moveTo(c[0],c[1]);ctx.lineTo(c[0]+Math.cos(a)*R*.85,c[1]+Math.sin(a)*R*.25);ctx.stroke();
  });
}

/* ---------- live effects ---------- */
function drawWall(){
  // big LED screen with an equaliser and a word that changes every two bars
  const a=P(-3.4,CEIL+.5,ZB-.05),b=P(3.4,FLOOR-1.0,ZB-.05);
  ctx.fillStyle='#07040f';ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
  const n=24,bw=(b[0]-a[0])/n;
  for(let i=0;i<n;i++){
    const hh=(.25+.75*Math.abs(Math.sin(time*2.3+i*.9+Math.sin(i*1.7)*2)))*(.55+kick*.6),H2=(b[1]-a[1])*clamp(hh,.05,.95);
    ctx.fillStyle=`rgba(${HP.col},.85)`;ctx.fillRect(a[0]+i*bw+2,b[1]-H2,bw-4,H2);ctx.fillStyle='rgba(255,46,136,.55)';ctx.fillRect(a[0]+i*bw+2,b[1]-H2,bw-4,Math.min(H2,6));
  }
  const W2=['踊れ','DANCE','ДИСКО','댄스','رقص','BAILA','DANSE','ĐÓ'][Math.floor(bar4/2)%8];
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+Math.round(46+kick*8)+'px '+SERIF;
  ctx.globalAlpha=.9;ctx.fillStyle='#fff';ctx.shadowColor=`rgb(${HP.col})`;ctx.shadowBlur=18;
  ctx.fillText(W2,(a[0]+b[0])/2,a[1]+(b[1]-a[1])*.32);ctx.restore();
  ctx.strokeStyle='#27e8ff';ctx.lineWidth=2;ctx.shadowColor='#27e8ff';ctx.shadowBlur=10;ctx.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);ctx.shadowBlur=0;
  const q=P(0,CEIL+.22,ZB-.1);ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+Math.round(.3*F/ZB)+'px '+SERIF;
  ctx.fillStyle='#ff2e88';ctx.shadowColor='#ff2e88';ctx.shadowBlur=14;ctx.fillText('NEO-JOWO UNDERGROUND · ナイトクラブ · نادي ليلي · 나이트클럽',q[0],q[1]);ctx.restore();
}
function drawTiles(){
  const cols=12,rows=8,x0=-4.8,z0=3.2,s=.8;
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
    const ph=beat*.5+(k*.17+r*.23),hue=(ph*80+k*18)%360,on=(Math.floor(beat)+k+r)%2===0;
    const L=on?22+kick*30:9+kick*8;
    ctx.fillStyle=`hsl(${hue},85%,${L}%)`;
    quad(ctx,P(x0+k*s,FLOOR,z0+r*s),P(x0+(k+1)*s-.04,FLOOR,z0+r*s),P(x0+(k+1)*s-.04,FLOOR,z0+(r+1)*s-.04),P(x0+k*s,FLOOR,z0+(r+1)*s-.04));ctx.fill();
  }
  ctx.save();ctx.globalCompositeOperation='lighter';
  const c=P(0,FLOOR,7.2),gl=ctx.createRadialGradient(c[0],c[1],10,c[0],c[1],300);gl.addColorStop(0,`rgba(${HP.col},${.14+kick*.14})`);gl.addColorStop(1,'rgba(0,0,0,0)');
  ctx.scale(1,.28);ctx.translate(0,c[1]/.28-c[1]);ctx.fillStyle=gl;ctx.fillRect(c[0]-320,c[1]-320,640,640);ctx.restore();
}
function drawLasers(){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  const n=7;
  for(let i=0;i<n;i++){
    const o=P(-5+i*10/(n-1),CEIL+.1,8.6),ang=Math.sin(time*.9+i*.8)*(.5+(mode==='circle'?.5:0)),col=i%2?'39,232,255':'255,46,136';
    const tx=-4+i*8/(n-1)+Math.sin(time*1.3+i)*3.2,t=P(tx,FLOOR-(.1+.5*Math.abs(Math.sin(time*.7+i))),4+Math.abs(ang)*4);
    ctx.beginPath();ctx.moveTo(o[0],o[1]);ctx.lineTo(t[0],t[1]);ctx.strokeStyle=`rgba(${col},${.1+kick*.1})`;ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle=`rgba(${col},${.3+kick*.35})`;ctx.lineWidth=2;ctx.stroke();
  }
  // soft moving spot cones
  [[-2.4,255,46,136],[2.4,39,232,255],[0,255,179,71]].forEach(([sx,r,gg,bb],i)=>{
    const sw=Math.sin(time*.8+i*2)*1.6,o=P(sx,CEIL,8.4),t1=P(sw-.5,FLOOR,6.8),t2=P(sw+.5,FLOOR,6.8),gr=ctx.createLinearGradient(o[0],o[1],t1[0],t1[1]);
    gr.addColorStop(0,`rgba(${r},${gg},${bb},0)`);gr.addColorStop(1,`rgba(${r},${gg},${bb},${.1+kick*.1})`);ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(o[0]-4,o[1]);ctx.lineTo(o[0]+4,o[1]);ctx.lineTo(t2[0],t2[1]);ctx.lineTo(t1[0],t1[1]);ctx.closePath();ctx.fill()});
  ctx.restore();
}
let hazes=Array.from({length:9},()=>({x:rnd(0,W),y:rnd(150,430),rx:rnd(90,220),ry:rnd(16,38),vx:rnd(-8,8)||3,a:rnd(.03,.06)}));
function drawHaze(){hazes.forEach(h=>{ctx.save();ctx.globalAlpha=h.a;ctx.fillStyle='#cdb8ff';ctx.beginPath();ctx.ellipse(h.x,h.y,h.rx,h.ry,0,0,TAU);ctx.fill();ctx.restore()})}
const GR=document.createElement('canvas');GR.width=GR.height=200;
{const g=GR.getContext('2d'),d=g.createImageData(200,200);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)}
const GRB=document.createElement('canvas');GRB.width=W+200;GRB.height=H+200;
{const g=GRB.getContext('2d');for(let x=0;x<W+200;x+=200)for(let y=0;y<H+200;y+=200)g.drawImage(GR,x,y)}
const VG=document.createElement('canvas');VG.width=W;VG.height=H;
{const g=VG.getContext('2d'),v=g.createRadialGradient(W/2,H*.5,H*.35,W/2,H*.5,H*.95);v.addColorStop(0,'rgba(3,1,8,0)');v.addColorStop(1,'rgba(3,1,8,1)');g.fillStyle=v;g.fillRect(0,0,W,H)}
function drawGrain(){
  ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.14;
  ctx.drawImage(GRB,-Math.floor(Math.random()*200),-Math.floor(Math.random()*200));
  ctx.restore();
  ctx.save();ctx.globalAlpha=.72-.56*beachK;ctx.drawImage(VG,0,0);ctx.restore();
}

function drawBattleFloor(){
  if(!battle.on||!battle.A)return;
  [[battle.A,'255,46,136'],[battle.B,'39,232,255']].forEach(([d,col])=>{
    const q=P(SPOT[d.role].x,FLOOR,SPOT[d.role].z),r=F/SPOT[d.role].z*(.8+kick*.12);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${col},.9)`;ctx.lineWidth=3;ctx.shadowColor=`rgb(${col})`;ctx.shadowBlur=14;
    ctx.beginPath();ctx.ellipse(q[0],q[1],r,r*.28,0,0,TAU);ctx.stroke();
    ctx.fillStyle=`rgba(${col},.14)`;ctx.fill();ctx.restore();
  });
}
function drawMinisterFloor(){
  if(style!=='minister'||battle.on||!mn.c)return;
  const q=P(PIT.x,FLOOR,PIT.z),r=F/PIT.z*(2.1+kick*.1);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,200,70,.9)';ctx.lineWidth=3;ctx.shadowColor='#ffc846';ctx.shadowBlur=16;
  ctx.beginPath();ctx.ellipse(q[0],q[1],r,r*.28,0,0,TAU);ctx.stroke();ctx.fillStyle='rgba(255,200,70,.1)';ctx.fill();ctx.restore();
}
function drawBattleBanner(){
  if(style==='minister'&&!battle.on&&mn.c){ctx.save();ctx.textAlign='center';ctx.font='800 20px '+SERIF;ctx.shadowColor='#ffc846';ctx.shadowBlur=12;ctx.fillStyle='#fff';
    ctx.fillText('MINISTER OF ENJOYMENT \u00b7 '+MOVES[Math.max(0,mn.mv)][0],W/2,H-46);ctx.shadowBlur=0;ctx.font='700 14px '+SERIF;ctx.fillStyle='#ffc846';ctx.fillText('NEXT MINISTER IN '+Math.max(0,Math.ceil(mn.dur-mn.t))+'s',W/2,H-24);ctx.restore();return}
  if(!battle.on)return;
  ctx.save();ctx.textAlign='center';ctx.font='800 20px '+SERIF;ctx.shadowColor='#ff2e88';ctx.shadowBlur=12;ctx.fillStyle='#fff';
  let t='DANCE BATTLE';
  if(battle.phase==='fight'){const pf=battle.turn%2?'CYAN':'MAGENTA';t='DANCE BATTLE \u00b7 ROUND '+Math.min(3,Math.floor(battle.turn/2)+1)+'/3 \u00b7 '+pf+' IS UP'}
  else if(battle.phase==='result')t='DANCE BATTLE \u00b7 '+(battle.win==='A'?'MAGENTA':'CYAN')+' WINS!';
  else t='DANCE BATTLE \u00b7 CHOOSING CHALLENGERS\u2026';
  ctx.fillText(t,W/2,H-46);
  if(battle.phase!=='idle'){ctx.shadowBlur=0;ctx.font='700 14px '+SERIF;ctx.fillStyle='#ff2e88';ctx.fillText('MAGENTA '+battle.scoreA.toFixed(1),W/2-110,H-24);ctx.fillStyle='#27e8ff';ctx.fillText('CYAN '+battle.scoreB.toFixed(1),W/2+110,H-24)}
  ctx.restore();
}
/* ---------- update / render ---------- */
let nextG=2;
function update(dt){
  time+=dt;updBeat(dt);
  beachK=clamp(beachK+(beach?1:-1)*dt/1.1,0,1);applyBeachLight(beachK);
  // every four bars: a drop (flash + glitch + new DJ move)
  const b4=Math.floor(beat/16);if(b4!==lastBar){if(lastBar>=0){drops++;flash=1;glitchAll();djMode=Math.random()<.45?'scratch':'up'}lastBar=b4}
  flash=Math.max(0,flash-dt*2.2);
  nextG-=dt;if(nextG<=0){glitch();nextG=rnd(2.5,5)}
  [HL,HR].forEach(f=>{f.ng-=dt;if(f.ng<=0){glitchF(f);f.ng=rnd(2.5,6)}});
  HFS.forEach(f=>{f.g=Math.max(0,f.g-dt);for(let i=0;i<3;i++)f.col[i]=lerp(f.col[i],f.to[i],Math.min(1,dt*10))});
  CAM.lights[3].c=HP.col.map(Math.round);
  updCrowd(dt);
  hazes.forEach(h=>{h.x+=h.vx*dt;if(h.x>W+h.rx)h.x=-h.rx;if(h.x<-h.rx)h.x=W+h.rx});
}
function render(){
  const bm=beachK>=.5;
  ctx.clearRect(0,0,W,H);ctx.drawImage(bm?bgB:bg,0,0);
  if(bm){drawBeachBack();drawBeachFloor()}else{drawWall();drawTiles()}
  drawBattleFloor();drawMinisterFloor();
  drawHolo();
  const items=[];
  items.push({z:DJZ-.05,f:()=>{LP.drawEnt(ctx,ent(BOOTH_PARTS,0,DJZ+.1,{y:FLOOR}),CAM,1)}});
  items.push({z:DJZ-.45,f:()=>{LP.drawEnt(ctx,ent(DESK_PARTS,0,DJZ-.45,{y:BOOTH_Y}),CAM,1);drawDecks()}});
  [-1,1].forEach(sd=>items.push({z:10.2,f:()=>{LP.drawEnt(ctx,ent(SPK_PARTS,sd*4.1,10.2,{}),CAM,1);woofers(sd*4.1,10.2,FLOOR)}}));
  dancers.concat(edge).forEach(d=>items.push({z:d.e.z,f:()=>LP.drawEnt(ctx,d.e,CAM,d.alpha)}));
  bns.forEach(bn=>items.push({z:bn.e.z,f:()=>LP.drawEnt(ctx,bn.e,CAM,bn.alpha)}));
  items.sort((x,y)=>y.z-x.z).forEach(i=>i.f());
  if(bm)drawSunRays();else drawLasers();
  bursts.forEach(b=>{const q=P(b.x,FLOOR-1.9-b.t*.5,b.z);ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(b.r);ctx.globalAlpha=Math.max(0,1-b.t/.9);
    ctx.font='800 '+Math.round(F/b.z*.38)+'px '+SERIF;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(b.txt,0,0);ctx.fillStyle='#ffe14a';ctx.fillText(b.txt,0,0);ctx.restore()});
  if(sweeping&&bns.length){ctx.save();ctx.textAlign='center';ctx.font='800 22px '+SERIF;ctx.fillStyle='#ffe14a';ctx.shadowColor='#ff2e88';ctx.shadowBlur=14;ctx.globalAlpha=.65+.35*Math.sin(time*8);ctx.fillText('CAPACITY \u00b7 \u6e80\u54e1 \u00b7 \u0430\u0448\u0430\u043b\u0442\u0430 \u00b7 SECURITY ESCORTING GUESTS OUT \u00b7 '+toGo()+' TO GO',W/2,H-20);ctx.restore()}
  drawBattleBanner();
  drawHaze();
  if(flash>0){ctx.fillStyle=`rgba(255,255,255,${flash*.45})`;ctx.fillRect(0,0,W,H)}
  drawGrain();
  if(beachK>0&&beachK<1){ctx.fillStyle=`rgba(255,246,220,${(1-Math.abs(beachK-.5)*2)*.9})`;ctx.fillRect(0,0,W,H)}
}

/* ---------- PLAYA SOFIA: the same club, but on a beach in the daytime ---------- */
let beach=false,beachK=0;
const bgB=document.createElement('canvas');bgB.width=W;bgB.height=H;
const HZ=236,SEA_END=339;
function palmBake(c,x0,y0,x1,y1,sc,flip){
  c.save();c.strokeStyle='#6b4a2a';c.lineCap='round';c.lineWidth=14*sc;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo((x0+x1)/2+flip*50*sc,(y0+y1)/2,x1,y1);c.stroke();
  c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=3*sc;for(let k=0;k<7;k++){const u=k/7,qx=x0+(x1-x0)*u+flip*30*sc*Math.sin(u*3.14),qy=y0+(y1-y0)*u;c.beginPath();c.moveTo(qx-6*sc,qy);c.lineTo(qx+6*sc,qy+3)}c.stroke();
  for(let i=0;i<9;i++){const a=-Math.PI*1.05+i*Math.PI*1.1/8,l=(100+(i%3)*24)*sc,dx=Math.cos(a)*l,dy=Math.sin(a)*l*.5+Math.abs(Math.cos(a))*38*sc;
    c.strokeStyle=i%2?'#1f7a3a':'#2e9c4c';c.lineWidth=7*sc;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(x1+dx*.5,y1+dy*.1-26*sc,x1+dx,y1+dy);c.stroke();
    c.strokeStyle='#58c06e';c.lineWidth=2*sc;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(x1+dx*.5,y1+dy*.1-26*sc,x1+dx,y1+dy);c.stroke()}
  c.fillStyle='#4b2f18';[[-8,6],[6,8],[0,12]].forEach(o=>{c.beginPath();c.arc(x1+o[0]*sc,y1+o[1]*sc,6*sc,0,TAU);c.fill()});c.restore();
}
function umbBake(c,x,y,c1,c2,sc){
  c.save();c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(x+10*sc,y+2,60*sc,10*sc,0,0,TAU);c.fill();
  c.strokeStyle='#d8d0c0';c.lineWidth=4*sc;c.beginPath();c.moveTo(x,y);c.lineTo(x-4*sc,y-120*sc);c.stroke();
  for(let i=0;i<8;i++){const a0=Math.PI+i*Math.PI/8,a1=Math.PI+(i+1)*Math.PI/8;c.fillStyle=i%2?c1:c2;c.beginPath();c.moveTo(x-4*sc,y-136*sc);c.ellipse(x-4*sc,y-112*sc,74*sc,26*sc,0,a0,a1);c.closePath();c.fill()}
  c.fillStyle=c1;c.fillRect(x-70*sc,y-112*sc,0,0);c.restore();
}
function bakeBeach(){
  const c=bgB.getContext('2d');
  let g=c.createLinearGradient(0,0,0,HZ);g.addColorStop(0,'#2f9de6');g.addColorStop(.6,'#8fd5f6');g.addColorStop(1,'#dff4ff');c.fillStyle=g;c.fillRect(0,0,W,HZ);
  g=c.createRadialGradient(735,96,6,735,96,170);g.addColorStop(0,'rgba(255,252,220,.95)');g.addColorStop(.25,'rgba(255,240,170,.45)');g.addColorStop(1,'rgba(255,240,170,0)');c.fillStyle=g;c.fillRect(480,0,480,260);
  c.fillStyle='#fffbe0';c.beginPath();c.arc(735,96,30,0,TAU);c.fill();
  [[160,64,1],[420,40,.8],[600,120,.7],[880,50,.9],[300,140,.6]].forEach(([x,y,s])=>{c.fillStyle='rgba(255,255,255,.92)';[[0,0,40],[34,-8,34],[68,0,38],[30,10,34]].forEach(q=>{c.beginPath();c.ellipse(x+q[0]*s,y+q[1]*s,q[2]*s,q[2]*.5*s,0,0,TAU);c.fill()});c.fillStyle='rgba(180,205,235,.35)';c.beginPath();c.ellipse(x+30*s,y+16*s,70*s,9*s,0,0,TAU);c.fill()});
  /* far island */
  c.fillStyle='#2f7d86';c.beginPath();c.moveTo(70,HZ);c.quadraticCurveTo(150,HZ-34,260,HZ-6);c.lineTo(300,HZ);c.closePath();c.fill();
  c.strokeStyle='#245e66';c.lineWidth=2;[[150,HZ-22],[190,HZ-18]].forEach(([x,y])=>{c.beginPath();c.moveTo(x,y+12);c.lineTo(x+2,y-4);c.stroke();[-8,8,0].forEach(d=>{c.beginPath();c.moveTo(x+2,y-4);c.lineTo(x+2+d,y+2);c.stroke()})});
  /* sea */
  g=c.createLinearGradient(0,HZ,0,SEA_END);g.addColorStop(0,'#1b66aa');g.addColorStop(.55,'#2aa0d0');g.addColorStop(1,'#46d0dc');c.fillStyle=g;c.fillRect(0,HZ,W,SEA_END-HZ);
  c.fillStyle='rgba(255,255,255,.35)';c.fillRect(0,HZ,W,2);
  /* sand with a wet edge and foam */
  g=c.createLinearGradient(0,SEA_END,0,H);g.addColorStop(0,'#f1dca4');g.addColorStop(1,'#dcb878');c.fillStyle=g;c.fillRect(0,SEA_END,W,H-SEA_END);
  c.fillStyle='rgba(170,140,90,.35)';c.fillRect(0,SEA_END,W,16);
  c.fillStyle='rgba(255,255,255,.75)';for(let x=0;x<W;x+=22){c.beginPath();c.ellipse(x+((x*7)%9),SEA_END-1,14,3,0,0,TAU);c.fill()}
  c.fillStyle='rgba(150,120,70,.18)';for(let i=0;i<70;i++){c.fillRect((i*137)%W,SEA_END+22+((i*61)%170),3+(i%4),1.5)}
  /* rocks for the waterfall (back left) and the pool under them */
  c.fillStyle='#c9b27a';c.beginPath();c.ellipse(232,SEA_END+3,80,12,0,0,TAU);c.fill();
  c.fillStyle='#55c9e6';c.beginPath();c.ellipse(232,SEA_END+2,64,9,0,0,TAU);c.fill();
  [['#6f6a72',150,336,70,92],['#85808a',200,336,62,120],['#7a7580',262,336,64,100],['#615c66',300,338,50,66]].forEach(([col,x,y,w,h])=>{c.fillStyle=col;c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x-w*.32,y-h*.7);c.lineTo(x-w*.05,y-h);c.lineTo(x+w*.3,y-h*.8);c.lineTo(x+w/2,y);c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.14)';c.beginPath();c.moveTo(x-w*.32,y-h*.7);c.lineTo(x-w*.05,y-h);c.lineTo(x,y-h*.7);c.closePath();c.fill()});
  /* round fountain basin (back right) */
  c.fillStyle='#d4c7b0';c.beginPath();c.ellipse(764,SEA_END+4,92,16,0,0,TAU);c.fill();c.fillStyle='#9a8e78';c.beginPath();c.ellipse(764,SEA_END+8,92,16,0,0,Math.PI);c.fill();
  c.fillStyle='#4fd0ee';c.beginPath();c.ellipse(764,SEA_END+3,80,12,0,0,TAU);c.fill();
  /* big palms at both edges */
  palmBake(c,40,H+10,92,170,1.15,-1);palmBake(c,925,H+10,868,190,1.05,1);
  palmBake(c,372,SEA_END+4,356,262,.45,-1);palmBake(c,605,SEA_END+4,622,268,.4,1);
  umbBake(c,112,462,'#ff4d94','#ffffff',1.1);umbBake(c,862,478,'#27c6ff','#ffffff',1.05);
  /* tiki torches and a sign */
  [[196,388],[740,392]].forEach(([x,y])=>{c.strokeStyle='#6b4a2a';c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-52);c.stroke();c.fillStyle='#3c2812';c.fillRect(x-4,y-60,8,10)});
}
function drawBeachBack(){
  const T=time;
  /* gulls */
  ctx.strokeStyle='#fff';ctx.lineWidth=2;for(let i=0;i<3;i++){const x=((T*18+i*340)%1100)-70,y=70+i*34+Math.sin(T*1.4+i*2)*6,fl=Math.sin(T*6+i)*5;ctx.beginPath();ctx.moveTo(x-9,y+fl);ctx.quadraticCurveTo(x-4,y-5,x,y);ctx.quadraticCurveTo(x+4,y-5,x+9,y+fl);ctx.stroke()}
  /* waves on the sea */
  for(let r=0;r<8;r++){const u=r/7,y=HZ+8+Math.pow(u,1.5)*(SEA_END-HZ-14),n=7+r,len=18+r*6,sp=6+r*3;ctx.strokeStyle=`rgba(255,255,255,${.22+u*.3})`;ctx.lineWidth=1+u*1.4;ctx.beginPath();
    for(let i=0;i<n;i++){const x=((i*(W+80)/n+T*sp*(r%2?-1:1)+r*53)%(W+80)+(W+80))%(W+80)-40;ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len/2,y-3-u*3,x+len,y)}ctx.stroke()}
  /* sun glitter */
  ctx.fillStyle='#fff';for(let i=0;i<26;i++){const k=Math.floor(T*5+i*7)%5;if(k)continue;const u=(i*37%26)/26,y=HZ+6+u*(SEA_END-HZ-10),x=735+Math.sin(i*5.1)*(24+u*70);ctx.fillRect(x,y,3+u*4,1.5)}
  /* waterfall */
  ctx.save();ctx.beginPath();ctx.rect(206,240,52,SEA_END-238);ctx.clip();
  for(let i=0;i<9;i++){const x=208+i*5.6,off=(T*140+i*41)%62;ctx.fillStyle=`rgba(${215+i*3},245,255,${.55+(i%3)*.12})`;for(let y=-62+off;y<SEA_END;y+=62)ctx.fillRect(x,Math.max(246,y+240),3.5,30)}
  ctx.restore();
  ctx.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<9;i++){const a=T*3+i*1.3;ctx.beginPath();ctx.arc(232+Math.cos(a)*34,SEA_END-1+Math.sin(a*1.7)*3,2+(i%3),0,TAU);ctx.fill()}
  /* fountain jets that jump on the kick */
  ctx.save();ctx.lineCap='round';const fx=764,fy=SEA_END+2,kh=kick*34;
  ctx.strokeStyle='rgba(225,248,255,.92)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx,fy-92-kh);ctx.stroke();
  ctx.lineWidth=3;[-1,1].forEach(sd=>[34,60].forEach((dx,i)=>{ctx.beginPath();ctx.moveTo(fx,fy-2);ctx.quadraticCurveTo(fx+sd*dx*.6,fy-70-kh*.6-i*10,fx+sd*dx*1.2,fy+2);ctx.stroke()}));
  ctx.fillStyle='rgba(235,250,255,.9)';for(let i=0;i<14;i++){const u=((T*1.3+i*.07)%1),a=i%2?1:-1,x=fx+a*(10+u*58)*(.5+(i%4)*.3),y=fy-(1-Math.pow(1-u*2,2))*(90+kh)*.6*(u<.5?1:1-(u-.5)*1.4)+u*u*40;ctx.beginPath();ctx.arc(x,y,2+(i%3)*.6,0,TAU);ctx.fill()}
  ctx.restore();
  /* string lights between the palms, pulsing on the beat */
  ctx.strokeStyle='rgba(40,30,20,.6)';ctx.lineWidth=1.5;ctx.beginPath();for(let i=0;i<=40;i++){const u=i/40,x=96+u*(868-96),y=150+Math.sin(u*Math.PI)*38+Math.sin(u*Math.PI*6)*4;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<=22;i++){const u=i/22,x=96+u*(868-96),y=150+Math.sin(u*Math.PI)*38+Math.sin(u*Math.PI*6)*4+6,col=HCOLS[(((i+Math.floor(beat))%HCOLS.length)+HCOLS.length)%HCOLS.length],r=5+kick*4+(i%2)*1.5;
    const g=ctx.createRadialGradient(x,y,0,x,y,r*2.4);g.addColorStop(0,`rgba(${col},.95)`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8)}
  ctx.restore();
}
function drawBeachFloor(){
  const cols=12,rows=8,x0=-4.8,z0=3.2,s=.8;
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
    const on=(k+r)%2===0,L=on?52+kick*7:47+kick*5;
    ctx.fillStyle=`hsl(${28+((k*3+r*5)%8)},${48+kick*10}%,${L}%)`;
    quad(ctx,P(x0+k*s,FLOOR,z0+r*s),P(x0+(k+1)*s-.03,FLOOR,z0+r*s),P(x0+(k+1)*s-.03,FLOOR,z0+(r+1)*s-.03),P(x0+k*s,FLOOR,z0+(r+1)*s-.03));ctx.fill();
  }
  ctx.save();ctx.globalCompositeOperation='lighter';
  const c=P(0,FLOOR,7.2),gl=ctx.createRadialGradient(c[0],c[1],10,c[0],c[1],300);gl.addColorStop(0,`rgba(255,230,160,${.1+kick*.1})`);gl.addColorStop(1,'rgba(0,0,0,0)');
  ctx.scale(1,.28);ctx.translate(0,c[1]/.28-c[1]);ctx.fillStyle=gl;ctx.fillRect(c[0]-320,c[1]-320,640,640);ctx.restore();
}
function drawSunRays(){
  ctx.save();ctx.globalCompositeOperation='lighter';
  [[-30,.05],[20,.04],[70,.05]].forEach(([dx,a],i)=>{const sw=Math.sin(time*.4+i*2)*14,g=ctx.createLinearGradient(735,100,735-120+dx*3,520);g.addColorStop(0,`rgba(255,244,190,${a+.03})`);g.addColorStop(1,'rgba(255,244,190,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(735+dx*.3,100);ctx.lineTo(735+dx*.3+24,100);ctx.lineTo(300+dx*4+sw+120,540);ctx.lineTo(300+dx*4+sw-60,540);ctx.closePath();ctx.fill()});
  ctx.restore();
}
const LB=CAM.lights.map(l=>({c:l.c.slice(),k:l.k})),AB=CAM.amb.slice(),FB=CAM.fogC.slice();
function mix3(a,b,k){return a.map((v,i)=>v+(b[i]-v)*k)}
function applyBeachLight(bk){
  CAM.amb=mix3(AB,[.66,.62,.56],bk);CAM.fogC=mix3(FB,[176,222,246],bk);
  const T2=[{c:[255,244,214],k:1.05},{c:[255,226,190],k:.5},{c:[190,226,255],k:.5},null,{c:[255,250,235],k:.7}];
  [0,1,2,4].forEach(i=>{CAM.lights[i].c=mix3(LB[i].c,T2[i].c,bk).map(Math.round);CAM.lights[i].k=LB[i].k+(T2[i].k-LB[i].k)*bk});
  CAM.lights[3].k=LB[3].k+(.25-LB[3].k)*bk;
}
function applyBeachUI(){
  const h=document.querySelector('.intro h1');if(h)h.textContent=beach?'Playa Sofia':'Casa Sofia';
  const sb=document.querySelector('.intro .sub');if(sb)sb.innerHTML=beach?'浜 &middot; Beach club &middot; Neo-Jowo 2087':'踊 &middot; Nightclub &middot; Neo-Jowo 2087';
  document.title=beach?'浜 | Playa Sofia Beach Club, Neo-Jowo 2087':'夜 | Casa Sofia Nightclub, Neo-Jowo 2087';
  cv.setAttribute('aria-label',beach?'Animated low-poly 3D beach club in the sunshine. A hologram DJ plays between two speaker stacks on a wooden deck while a crowd dances, with palm trees, a waterfall, a fountain and the sea behind.':'Animated low-poly 3D cyberpunk nightclub. A hologram DJ in headphones plays behind a booth between two speaker stacks while a crowd moshes and circles on a pulsing tiled dance floor under lasers.');
  document.documentElement.classList.toggle('beach',beach);
  const b=el('beachbtn');if(b){b.setAttribute('aria-pressed',beach?'true':'false');b.innerHTML=beach?'\u{1F319} Club':'\u{1F3D6} Beach'}
}
function setBeach(on,fromStorage){
  beach=on;if(!fromStorage){try{localStorage.setItem('jowo.beach',on?'1':'0')}catch(e){}}
  if(paused||reduce)beachK=on?1:0;applyBeachUI();
}

/* ---------- boot ---------- */
bake();bakeBeach();initCrowd();
const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused=reduce;
const btn=el('pause'),label=()=>{btn.textContent=paused?'Play':'Pause'};
btn.onclick=()=>{paused=!paused;label()};label();
try{beach=localStorage.getItem('jowo.beach')==='1'}catch(e){}
beachK=beach?1:0;applyBeachLight(beachK);applyBeachUI();
const bbn=el('beachbtn');if(bbn){if(EMBED)bbn.hidden=true;else bbn.onclick=()=>setBeach(!beach)}
addEventListener('storage',e=>{if(e.key==='jowo.beach'){setBeach(e.newValue==='1',true)}});
const snd=el('snd');
const hb=el('hype');
if(hb)hb.onclick=()=>{const r=hype();hb.textContent=r==='full'?'\u{1F6AB} Full! Security\u2026':'\u{1F525} Hype';if(r==='full')setTimeout(()=>{hb.textContent='\u{1F525} Hype'},1600)};
/* repeat: on = loop the current track; off = the DJ shuffles to a new one every 30 seconds */
let repeat=false,autoT=0,autoId=null;
try{repeat=localStorage.getItem('jowo.repeat')==='1'}catch(e){}
const rpb=el('rep');
function syncRep(){if(rpb){rpb.textContent='\u{1F501} Repeat: '+(repeat?'on':'off');rpb.setAttribute('aria-pressed',repeat?'true':'false')}}
if(rpb)rpb.onclick=()=>{repeat=!repeat;autoT=0;try{localStorage.setItem('jowo.repeat',repeat?'1':'0')}catch(e){}syncRep()};
syncRep();
function autoShuffle(){
  if(SP.playing||!AUDIO||!AUDIO.track)return;
  const now=performance.now(),id=trackId(AUDIO.track);
  if(id!==autoId||repeat||!autoT){autoId=id;autoT=now;return}
  if(now-autoT>=30000){autoT=now;AUDIO.shuffle();autoId=trackId(AUDIO.track);burst(PIT.x,PIT.z-.6,pick(['NEXT TRACK!','\u6b21\u306e\u66f2!','NEXT!']))}
}
setInterval(autoShuffle,1000);   /* keeps shuffling when the tab is in the background (animation frames pause there) */
const ORIGIN={'House':'Chicago','Soul house':'USA','Latin house':'Latin America','Afro house':'Africa','City pop':'Japan','Grime':'London, UK','Amapiano':'South Africa','Gqom':'Durban, South Africa','Brazilian phonk':'Brazil'};
function curGenre(){return SP.playing?SP.genre:(AUDIO&&AUDIO.track&&AUDIO.track.genre)||null}
function npInfo(){
  if(SP.playing&&SP.t)return{html:'\u266a Spotify: <b></b> <i></i> \u00b7 <span></span>',b:SP.t.name,i:SP.raw?'('+SP.raw+')':'',s:SP.t.artists+' \u00b7 '+SP.bpm+' BPM'};
  const t=AUDIO&&AUDIO.track;if(!t||!t.genre)return null;
  return{html:'\u266a Now playing: <b></b> <i></i> \u00b7 <span></span>',b:t.genre,i:ORIGIN[t.genre]?'('+ORIGIN[t.genre]+')':'',s:t.name+' \u00b7 '+Math.round(t.bpm||bpmNow())+' BPM'}
}
function syncNP(){
  const x=npInfo();
  if(EMBED)return;
  const n=el('np');if(!n)return;if(!x){n.hidden=true;return}
  n.hidden=false;n.innerHTML=x.html;n.querySelector('b').textContent=x.b;n.querySelector('i').textContent=x.i;n.querySelector('span').textContent=x.s}
setInterval(syncNP,500);syncNP();
/* ---------- Spotify (needs Premium): play your own playlists; the dancers follow your tapped tempo ---------- */
const spr=el('spr'),spb=el('spbar'),spc=el('spc'),spl=el('spl'),spt=el('spt'),spp=el('spp'),spn=el('spn'),sps=el('sps'),spbt=el('spb'),spx=el('spx'),spm=el('spmsg'),spsu=el('spsetup');
const spMsg=(t,warn)=>{if(spm){spm.textContent=t||'';spm.style.color=warn?'#ff7a9a':''}};
function spShow(){
  const S=Spot;if(!spc||!S)return;
  const conn=S.connected(),conf=S.configured();
  [spl,spp,spt,spn,sps,spr,spbt,spx].forEach(e=>e&&(e.hidden=!conn));
  spc.hidden=conn;spc.textContent=conf?'\u{1F3A7} Connect Spotify':'\u{1F3A7} Spotify: set up';
}
function spSetup(){
  const S=Spot;if(!spsu||!S)return;
  spsu.hidden=false;
  spsu.innerHTML='<b>Spotify setup (once, free, needs Spotify Premium)</b><ol>'+
   '<li>Open <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">developer.spotify.com/dashboard</a> and log in, then <i>Create app</i>.</li>'+
   '<li>Redirect URI: <code></code> (copy it exactly). Tick <i>Web Playback SDK</i> and <i>Web API</i>.</li>'+
   '<li>Open the app\u2019s Settings, copy the <i>Client ID</i> and paste it here (no secret is needed):</li></ol>'+
   '<input id="spid" placeholder="Client ID" autocomplete="off" spellcheck="false"> <button id="spsave" type="button">Save</button>';
  spsu.querySelector('code').textContent=S.redirectUri();
  spsu.querySelector('#spid').value=S.clientId()||'';
  spsu.querySelector('#spsave').onclick=()=>{const v=spsu.querySelector('#spid').value.trim();if(!/^[a-z0-9]{20,40}$/i.test(v)){spMsg('That does not look like a Client ID (32 letters and numbers).',true);return}
    S.setClientId(v);spsu.hidden=true;spMsg('Saved. Now press Connect Spotify.');spShow()};
}
async function spLoadLists(){
  const S=Spot;spl.innerHTML='<option value="">Pick a playlist\u2026</option><option value="liked">\u2665 Liked Songs</option>';
  try{(await S.playlists()).forEach(p=>{const o=document.createElement('option');o.value=p.uri;o.textContent=p.name;spl.appendChild(o)})}catch(e){spMsg('Could not load your playlists ('+e.message+').',true)}
}
async function spStart(){
  const S=Spot;
  try{if(!SP.t)spMsg('Starting the player\u2026');await S.init();S.activate();spShow();if(!SP.t)spMsg('Ready. Pick a playlist.');spLoadLists()}catch(e){spMsg(e.message,true)}
}
if(Spot&&spc){
  const S=Spot;spShow();
  const onAuth=ok=>{spShow();if(ok)spStart();else spMsg('Disconnected.')};S.on('auth',onAuth);
  const onErr=e=>{spMsg(e.kind==='account_error'?'Spotify says this account cannot stream here (Premium is required).':e.kind==='authentication_error'?'Spotify login expired. Press Connect again.':(e.message||'Spotify error'),true)};S.on('error',onErr);
  const onReady=()=>{if(!SP.t)spMsg('Ready. Pick a playlist.')};S.on('ready',onReady);
  const onSess=()=>{
    if(SP.t)spMsg((SP.playing?'Playing: ':'Paused: ')+SP.t.name+' \u2014 '+SP.t.artists);
    spt.innerHTML=SP.playing?'&#9208;':'&#9654;';
    sps.setAttribute('aria-pressed',SP.shuffle?'true':'false');sps.innerHTML='&#128256; Shuffle: '+(SP.shuffle?'on':'off');
    spr.setAttribute('aria-pressed',SP.repeat===2?'true':'false');spr.innerHTML='&#128258; Repeat song: '+(SP.repeat===2?'on':'off')};
  const onTrack=()=>burst(PIT.x,PIT.z-.6,pick(['NEXT TRACK!','\u6b21\u306e\u66f2!','NEXT!']));
  S.on('session',onSess);S.on('track',onTrack);onSess();
  /* detach from the shared player when this window is closed or reloaded */
  const bye=()=>{S.off('auth',onAuth);S.off('error',onErr);S.off('ready',onReady);S.off('session',onSess);S.off('track',onTrack)};
  addEventListener('pagehide',bye);
  spc.onclick=async()=>{
    if(!S.configured()){spSetup();return}
    try{await S.connect();spMsg('Finish logging in in the popup window\u2026')}catch(e){spMsg(e.message,true)}
  };
  spl.onchange=async()=>{
    const v=spl.value;if(!v)return;spMsg('Loading\u2026');S.activate();
    try{if(AUDIO&&AUDIO.on)AUDIO.toggle();await S.play(v==='liked'?{uris:await S.liked()}:{uri:v});if(SP.shuffle)S.shuffle(true);if(SP.repeat===2)S.repeat('track')}catch(e){spMsg('Could not start that: '+e.message,true)}
  };
  spt.onclick=()=>{S.activate();S.toggle()};spp.onclick=()=>{S.activate();S.prev().catch(e=>spMsg('Could not go back: '+e.message,true))};spn.onclick=()=>{S.activate();S.next().catch(e=>spMsg('Could not skip: '+e.message,true))};
  sps.onclick=()=>{const on=!SP.shuffle;SP.shuffle=on;onSess();S.shuffle(on).catch(e=>spMsg(e.message,true))};
  spr.onclick=()=>{const on=SP.repeat!==2;SP.repeat=on?2:0;onSess();S.repeat(on?'track':'off').catch(e=>spMsg(e.message,true))};
  spx.onclick=()=>{S.disconnect();spShow()};
  /* tap tempo: average of recent taps; also snaps the beat so the dancers land on it */
  let taps=[];
  const bl=()=>{spbt.innerHTML='&#128065; Tap BPM: '+SP.bpm};
  spbt.onclick=()=>{const now=performance.now();if(taps.length&&now-taps[taps.length-1]>2000)taps=[];taps.push(now);taps=taps.slice(-8);
    if(taps.length>=3){const iv=[];for(let i=1;i<taps.length;i++)iv.push(taps[i]-taps[i-1]);const m=iv.reduce((a,b)=>a+b,0)/iv.length;let b=60000/m;while(b<80)b*=2;while(b>180)b/=2;SP.bpm=Math.round(b);try{localStorage.setItem('jowo.spbpm',String(SP.bpm))}catch(e){}}
    beat=Math.round(beat);bl()};
  bl();
  if(S.connected())spStart();
}
const shf=el('shf');
if(shf)shf.onclick=()=>{if(!AUDIO)return;AUDIO.shuffle();if(!AUDIO.on)AUDIO.toggle()};
/* ---------- playlist: saved tracks are stored as tiny seeds in localStorage AND a long-lived cookie ---------- */
const KEY2='jowo.playlist.v2',KEY1='jowo.playlist.v1',plSel=el('pl'),fav=el('fav');
const entryId=e=>(e&&typeof e==='object')?String(e.id):String(e);
function readCookie(){const m=(document.cookie||'').match(/(?:^|; )jowo_pl=([^;]*)/);return m?m[1].split('.').filter(s=>/^\d+$/.test(s)):[]}
function loadPL(){
  let a=null;try{a=JSON.parse(localStorage.getItem(KEY2)||'null')}catch(e){}
  if(!Array.isArray(a)){a=[];try{const old=JSON.parse(localStorage.getItem(KEY1)||'[]');if(Array.isArray(old))a=old.map(t=>(t&&t.seed!=null)?t.seed:t)}catch(e){}}
  readCookie().forEach(s=>{if(!a.some(x=>entryId(x)===s))a.push(+s)});
  return a.filter(Boolean).concat(a.filter(x=>x===0));
}
function savePL(a){
  try{localStorage.setItem(KEY2,JSON.stringify(a))}catch(e){}
  try{document.cookie='jowo_pl='+a.filter(x=>typeof x==='number').join('.')+'; max-age=31536000; path=/; SameSite=Lax'}catch(e){}
}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
let PL=loadPL();savePL(PL);
const trackId=t=>t?String(t.id):'';
let favSig='';
function syncFav(){
  const id=trackId(AUDIO&&AUDIO.track),pl=AUDIO&&AUDIO.plays?AUDIO.plays(id):0;
  const s=id+'|'+PL.length+'|'+pl+'|'+PL.map(entryId).map(i=>AUDIO&&AUDIO.plays?AUDIO.plays(i):0).join(',');
  const pe=el('plays');if(pe)pe.textContent=pl;
  if(s!==favSig&&document.activeElement!==plSel){favSig=s;drawPL()}
}
function drawPL(){
  if(!plSel||!AUDIO)return;const cur=trackId(AUDIO.track);
  plSel.innerHTML='';const o0=document.createElement('option');o0.value='';o0.textContent='Playlist ('+PL.length+')';plSel.appendChild(o0);
  PL.forEach(e=>{const t=AUDIO.make(e),o=document.createElement('option');o.value=entryId(e);o.textContent=t.name+(t.genre?' ('+t.genre+')':'')+' \u00b7 '+t.key+' \u00b7 '+t.bpm+' \u00b7 \u25B6'+AUDIO.plays(t.id);plSel.appendChild(o)});
  const saved=PL.some(e=>entryId(e)===cur);
  if(fav){fav.classList.toggle('on',saved);fav.setAttribute('aria-pressed',saved?'true':'false');fav.textContent=saved?'\u2665 Saved':'\u2661 Save'}
}
if(fav)fav.onclick=()=>{if(!AUDIO||!AUDIO.track)return;const t=AUDIO.track,i=PL.findIndex(e=>entryId(e)===trackId(t));if(i>=0)PL.splice(i,1);else PL.push(t.seed!=null?t.seed:JSON.parse(JSON.stringify(t)));savePL(PL);favSig='';drawPL()};
if(plSel)plSel.onchange=()=>{const e=PL.find(x=>entryId(x)===plSel.value);plSel.value='';if(!e&&e!==0||!AUDIO)return;AUDIO.load(e);if(!AUDIO.on)AUDIO.toggle();favSig='';drawPL()};
if(AUDIO&&AUDIO.ontrack)AUDIO.ontrack(()=>{favSig='';drawPL()});
addEventListener('storage',e=>{if(e.key===KEY2){PL=loadPL();favSig='';drawPL()}});
drawPL();
const bb=el('battle');
if(bb)bb.onclick=()=>{battle.on=!battle.on;bb.textContent='\u{1F94A} Battle: '+(battle.on?'on':'off');bb.setAttribute('aria-pressed',battle.on?'true':'false');if(battle.on)battle.t=0};
const db=el('dance');
if(db)db.onclick=()=>{styleI=(styleI+1)%STYLES.length;style=STYLES[styleI];db.textContent='\u{1F483} Style: '+STYLE_NAMES[styleI]};
if(snd){
  const lab=on=>{snd.textContent=on?'♪ Sound: on':'♪ Sound: off';snd.setAttribute('aria-pressed',on?'true':'false')};
  const cur=()=>!!(AUDIO&&AUDIO.on)||SP.playing,sync=()=>lab(cur());
  lab(false);snd.onclick=()=>{if(SP.playing&&Spot){Spot.pause();return}if(AUDIO)AUDIO.toggle()};          /* Sound off also stops Spotify */
  if(AUDIO){AUDIO.onchange(sync)}
  if(Spot){Spot.on('session',sync);addEventListener('pagehide',()=>Spot.off('session',sync))}
  sync();
}
if(document.fonts&&document.fonts.load){document.fonts.load('800 40px "Shippori Mincho B1"','夜踊れクラブ出口');document.fonts.load('800 40px Rajdhani','NEO-JOWO').then(()=>{bake();bakeBeach()})}
/* ?pixel: the pixel-art club (club.js) draws on this canvas instead of the 3D room; the music, beat and buttons stay the same */
const PC=/[?&]pixel/.test(location.search)&&window.PixelClub&&window.PixelStreet?PixelClub.start({cv,ctx,state:()=>({beat,kick,style,battle:battle.on})}):null;
if(PC){
  document.documentElement.classList.add('pixclub');
  cv.setAttribute('aria-label','Animated pixel-art nightclub. A crowd dances under coloured lights while a DJ plays; two brawlers spar in the moshpit and a bouncer watches the door.');
  const vb=document.createElement('button');vb.type='button';vb.id='venue';vb.title='Switch to another of the club\'s four venues';
  const vl=()=>{vb.textContent='\u{1F3E2} Venue: '+PC.venue()};vl();vb.onclick=()=>{PC.next();vl()};
  const after=el('dance');if(after)after.after(' ',vb);
  if(hb)hb.onclick=()=>{const r=PC.hype();hb.textContent=r==='full'?'\u{1F6AB} Full! Security…':'\u{1F525} Hype';if(r==='full')setTimeout(()=>{hb.textContent='\u{1F525} Hype'},1600)};
}
let last=performance.now(),stat=0;
function loop(t){
  if(EMBED&&t-last<30){requestAnimationFrame(loop);return}   /* inside the OS the club only needs 30fps and leaves the rest for the alley */
  const dt=Math.min(.05,(t-last)/1000);last=t;
  if(!paused){if(PC){time+=dt;updBeat(dt);PC.frame(dt)}else update(dt);autoShuffle();stat-=dt;if(stat<=0){stat=.5;syncFav();el('who').textContent=PC?PC.count():total();el('mode').textContent=PC?PC.mode():battle.on?'battle':style==='mosh'?mode:STYLE_NAMES[styleI].toLowerCase();el('drops').textContent=drops;el('bpm').textContent=bpmNow();el('trk').textContent=(AUDIO&&AUDIO.track&&AUDIO.track.name)||'Rain Groove'}}
  if(!PC)render();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
