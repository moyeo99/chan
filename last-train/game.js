'use strict'
// 막차 00:44 — 무엇을 누르느냐로 살아남는 10칸. 확률은 화면에 보이는 그대로 계산한다
const $=q=>document.querySelector(q),cv=$('canvas'),W=640,H=360,A={}
const PLATES='aisle seats0 door0 glass0 gap0 eyecut p_g_h1 p_g_f1 p_g_f2 p_g_h2 p_g_h3 sit_body head_look head_shut smile_sit face_smile face_near face_twina face_twinb face_man face_ceil face_floor face_guard'.split(' ')
// 동작: 원본 프레임 사이를 채운 연속 프레임. [장수, 반복 여부]
const MV={smile:[32,1],guard:[32,1],ceil:[36,0],floor:[36,0],rush:[28,0],turn:[25,0],atk:[22,0]}
const fr=(m,i)=>m+'_'+String(i).padStart(2,'0')
const SPR=Object.entries(MV).flatMap(([m,[n]])=>Array.from({length:n},(_,i)=>fr(m,i)))
// 그림 묶음(real.js)이 있으면 거기서, 없으면 real 폴더에서 읽는다
const embed={};if(typeof PACK!=='undefined')for(const n in PACK){const q=atob(PACK[n]),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);embed['real/'+n+'.webp']=URL.createObjectURL(new Blob([u],{type:'image/webp'}))}
const store={get(k){try{return localStorage.getItem('ltp_'+k)}catch{return null}},set(k,v){try{localStorage.setItem('ltp_'+k,v)}catch{}}}
let c=cv.getContext('2d')
let calm=store.get('calm')==='1',muted=store.get('mute')==='1',running=false
const R=(a,b)=>a+Math.random()*(b-a)

/* 게임 시계: 탭이 숨겨지면 함께 멈춘다 */
let now=0,last=0,run=0,timers=[],skip=null
const wait=ms=>new Promise(r=>timers.push({at:now+ms,r,run}))
const fresh=()=>({bg:null,parts:{},man:null,act:null,figs:[],light:1,lamp:1,shake:0,flash:0,tremble:false,noise:.1,dark:false,peek:null,xf:null,face:null})
let S=fresh()
const lamp={x:640,y:380,tx:640,ty:380}
/* 화면: 가로는 전체를, 세로는 화면을 꽉 채우고 카메라가 좌우로 따라간다 (세계 좌표 1280×720) */
let P=false,CW=W,CH=H,SC=.5
const cam={x:640,t:null,until:0}
const half=()=>CW/SC/2,clampCam=x=>P?Math.max(half(),Math.min(1280-half(),x)):640
const lookAt=(x,ms=2200)=>{cam.t=x;cam.until=now+ms}
function resize(){P=innerHeight>innerWidth*1.05;document.documentElement.classList.toggle('portrait',P);const b=$('#frame').getBoundingClientRect(),w=P?360:W,h=P?Math.round(360*b.height/Math.max(1,b.width)):H
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}CW=w;CH=h;SC=h/720;cam.x=clampCam(cam.x);placeSpots()}
function placeSpots(){const k=$('#frame').clientHeight/720;spotBox.style.width=1280*k+'px';spotBox.style.transform=`translateX(${-(cam.x-half())*k}px)`}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250))
function camera(){if(!P){cam.x=640;return}
 let t=640;if(S.face)t=640;else if(cam.t!==null&&now<cam.until)t=cam.t;else{cam.t=null;if(S.act){const q=actPos(S.act);t=S.act.clip?860:q.x}else if(S.bg==='door0')t=S.peek?950:880;else if(S.dark)t=lamp.x;else if(S.bg==='glass0')t=S.parts.g_f2?620:S.parts.g_h1?380:640;t+=Math.sin(now*.00035)*34}
 const n=clampCam(t),o=cam.x;cam.x+=(n-cam.x)*(S.face?.5:.07);if(Math.abs(cam.x-o)>.05)placeSpots()}
const world=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)/b.width*CW/SC+(cam.x-half()),(e.clientY-b.top)/b.height*720]}
let drag=null
$('#frame').addEventListener('pointerdown',e=>{[lamp.tx,lamp.ty]=world(e);if(P)drag={x:e.clientX,c:cam.x}})
addEventListener('pointermove',e=>{if(P){if(drag&&Math.abs(e.clientX-drag.x)>6){const k=$('#frame').clientHeight/720;lookAt(clampCam(drag.c-(e.clientX-drag.x)/k),6000);cam.x=cam.t;placeSpots()}}else if(e.target.closest&&e.target.closest('#frame'))[lamp.tx,lamp.ty]=world(e)})
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null)
let lastF=-1
function loop(t){const d=last?Math.min(100,t-last):0;last=t
 if(!document.hidden){now+=d;const due=timers.filter(x=>x.at<=now);timers=timers.filter(x=>x.at>now);due.forEach(x=>{if(x.run===run)x.r()})
  const f=Math.floor(now*.024);if(f!==lastF||S.peek||S.xf||S.face||S.figs.length||S.man||S.act||Object.keys(S.parts).length){lastF=f;render(f)}}
 requestAnimationFrame(loop)}

/* 필름 질감 */
const grain=[]
function makeGrain(){for(let k=0;k<6;k++){const g=document.createElement('canvas');g.width=W;g.height=H;const x=g.getContext('2d'),d=x.createImageData(W,H)
  for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}
  x.putImageData(d,0,0);x.strokeStyle='#ddd';x.fillStyle='#e8e8e8'
  if(k%2){x.globalAlpha=.7;x.beginPath();const sx=R(0,W);x.moveTo(sx,0);x.lineTo(sx+R(-3,3),H);x.lineWidth=.6;x.stroke()}
  for(let q=0;q<5;q++){x.globalAlpha=R(.4,1);x.fillRect(R(0,W),R(0,H),R(1,2.5),R(1,4))}grain.push(g)}}

/* 귀신 전신 */
// 몸을 가로로 얇게 나눠 그려, 발은 그대로 두고 윗몸만 물결치듯 흔들리고 기울게 한다
const SH=new Map()
function lit(n,l){const q=Math.round(Math.max(0,Math.min(1,l))*12);if(q>=12)return A[n];const k=n+q;let v=SH.get(k);if(!v){const a=A[n];v=document.createElement('canvas');v.width=a.width;v.height=a.height;const x=v.getContext('2d');x.drawImage(a,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=`rgba(0,0,0,${1-q/12})`;x.fillRect(0,0,v.width,v.height);SH.set(k,v)}return v}
const JOINT=[.5,.3,.165] // 허리, 가슴, 목 — 위에서부터의 비율
function figure(n,x,bottom,h,{flip=false,light=1,lean=0,sway=1,k=null}={}){const a=lit(n,light),z=h/a.height,w=a.width*z,N=Math.max(16,Math.min(56,h/11|0)),sh=a.height/N,ph=x*.01
 c.save();c.translate(x,bottom-h);if(flip)c.scale(-1,1)
 const kn=k?k[2]:0,nv=n.startsWith('smile')?.2:n.startsWith('guard')?.172:.185,hd=Math.abs(kn)>.03,bend=v=>k?(v<JOINT[0]?k[0]*.55*(JOINT[0]-v)*h:0)+(v<JOINT[1]?k[1]*.6*(JOINT[1]-v)*h:0):0,drop=v=>k?((v<JOINT[0]?Math.abs(k[0])*(JOINT[0]-v):0)+(v<JOINT[1]?Math.abs(k[1])*(JOINT[1]-v):0))*h*.12:0
 for(let i=0;i<N;i++){const v=(i+.5)/N,u=1-v;if(hd&&v<Math.min(nv,.178))continue
  c.drawImage(a,0,i*sh,a.width,sh+.7,-w/2-lean*h*u**1.6+sway*h*.006*Math.sin(now*.0011+ph+u)*u+bend(v),i*sh*z+drop(v),w,(sh+.7)*z)}
 if(hd){ // 머리는 늘어나지 않고 목뼈를 축으로 통째로 꺾인다
  const hw=a.height*.135,cx=a.width/2+a.height*.018,hh=a.height*(nv+.022);c.translate(bend(nv)-w/2+cx*z,nv*h+drop(nv));c.rotate(kn);c.beginPath();c.ellipse(0,-nv*h*.5,h*(n.startsWith('guard')?.075:.092),nv*h*.585,0,0,7);c.clip();c.drawImage(a,cx-hw,0,hw*2,hh,-hw*z,-nv*h,hw*2*z,hh*z)}
 c.restore()}
/* 기괴한 움직임: 멈춤 → 아주 느리게 → 뚝 → 와락
   ph 동작 위치(장) · d 거리 0~1 · k 관절 각도 · tr 떨림 */
function newAct(m,A,B,o={}){S.act={m,A,B,ph:tw(o.ph||0,o.ph||0,1),d:tw(o.d||0,o.d||0,1),k:[0,0,0].map(()=>tw(0,0,1)),tr:0,light:o.light??1,clip:o.clip,hang:o.hang};return S.act}
function actPos(a){const d=val(a.d),g=(p,q)=>p+(q-p)*d,h=a.A.h*(a.B.h/a.A.h)**d;return{h,x:g(a.A.x,a.B.x),y:a.hang?h+g(a.A.y,a.B.y):a.A.y==null?362+h*.55:g(a.A.y,a.B.y)}}
function drawAct(a){const[n,lp]=MV[a.m],t=a.tr,j=t?R(-t,t):0;let i=Math.round(val(a.ph)+j*1.6);i=lp?((i%n)+n)%n:Math.max(0,Math.min(n-1,i))
 const P=actPos(a),k=a.k.map(q=>val(q)+(t?R(-t,t)*.05:0));c.save();if(a.clip){c.beginPath();c.rect(0,0,a.clip,720);c.clip()}
 figure(fr(a.m,i),P.x+j*2.4,P.y,P.h,{light:a.light,k:MV[a.m]&&(a.m==='ceil'||a.m==='floor')?[k[0]*.35,k[1]*.3,k[2]*.2]:k,sway:.6});c.restore()}
// 구간 목록을 차례로 연기한다. [시간, {ph 더하기, to 동작 위치, d 거리, k 관절, tr 떨림, s 소리, e 속도 곡선}]
async function perform(list){for(const[ms,o={}]of list){const a=S.act;if(!a)return;const e=o.e||(ms<230?'out':'io')
  if(o.ph!=null)a.ph=tw(val(a.ph),val(a.ph)+o.ph,ms,e);if(o.to!=null)a.ph=tw(val(a.ph),o.to,ms,e);if(o.d!=null)a.d=tw(val(a.d),o.d,ms,e)
  if(o.k)a.k=o.k.map((v,i)=>tw(val(a.k[i]),v,Math.min(ms,o.slow?ms:75),'out'));a.tr=o.tr||0;if(o.s)[].concat(o.s).forEach(n=>sfx[n]());await wait(ms)}if(S.act)S.act.tr=0}
const len=l=>l.reduce((a,[m])=>a+m,0)
// 걷는 귀신이 거리 a→b를 기괴하게 좁힌다
const stalk=(a,b,K)=>[[900,{ph:3,d:a+(b-a)*.1,e:'lin'}],[450,{}],[70,{k:[0,0,K],s:'crack'}],[620,{tr:.35}],[1100,{ph:3,d:a+(b-a)*.22,e:'lin'}],[80,{k:[-K*.6,K*.5,-K*.4],s:'crack'}],[260,{ph:19,d:a+(b-a)*.88,s:'step'}],[420,{tr:1}],[90,{k:[K*.25,-K*.55,K*1.1],s:'crack'}],[700,{ph:1,d:b,e:'lin'}]]
/* 부위 애니메이션: 오려낸 손·얼굴이 각자 움직인다 */
const EASE={lin:t=>t,io:t=>t*t*(3-2*t),out:t=>1-(1-t)**3,crawl:t=>{const n=4;return t-Math.sin(2*Math.PI*n*t)/(2*Math.PI*n)*.92}} // crawl: 짚고, 끌고, 짚고
const REST={x:0,y:0,r:0,s:1,a:1}
const PIV={c_body:[673,-60],c_lh:[60,10],c_rh:[1240,130],g_h1:[190,270],g_f1:[487,360],g_f2:[788,680],g_h2:[570,720],g_h3:[1150,660],u_rh:[960,300],u_lh:[170,380],u_face:[530,330],d_l:[60,430],d_r:[1220,480],d_f:[655,500],s_eye:[981,128],s_sh:[600,760]}
const IDLE={},IDLE0={c_body:{r:.034,w:.0013},g_h1:{y:9,w:.0007},g_f1:{r:.05,y:5,w:.0010},g_f2:{r:-.045,y:6,w:.0012},g_h2:{y:7,w:.0009},g_h3:{y:-6,w:.0008},u_lh:{r:.012,y:3,w:.0021},u_rh:{r:-.014,y:2,w:.0025},u_face:{x:5,r:.012,w:.0011},d_l:{y:7,w:.0013},d_r:{y:-6,w:.0011},d_f:{s:.02,r:.012,w:.0010},s_sh:{y:7,r:.008,w:.0014},c_lh:{r:.02,w:.0017},c_rh:{r:-.02,w:.0015}}
const cur=p=>{const e=EASE[p.e](Math.min(1,(now-p.at)/p.ms)),o={};for(const k in REST)o[k]=p.f[k]+(p.t[k]-p.f[k])*e;return o}
const move=(id,to,ms,e='io',from)=>{const p=S.parts[id],f={...REST,...(p?cur(p):from)};S.parts[id]={f,t:{...REST,...to},at:now,ms,e}}
function drawPart(id,p){const o=cur(p),d=IDLE[id]||{},w=Math.sin(now*(d.w||0)+id.length*2.1+id.charCodeAt(id.length-1)),[px,py]=PIV[id]
 if(o.a<.01)return;c.save();if(id==='u_face'){c.beginPath();c.moveTo(105,222);c.lineTo(400,226);c.lineTo(1080,284);c.lineTo(1080,330);c.lineTo(860,404);c.lineTo(500,446);c.lineTo(120,384);c.clip()}
 c.globalAlpha*=o.a;c.translate(px+o.x+(d.x||0)*w,py+o.y+(d.y||0)*w);c.rotate(o.r+(d.r||0)*w);const k=o.s+(d.s||0)*w;c.scale(k,k);c.drawImage(A['p_'+id],-14-px,-8-py,1308,736);c.restore()}
// 자던 회사원: 목을 축으로 머리가 실제로 돌아간다
const tw=(f,t,ms,e='io')=>({f,t,ms,e,at:now}),val=q=>q.f+(q.t-q.f)*EASE[q.e](Math.min(1,(now-q.at)/q.ms))
function drawMan(m){const k=1.25,X=652,Y=240,j=m.tr?R(-m.tr,m.tr):0,br=Math.sin(now*.0016),op=val(m.open),i=Math.max(0,Math.min(27,Math.round(val(m.f)+j*1.5)))
 c.save();c.translate(X+j*1.6,Y);c.scale(k,k);c.drawImage(A.sit_body,-199,0);const nod=m.asleep?-.15-.035*Math.sin(now*.0009)-.07*Math.max(0,Math.sin(now*.00043))**8:val(m.r)
 if(op<.5){c.translate(0,90-br);c.rotate(nod);c.drawImage(A.head_shut,-199,-90)}else{c.translate(0,90-br*.6);c.rotate(nod);c.drawImage(A[fr('rush',i)],-199,-90)}
 c.restore()}
const noiseLayer=g=>{for(let y=0;y<CH;y+=H)c.drawImage(g,0,y)}
const snap=document.createElement('canvas');snap.width=W;snap.height=H
function layer(f){
 if(S.bg)c.drawImage(A[S.bg],-14,-8,1308,736)
 if(S.peek){const k=S.peek,t=Math.min(1,(now-k.at)/k.ms),e=k.from+(k.to-k.from)*t*t*(3-2*t);c.save();c.beginPath()
  if(k.id==='eye'){c.rect(1012,370,54,280);c.clip();c.drawImage(A.eyecut,-14+(1-e)*62,-8,1308,736)} // 문설주 뒤에서 눈이 밀려 나온다
  else if(0){c.rect(0,0,1067,720);c.clip();const f=Math.sin(now*.0008)*.018 // 가까이 서 있어 발은 화면 밖에 있다
   figure('smile4',1330-430*(e+f),1010,930,{light:.62+.3*e,lean:.2*Math.min(1,e*2.6)*(1.25-e*.75)})}
  c.restore()}
 for(const g of S.figs)figure(g.n,g.x,g.y,g.h,g)
 if(S.act)drawAct(S.act)
 for(const id in S.parts)drawPart(id,S.parts[id])
 if(S.man)drawMan(S.man)
}
// 지금 화면을 찍어 두고 새 장면 위에서 서서히 지운다: 알아채기 어렵게 바뀐다
async function creep(fn,ms=2600){const m=c;c=snap.getContext('2d');c.setTransform(W/1280,0,0,H/720,0,0);c.fillStyle='#000';c.fillRect(0,0,1280,720);layer(0);c=m;fn();S.xf={at:now,ms};await wait(ms)}
// 얼굴 사진의 네 변을 어둠에 녹여, 움직여도 테두리가 보이지 않게
let FE=null
function feather(){const v=document.createElement('canvas'),x=v.getContext('2d');v.width=W;v.height=H;x.fillStyle='#fff';x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-out'
 for(const[x0,y0,x1,y1]of[[0,0,153,0],[W,0,W-153,0],[0,0,0,87],[0,H,0,H-87]]){const g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.12,'rgba(0,0,0,.93)');g.addColorStop(.5,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H)}return FE=v}
const wv=document.createElement('canvas');wv.width=W;wv.height=H
// jaw=[시작,끝,세기,빠르기]: 그 띠만 늘었다 줄어 입이 벌어진다. side면 가로로
function warp(img,F,T){const x=wv.getContext('2d'),[m0,m1,amp,sp]=F.jaw||[1,1,0,1],N=F.side?64:54,q=F.move==='scream'?.45+.35*Math.sin(now*.031)+.2*Math.sin(now*.053):F.move==='teeth'?Math.max(0,Math.sin(now*sp))*(Math.sin(now*.004)>-.35):.5+.5*Math.sin(now*sp)
 const J=amp*q,g=v=>v<m0?v:v<m1?m0+(v-m0)*(1+J):v+(m1-m0)*J,off=F.side?(m1-m0)*J/2:0;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H)
 for(let i=0;i<N;i++){const v=i/N,v2=(i+1)/N,a=g(v)-off,b=g(v2)-off
  if(F.side)x.drawImage(img,v*960,0,960/N+.6,540,a*W,0,(b-a)*W+.7,H)
  else{const dx=(3.2*Math.sin(now*.0017+v*3.2)+1.6*Math.sin(now*.0031+v*7))*(F.move==='giggle'?1.7:1);x.drawImage(img,0,v*540,960,540/N+.6,dx,a*H,W,(b-a)*H+.7)}}
 x.globalCompositeOperation='destination-in';x.drawImage(FE||feather(),0,0);x.globalCompositeOperation='source-over';return wv}
// 코앞의 얼굴. from: 나타나는 방향 · move: 나타난 뒤의 버릇 — 귀신마다 다르다
function drawFace(F){const T=now-F.at,t=Math.min(1,T/F.ms),ease=x=>x*x*(3-2*x),cl=x=>Math.max(0,Math.min(1,x)),on=ease(cl(T/F.rise)),L=T-F.rise
 const vis=(F.org?Math.min(1,T/70):F.from==='dark'?on:ease(cl(T/Math.min(300,F.rise))))*(1-ease(cl((T-F.ms+F.out)/F.out)))
 let k=1.12+t*F.zoom,x=640+Math.sin(now*.0011)*9,y=360+Math.cos(now*.0009)*7,a=Math.sin(now*.0007)*.022,sx=1
 if(F.org){const e=cl(T/F.rise)**2.2,s=F.org.w/F.fw;k=s*((1.12+t*F.zoom)/s)**e;x=F.org.x+(x-F.org.x)*e;y=F.org.y+(y-F.org.y)*e;a*=e}
 const o=1-(1-Math.pow(1-cl(T/F.rise),3));if(F.from==='top')y-=o*760;if(F.from==='bottom')y+=o*620;if(F.from==='left')x-=o*1300;if(F.from==='right')x+=o*1300
 if(L>-200){if(F.move==='scream'){const q=9*Math.max(0,1-T/F.ms*.7);x+=R(-q,q);y+=R(-q,q);k+=.05*Math.random()*.5}      // 온몸을 떨며
  if(F.move==='giggle'){y+=-Math.abs(Math.sin(now*.02))*11;a+=Math.sin(now*.0033)*.09}                            // 어깨를 들썩이며
  if(F.move==='tilt')a+=Math.min(6,Math.floor(cl(L/(F.ms-F.rise))*7))*.085                                         // 고개가 뚝뚝 꺾인다
  if(F.move==='teeth')sx=1+.035*Math.abs(Math.sin(now*.045))*(Math.sin(now*.004)>-.3)                              // 입이 벌어졌다 닫힌다
  if(F.move==='sob'){y+=Math.sin(now*.011)*7;if(F.burst&&T>F.burst){x+=R(-10,10);y+=R(-10,10);k+=.16*ease(cl((T-F.burst)/500))}}  // 흐느끼다 터진다
  if(F.move==='breath')k+=.03*Math.sin(now*.0026)}
 c.save();c.globalAlpha=F.org?Math.min(1,T/F.rise)*.96:vis;c.fillStyle='#000';c.fillRect(-60,-60,1400,840);c.globalAlpha=vis
 if(P){const e=F.org?cl(T/F.rise):1,m=1-(1-(F.fit||.74))*e;k*=m;x+=(F.mx||0)*e;if(F.turn)a+=F.turn*e}
 c.translate(x,y);c.rotate(a);c.scale(k*sx,k)
 const n=F.n.length,at=t*n,i=Math.min(n-1,at|0),mix=i<n-1?ease(cl((at-i-.62)/.38)):0
 c.drawImage(warp(A[F.n[i]],F,T),-640,-360,1280,720);if(mix){c.globalAlpha=vis*mix;c.drawImage(warp(A[F.n[i+1]],F,T),-640,-360,1280,720)}
 c.restore()
 // 불빛이 닿는 범위가 눈에서부터 넓어진다
 const r=F.org?1150:F.from==='dark'?140+820*ease(cl(T/(F.rise*1.5))):1150,g=c.createRadialGradient(640,300,r*.25,640,300,r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${.92*vis})`);c.fillStyle=g;c.fillRect(-60,-60,1400,840)
 if(F.words&&T>F.rise){const q=Math.floor(T/420),ph=T/420%1;for(let i=0;i<Math.min(4,1+(T-F.rise)/900|0);i++){const h=n=>{const v=Math.sin((q-i)*91.7+i*37+n)*9999;return v-Math.floor(v)};c.font=`${24+h(1)*20|0}px "Nanum Myeongjo",AppleMyungjo,Batang,serif`;c.fillStyle=`rgba(214,220,208,${(.12+h(2)*.34)*Math.sin(ph*Math.PI)*vis})`;c.fillText(F.words[h(3)*F.words.length|0],(P?cam.x-half()+20:60)+h(4)*(P?half()*1.3:1000),70+h(5)*600)}}}
function render(f){
 camera();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,CW,CH)
 const sh=S.shake;c.setTransform(SC,0,0,SC,(sh?R(-sh,sh)*SC:0)-(P?(cam.x-half())*SC:0),sh?R(-sh,sh)*SC:0)
 const bx=Math.sin(now*.0006)*5,by=Math.sin(now*.0011)*4
 c.save();c.translate(bx,by);layer(f)
 if(S.xf){const t=(now-S.xf.at)/S.xf.ms;if(t>=1)S.xf=null;else{c.globalAlpha=1-t*t*(3-2*t);c.drawImage(snap,0,0,1280,720);c.globalAlpha=1}}
 c.restore()
 // 휴대폰 불빛
 lamp.x+=(lamp.tx-lamp.x)*.16;lamp.y+=(lamp.ty-lamp.y)*.16
 if(S.bg&&S.lamp){const g=c.createRadialGradient(lamp.x,lamp.y,60,lamp.x,lamp.y,620);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.42,`rgba(0,0,0,${.12*S.lamp})`);g.addColorStop(1,`rgba(0,0,0,${.42*S.lamp})`);c.fillStyle=g;c.fillRect(-60,-60,1400,840)}
 if(S.dark){const g=c.createRadialGradient(lamp.x,lamp.y,30,lamp.x,lamp.y,235);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,.985)');c.fillStyle=g;c.fillRect(-60,-60,1400,840)}
 const li=S.light*(running&&f%47===0?.72:1);if(li<1){c.globalAlpha=1-li;c.fillStyle='#000';c.fillRect(-60,-60,1400,840);c.globalAlpha=1}
 if(S.face)drawFace(S.face)
 c.setTransform(1,0,0,1,0,0)
 // 누렇게 바랜 필름 + 입자
 if(S.bg||S.face){c.globalCompositeOperation='multiply';c.fillStyle='#ccd4c6';c.fillRect(0,0,CW,CH);const v=c.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.42,CW/2,CH/2,Math.max(CW,CH)*.62);v.addColorStop(0,'#fff');v.addColorStop(1,'#5c564c');c.fillStyle=v;c.fillRect(0,0,CW,CH)}
 c.globalCompositeOperation='overlay';c.globalAlpha=.24;noiseLayer(grain[(f>>1)%6])
 c.globalCompositeOperation='screen';c.globalAlpha=S.noise*.42;noiseLayer(grain[(f>>1)*5%6])
 c.globalAlpha=1
 if(S.flash>0&&!calm){c.globalCompositeOperation='difference';c.fillStyle='#fff';c.fillRect(0,0,CW,CH);c.globalCompositeOperation='multiply';c.fillStyle='#8d8a82';c.fillRect(0,0,CW,CH);S.flash--}
 c.globalCompositeOperation='source-over'
}

/* 소리: 모두 합성 */
let ac=null,out=null
function noise(len,f,q,vol,{type='bandpass',at=0,to=f,attack=0}={}){if(!ac)return
 const n=ac.sampleRate*len|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1
 const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+at;s.buffer=b;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);l.frequency.linearRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(attack?0.0001:vol,t);if(attack)g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(l).connect(g).connect(out);s.start(t)}
function tone(f,to,len,vol,type='sine',at=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,len/4));g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len)}
const sfx={
 door(){noise(.6,240,1,.7);noise(.09,1300,3,.7,{at:.48})},
 lock(){noise(.05,2200,5,.6);noise(.06,1500,5,.6,{at:.1});noise(.05,2300,5,.5,{at:.22})},
 step(){noise(.12,130,2,1)},
 cloth(){for(let i=0;i<4;i++)noise(.13,900,.7,.16,{at:i*.14})},
 creak(){play1('creak',.6)},
 knock(n=2){for(let i=0;i<n;i++){noise(.07,420,4,1,{at:i*.24});tone(170,90,.09,.4,'sine',i*.24)}},
 drag(){noise(.9,500,1.4,.35,{to:260,attack:.2});noise(.5,700,2,.25,{at:.9,to:300,attack:.1})},
 drip(){noise(.03,1900,9,.5);noise(.05,1300,9,.25,{at:.09})},
 whisper(){for(let i=0;i<9;i++)noise(R(.08,.2),R(1800,4200),3,R(.05,.13),{at:i*.13,attack:.03})},
 crack(){for(let i=0;i<7;i++)noise(.035,1500+i*320,4,1.2,{at:i*.045})},
 buzz(){noise(.16,3300,9,.3);tone(120,118,.16,.06,'square')},
 heart(){tone(62,40,.16,.8);tone(56,36,.18,.6,'sine',.24)},
 hit(){tone(44,41,1.4,.8);noise(.5,220,.7,.6,{type:'lowpass'})},
 appear(){play1('hit',1.05)},
 swell(){play1('swell',.75)},
 gasp(){play1('gasp',.8)}}
function play1(k,vol){if(!ac||!WB[k])return;const b=ac.createBufferSource(),g=ac.createGain();b.buffer=WB[k];g.gain.value=vol;b.connect(g).connect(out);b.start()}
// 음악: 기존 저음은 바닥에 깔고, 새 믹스는 위협(threat 0~1)이 커질수록 또렷해진다
const BG={};let duckV=1,threat=0
async function loadMusic(){for(const k in MUSIC){const q=atob(MUSIC[k].b64),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i)
  const buf=await new Promise((ok,no)=>ac.decodeAudioData(u.buffer,ok,no)),s=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter()
  s.buffer=buf;s.loop=true;s.loopStart=1;s.loopEnd=1+MUSIC[k].len;l.type='lowpass';l.frequency.value=20000;g.gain.value=0;s.connect(l).connect(g).connect(out);s.start(0,1);BG[k]={g:g.gain,f:l.frequency};mixer(1.5)}}
const WB={};async function loadWhisper(){const ALL={...HORROR,...WHISPER,...VOICE};for(const k in ALL){const q=atob(ALL[k]),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);WB[k]=await new Promise((ok,no)=>ac.decodeAudioData(u.buffer,ok,no))}}
let murmurS=null
function murmur(k,vol=1.5,len=0){if(!ac||!WB[k])return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=WB[k];g.gain.value=vol;s.connect(g).connect(out);s.start(0,len&&k!=='cry'?R(0,2.2):0,len||undefined);if(len){g.gain.setValueAtTime(vol,ac.currentTime+len*.6);g.gain.linearRampToValueAtTime(0,ac.currentTime+len)};murmurS=s}
const hushMurmur=()=>{try{murmurS&&murmurS.stop()}catch{}murmurS=null}
function mixer(sec=.8){if(!ac)return;const t=ac.currentTime,on=running?duckV:0,set=(p,v)=>{p.cancelScheduledValues(t);p.setTargetAtTime(v,t,Math.max(.01,sec/3))}
 if(BG.drone)set(BG.drone.g,.34*on*(1-threat*.35));if(BG.mix){set(BG.mix.g,(.3+.55*threat)*on);set(BG.mix.f,900+threat*threat*15000)}}
const duck=v=>{duckV=v;mixer(v?1.6:.12)}
const setThreat=v=>{threat=Math.min(1,v);mixer(2)}
function music(){if(out)out.gain.value=muted?0:.85;mixer(.6)}
/* 모바일: 화면이 꺼지지 않게 */
let lock=null;const awake=async()=>{try{if(running&&!document.hidden&&navigator.wakeLock)lock=await navigator.wakeLock.request('screen')}catch{}}
document.addEventListener('visibilitychange',awake)
document.addEventListener('visibilitychange',()=>{last=0;if(ac)document.hidden?ac.suspend():ac.resume()})

/* 자막 · 선택 · 조사 지점 */
const line=$('#line'),box=$('#choices'),spotBox=$('#spots')
const cap=(t='',warn=false)=>{line.textContent=t;line.className=warn?'warn':''}
async function say(t,ms=2100,warn=false){cap(t,warn);const r=run,from=now;await Promise.race([wait(ms),new Promise(ok=>skip=()=>{if(now-from>280&&r===run)ok()})]);skip=null}
function options(host,list,make){return new Promise(ok=>{const r=run;let done=false;host.textContent=''
 list.forEach((o,i)=>{const b=document.createElement('button');make(b,o);b.onclick=e=>{e.stopPropagation();if(done||r!==run)return;done=true;host.textContent='';ok(o.v)};host.append(b);if(!i)b.focus({preventScroll:true,focusVisible:false})})})}
const ask=(...l)=>options(box,l.map(([t,v])=>({t,v})),(b,o)=>{const s=document.createElement('span');s.textContent=o.t;b.append(s)})
// 조사 지점과 아래쪽 선택지를 함께 띄우고 하나만 받는다
function turn(spots,opts){return new Promise(ok=>{const r=run;let done=false;const pick=v=>e=>{e.stopPropagation();if(done||r!==run)return;done=true;spotBox.textContent=box.textContent='';ok(v)}
 spotBox.textContent=box.textContent='';for(const o of spots){const b=document.createElement('button'),t=document.createElement('span');t.textContent=o.t;b.append(t);b.style.cssText=`left:${o.x}%;top:${o.y}%`;b.className=o.marked?'marked':'';if(o.marked){b.disabled=true;b.setAttribute('aria-label',o.t+' — 귀신이 있다')}
  const see=()=>{lamp.tx=o.x*12.8;lamp.ty=o.y*7.2};b.onfocus=see;b.onclick=e=>{see();lookAt(o.x*12.8);pick(o)(e)};spotBox.append(b)
  const m=b.cloneNode(true);m.style.cssText='';m.className='sp '+b.className;m.onfocus=see;m.onpointerenter=()=>P&&lookAt(o.x*12.8,4000);m.onclick=b.onclick;box.append(m)}
 for(const[t,v]of opts){const b=document.createElement('button'),q=document.createElement('span');q.textContent=t;b.append(q);b.className='op';b.onclick=pick(v);box.append(b)}})}
document.addEventListener('keydown',e=>{const b=[...spotBox.children,...box.children].filter(x=>!x.disabled&&x.offsetParent)
 if(b.length&&/^Arrow/.test(e.key)){const i=b.indexOf(document.activeElement);b[(i+(/Right|Down/.test(e.key)?1:b.length-1))%b.length].focus({focusVisible:true});e.preventDefault()}
 else if(!b.length&&(e.key==='Enter'||e.key===' ')&&skip){skip();e.preventDefault()}})
$('#stage').addEventListener('click',()=>skip&&skip())

/* 연출 */
async function flick(fn,hold=260){if(calm){for(const v of[.6,.3,0]){S.light=v;await wait(90)}await wait(hold);fn&&fn();for(const v of[.3,.6,1]){S.light=v;await wait(90)}return}
 for(const[v,ms]of[[.15,60],[.9,80],[.05,70],[.6,50]]){S.light=v;if(v<.2)sfx.buzz();await wait(ms)}
 S.light=0;await wait(hold);fn&&fn();S.light=.7;await wait(50);S.light=.2;await wait(60);S.light=1}
async function hush(ms=900){cap();duck(0);await wait(ms*.4);sfx.heart();await wait(ms*.6)}
const full=on=>{document.documentElement.classList.toggle('full',!!on);resize()}
const WORDS={a:['내리지마','내리지마내리지마','내자리야','여기앉아'],b:['보고있었지','눈감아','뒤에있어','눈감아눈감아'],c:['같이가자','너도종점이야','다왔어','같이가같이가']}
// 주변이 가라앉고 속삭임이 먼저 들린다. 그다음 어둠 속에서 얼굴이 떠오른다
async function dim(to,ms){const a=S.light,t0=now;while(now-t0<ms){S.light=a+(to-a)*(now-t0)/ms;await wait(30)}S.light=to}
const FACE={ // v 목소리 · move 버릇 · fw 확대 사진 속 얼굴 너비
 man:{jaw:[.3,.62,.1,.03],fit:.7,turn:Math.PI/2,my:0,n:['face_man'],fw:820,v:'male',rise:230,move:'scream',ms:3000,zoom:.3,out:120,hit:1},
 floor:{jaw:[.68,.97,.22,.0052],n:['face_floor'],fw:470,v:'wheeze',rise:260,move:'breath',ms:5200,zoom:.26,out:200,hit:1},
 ceil:{jaw:[.6,.86,.25,.0042],n:['face_ceil'],fw:500,v:'rattle',rise:260,move:'tilt',ms:5200,zoom:.2,out:200,hit:1},
 smile:{fit:.62,n:['face_smile'],fw:640,v:null,from:'dark',rise:2600,move:'none',ms:5600,zoom:.1,out:1500},
 lean:{fit:.62,jaw:[.72,.95,.2,.03],n:['face_smile'],fw:640,v:'woman',rise:210,move:'scream',ms:2900,zoom:.3,out:120,hit:1},
 near:{fit:.8,mx:215,n:['face_near'],fw:1100,v:'a',pre:'a',from:'dark',rise:1300,move:'none',ms:5000,zoom:.24,out:420,hit:.8,say:WORDS.a},
 coat:{jaw:[.7,.95,.1,.011],n:['face_twinb'],fw:560,v:'cry',rise:240,move:'sob',ms:6400,zoom:.12,out:150,burst:4000,hit:.7},
 twins:{jaw:[.74,.92,.12,.021],n:['face_twina','face_twinb'],fw:560,v:'giggle',from:'dark',rise:900,move:'giggle',ms:6000,zoom:.16,out:700},
 guard:{side:1,jaw:[.455,.565,.75,.045],n:['face_guard'],fw:620,v:'teeth',rise:240,move:'teeth',ms:5000,zoom:.24,out:150,hit:1}}
// org가 있으면 그 자리의 얼굴이 그대로 달려든다. 없으면 어둠 속에서 떠오른다
async function possess(id,org){const D=FACE[id]
 $('#text').hidden=$('#car').hidden=true;duck(0)
 if(!org){if(D.pre)murmur(D.pre,.4,1.6);await dim(0,900);sfx.heart();await wait(700)}
 if(calm){S.light=0;S.act=S.man=null;$('#text').hidden=false;sfx.hit();await say('코앞에 얼굴이 있다.',2200,true);hushMurmur();$('#car').hidden=false;return}
 if(!org){S.man=S.act=null;S.parts={};S.figs=[];S.peek=null;S.dark=false;S.lamp=0;S.bg=null}
 if(P&&org){org={...org,x:org.x}}full(1)
 S.face={...D,org,at:now,words:D.say};S.light=1;hushMurmur();if(D.v)murmur(D.v,1.3);if(D.hit)play1('hit',D.hit)
 await wait(D.rise);S.man=S.act=null;S.parts={};S.figs=[];S.peek=null;S.dark=false;S.lamp=0;S.bg=null;await wait(D.ms-D.rise)
 S.face=null;full(0);hushMurmur();$('#car').hidden=false}
// 지금 움직이는 몸의 얼굴 위치
const FP={smile:[20,66,512,62],guard:[8,52,512,52],ceil:[5,125,433,122],floor:[-24,86,276,112],turn:[4,60,512,48],atk:[4,56,512,50]}
function headAt(){const a=S.act,P=actPos(a),[ox,oy,oh,w]=FP[a.m],z=P.h/oh;const n=val(a.k[2]),d=(.165*oh-oy)*z,nx=P.x+7*z,ny=P.y-P.h+.165*P.h;return a.m==='ceil'||a.m==='floor'?{x:P.x+ox*z,y:P.y-P.h+oy*z,w:w*z}:{x:nx+Math.sin(n)*d+(ox-7)*z*Math.cos(n),y:ny-Math.cos(n)*d,w:w*z}}
async function black(ms=1000){S.bg=null;S.man=S.act=null;S.parts={};S.figs=[];S.shake=0;S.noise=.1;S.lamp=1;S.light=1;S.tremble=false;S.dark=false;S.peek=S.xf=S.face=null;cap();$('#text').hidden=false;duck(.25);await wait(ms);duck(1)}
async function open(bg,no){S.bg=bg;S.light=0;$('#car').textContent=no+'호차';$('#car').hidden=false;for(const v of[.3,.1,.6,1]){S.light=v;await wait(110)}}
/* ───────── 규칙 ─────────
   칸마다 누를 곳 중 일부에 귀신, 일부에 출구가 숨어 있다. 나머지는 비었거나 물건이 있다. */
const rule=n=>n>=8?[4,1,2]:n>=5?[5,1,2]:n>=2?[5,2,2]:[3,1,1]
const ITEM=.5
const G={life:3,ear:2,car:10,log:0}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const pickOne=a=>a[Math.random()*a.length|0]
const fig=(n,x,y,h,o={})=>()=>{S.figs=[{n,x,y,h,...o}]}
const bg=b=>()=>{S.bg=b}
const peekNow=()=>{const k=S.peek;if(!k)return 0;const t=Math.min(1,(now-k.at)/k.ms);return k.from+(k.to-k.from)*t*t*(3-2*t)}
const peek=(id,from,to,o={})=>()=>{S.peek={id,from:S.peek?peekNow():from,to,at:now,ms:4200,...o}}

// 불빛이 향한 곳에 서 있게 한다
const spot=(n,x,y,h,lx,ly)=>{S.figs=[{n,x,y,h}];lamp.tx=lamp.x=lx;lamp.ty=lamp.y=ly}
// 불빛이 툭 꺼졌다가 다시 켜지면 달라져 있다
async function blink(fn,ms=400){sfx.buzz();await dim(0,260);await wait(ms);fn();sfx.step();await dim(1,420)}
const go=(ms,fn)=>{fn.ms=ms;return fn}
const mo=l=>go(len(l),()=>perform(l))
/* 이야기: 막차에 남은 사람들. 순서가 정해져 있고 앞 칸의 일이 다음 칸으로 이어진다 */
const STORY=['man','floor','ceil','door','lean','dark','coat','glass','guard','last']
const SCENES={
 man:{bg:'seats0',in:()=>{S.man={asleep:1,open:tw(0,0,1),f:tw(0,0,1),r:tw(0,0,1),tr:0}},say:['앞자리에 남자가 자고 있다.','한쪽 발에 구두가 없다.'],
  spots:[['창문',25,26],['남자의 어깨',51,50],['빈 좌석',80,60],['손잡이',38,10],['좌석 끝 난간',7,48]],
  stage:[go(1700,async()=>{const m=S.man;await wait(700);m.asleep=0;m.r=tw(-.15,.05,70,'out');sfx.crack();await wait(120);m.r=tw(.05,0,700)}),
   go(1900,async()=>{const m=S.man;await wait(900);m.open=tw(1,1,1);m.tr=.5;await wait(140);m.tr=0}),
   go(3600,async()=>{const m=S.man;m.f=tw(0,5,1700,'lin');await wait(1900);m.f=tw(5,13,70,'out');sfx.crack();await wait(200);m.tr=.6;await wait(260);m.tr=0;m.f=tw(13,11,1000)})],omen:['남자의 고개가 들렸다.','눈을 뜨고 있다.','목에서 소리가 난다.'],
  async attack(n){const m=S.man;if(n<1){m.asleep=0;m.r=tw(-.15,0,80,'out');sfx.crack();await wait(600)}if(n<2){m.open=tw(1,1,1);await wait(700)}
   m.f=tw(val(m.f),12,900,'lin');await wait(1100);m.f=tw(12,21,65,'out');sfx.crack();await wait(650);m.f=tw(21,17,500);await wait(600);m.f=tw(17,27,60,'out');sfx.crack();await wait(180);m.tr=1.4;await wait(520);m.tr=0;await wait(650)
   await possess('man',{x:590,y:318,w:112})},end:'“내릴 역을 놓친 건… 너야.”'},
 floor:{bg:'aisle',in:()=>newAct('floor',{x:215,h:96,y:560},{x:640,h:520,y:790},{light:.8}),say:['바닥에서 무언가 끌리는 소리가 난다.','구두 한 짝을 찾는 사람이 있다.'],snd:()=>sfx.drag(),
  spots:[['구두 한 짝',62,86],['왼쪽 좌석 밑',26,74],['오른쪽 좌석',74,62],['연결문',50,45],['왼쪽 창',23,32]],
  stage:[mo([[1200,{to:4,d:.05,e:'lin'}],[500],[150,{to:10,d:.22,s:'drag'}],[700,{tr:.5}],[900,{to:11,d:.25,e:'lin'}]]),mo([[900,{to:13,d:.3,e:'lin'}],[80,{to:18,s:'crack'}],[600,{tr:.6}],[190,{to:22,d:.55,s:'drag'}],[500]]),mo([[700],[70,{k:[0,0,.9],s:'crack'}],[800,{tr:.4}],[160,{to:27,d:.72,k:[0,0,0],s:'drag'}],[600]])],omen:['좌석 밑에서 손이 나왔다.','이쪽을 봤다.','기어오고 있다.'],
  async attack(){await perform([[1300,{ph:3,e:'lin'}],[600],[80,{ph:-3,s:'crack'}],[380,{tr:1.2}],[700],[170,{to:28,d:.8,s:'drag'}],[260],[150,{to:35,d:1,s:'drag'}]]);await possess('floor',headAt())},end:'“한 짝은 두고 가세요.”'},
 ceil:{bg:'aisle',in:()=>newAct('ceil',{x:640,h:250,y:-330},{x:640,h:700,y:-70},{hang:1,light:.85,d:.02}),say:['손잡이가 하나만 흔들린다.','바람도 없는데, 위에서 무언가 떨어진다.'],snd:()=>sfx.creak(),
  spots:[['흔들리는 손잡이',29,14],['천장등',50,7],['오른쪽 손잡이',71,14],['젖은 바닥',50,72],['연결문',50,45]],
  stage:[mo([[1500,{d:.34,e:'lin',s:'creak'}],[600],[90,{to:4,s:'crack'}],[900,{tr:.3}]]),mo([[1400,{to:9,d:.42,e:'lin'}],[80,{to:13,s:'crack'}],[700],[70,{to:11}],[70,{to:14,s:'crack'}],[700]])],omen:['머리카락이 내려와 있다.','고개를 들려고 한다.'],
  async attack(){await perform([[1100,{d:.5,to:12,e:'lin',s:'creak'}],[500],[75,{to:19,s:'crack'}],[800],[60,{to:15,s:'crack'}],[60,{to:21,s:'crack'}],[420,{tr:1.3}],[900],[190,{to:30,d:.78,s:'step'}],[330],[150,{to:35,d:1}]]);await possess('ceil',headAt())},end:'“올려다보길 기다렸어.”'},
 door:{bg:'door0',say:['연결문이 조금 열려 있다.','건너편에서 누가 이쪽을 본다.'],
  spots:[['문고리',12,72],['문틈',74,70],['건너편 좌석',63,52],['건너편 손잡이',61,18],['오른쪽 어둠',90,56]],
  stage:[peek('eye',0,.5),peek('eye',.5,1),peek('eye',1,0,{ms:160})],omen:['','긴 머리 여자다. 눈이 보이면 먼저 보내세요.','사라졌다.'],
  async attack(){if(S.peek){peek('eye',1,0,{ms:160})();await wait(900)}sfx.lock();cap('문이 열린다.');await wait(1100);cap();await possess('smile')},end:'문은 안쪽에서 열렸다.'},
 lean:{bg:'aisle',in:()=>newAct('smile',{x:1330,h:930,y:1010},{x:900,h:930,y:1010},{clip:1067,light:.8,ph:12}),say:['문틈으로 보던 여자가 먼저 와 있다.','칸막이 너머에서 숨소리가 난다.'],snd:()=>murmur('breath',.8,2.6),
  spots:[['칸막이',92,46],['오른쪽 좌석',62,62],['왼쪽 좌석',14,68],['연결문',50,45],['선반',38,14]],
  stage:[mo([[2600,{d:.42,k:[-.1,-.15,-.25],slow:1,e:'lin'}],[700]]),mo([[600],[70,{k:[-.1,-.15,.75],s:'crack'}],[900,{tr:.3}],[1500,{d:.6,e:'lin'}],[70,{k:[.2,-.5,.2],s:'crack'}],[500]]),mo([[1200,{d:.68,e:'lin'}],[140,{d:.95,ph:8,k:[0,0,-.9],s:'crack'}],[700,{tr:.6}],[800]])],omen:['','고개가 꺾여 있다.','칸막이를 넘어왔다.'],
  async attack(n){if(n<2)await perform([[1500,{d:.62,e:'lin'}],[70,{k:[-.1,-.2,.8],s:'crack'}],[700]]);await perform([[500],[70,{k:[.3,-.6,.9],s:'crack'}],[260,{tr:1.2}],[620],[80,{k:[-.3,.5,-1],s:'crack'}],[420,{tr:.8}],[600],[70,{k:[0,0,0],d:1,s:'crack'}],[280]]);await possess('lean',headAt())},end:'먼저 기다리고 있었다.'},
 dark:{bg:'aisle',cut:true,in:()=>{S.dark=true},say:['불이 나갔다. 휴대폰 불빛뿐이다.','그 여자의 발소리가 따라온다.'],
  spots:[['왼쪽 좌석',13,70],['젖은 바닥',30,84],['연결문',50,46],['왼쪽 창',22,32],['오른쪽 창',74,34]],
  stage:[()=>spot('smile_sit',905,800,520,900,440),()=>{S.figs=[];newAct('smile',{x:640,h:390},{x:640,h:900,y:null},{ph:12});lamp.tx=lamp.x=640;lamp.ty=lamp.y=350},()=>{S.act.d=tw(.45,.45,1);S.act.k[2]=tw(.8,.8,1);lamp.ty=lamp.y=220}],omen:['좌석에 앉아 있다.','일어섰다.','가까워졌다.'],
  async attack(n){for(let i=n;i<3;i++){await blink(SCENES.dark.stage[i],i?260:500);await wait(i?520:900)}
   await perform([[500,{tr:.4}],[70,{k:[.3,-.5,-.9],s:'crack'}],[700],[230,{d:.9,ph:17,s:'step'}],[160]]);lamp.ty=130;await wait(260);await possess('near')},end:'불을 비추지 말았어야 했다.'},
 coat:{bg:'aisle',in:()=>newAct('turn',{x:640,h:240},{x:640,h:900}),say:['불이 다시 들어왔다.','코트 입은 여자가 등을 돌린 채 누군가를 찾고 있다.'],
  spots:[['여자',50,54],['왼쪽 좌석',14,68],['오른쪽 좌석',75,62],['왼쪽 창',23,32],['천장등',50,8]],
  stage:[mo([[1700,{d:.14,e:'lin'}],[600],[190,{d:.4,s:'step'}],[900]]),mo([[1800,{to:3,e:'lin'}],[500],[70,{to:10,s:'crack'}],[900,{tr:.25}]]),mo([[900],[70,{k:[0,.2,-.7],s:'crack'}],[600],[80,{to:20,k:[0,0,0],s:'crack'}],[1300,{to:24,e:'lin'}]])],omen:['걷지 않았는데 가까워졌다.','고개만 돌아왔다.','“언니 못 봤어요?”'],
  async attack(){await perform([[900,{to:9,e:'lin'}],[70,{to:18,k:[0,.3,.6],s:'crack'}],[700],[80,{to:24,k:[0,0,0],s:'crack'}],[900,{d:.5,e:'lin'}],[600],[70,{k:[.25,-.5,.9],s:'crack'}],[500,{tr:.9}],[700]]);S.act.m='atk';S.act.ph=tw(0,0,1);await perform([[70,{to:7,k:[0,0,0]}],[420,{tr:.7}],[180,{to:21,d:1}]]);await possess('coat',headAt())},end:'“찾았다.”'},
 glass:{bg:'glass0',say:['누가 창문을 두드린다.','방금 그 여자와 같은 얼굴이 밖에 있다.'],snd:()=>sfx.knock(2),
  spots:[['유리 왼쪽',20,34],['유리 가운데',47,52],['유리 오른쪽',76,48],['창틀',13,86],['얼룩',86,14]],
  stage:[go(900,()=>{sfx.knock(1);move('g_h1',{},60,'out',{a:0})}),go(4200,()=>move('g_f1',{},3800,'io',{a:0}))],omen:['손바닥이 붙었다.','언니다.'],
  async attack(){if(!S.parts.g_h1){move('g_h1',{},60,'out',{a:0});sfx.knock(1);await wait(900)}if(!S.parts.g_f1){move('g_f1',{},1600,'io',{a:0});await wait(1900)}
   await dim(.0,120);await wait(700);move('g_f2',{},1,'io',{});move('g_h2',{},1,'io',{});move('g_h3',{},1,'io',{});sfx.knock(3);S.light=1;await wait(1500);await dim(0,90);await wait(500);S.light=1;await wait(260);await possess('twins')},end:'“이제 둘 다 있네.”'},
 guard:{bg:'aisle',in:()=>newAct('guard',{x:640,h:150},{x:640,h:940},{light:.9}),say:['“승차권을 확인하겠습니다.”','이 열차에 남은 사람은 모두 표가 없다.'],
  spots:[['주머니',29,86],['왼쪽 좌석',14,68],['오른쪽 좌석',74,62],['비상 전화',10,36],['연결문',50,45]],
  stage:[mo(stalk(0,.3,.5)),mo(stalk(.3,.6,-.7)),mo([[900,{ph:3,d:.64,e:'lin'}],[70,{k:[.35,-.6,.8],s:'crack'}],[900,{tr:.5}],[700]])],omen:['검표원이 가까워졌다.','얼굴에 입이 있다.','“표.”'],
  async attack(n){await perform([[70,{k:[0,0,-.9],s:'crack'}],[800],[1000,{ph:3,e:'lin'}],[80,{k:[-.4,.7,.6],s:'crack'}],[450,{tr:1.1}],[700],[60,{k:[0,0,0],s:'crack'}],[380,{ph:26,d:1,e:'lin',s:'step'}]]);await possess('guard',headAt())},end:'편도 표가 두 장이 됐다.'},
 last:{bg:'aisle',say:['마지막 칸. 표 없는 승객들이 여기까지 따라왔다.','내리는 문은 셋 중 하나다.'],
  spots:[['왼쪽 문',12,48],['끝 문',50,45],['오른쪽 문',86,48]],
  stage:[()=>{S.figs=CROWD.slice()}],omen:['모두 당신을 보고 있다.'],
  async attack(n){if(!n){await dim(0,200);S.figs=CROWD.slice();await wait(700);S.light=1;await wait(900)}await dim(0,120);await wait(600);S.figs=[];newAct('smile',{x:640,h:260},{x:640,h:940},{ph:12});S.light=1;await wait(700);await perform([[70,{k:[0,-.3,.9],s:'crack'}],[600,{tr:.5}],[360,{d:1,ph:27,k:[0,0,0],e:'lin',s:'step'}]]);await possess('lean',headAt())},end:'그 문은 열차 안쪽으로 열렸다.'}}
const CROWD=[{n:'guard_00',x:640,y:480,h:220,light:.8},{n:'ceil_25',x:640,y:262,h:320,light:.75},{n:'turn_24',x:330,y:590,h:340,flip:true,light:.8},{n:'turn_24',x:900,y:590,h:340,light:.8},{n:'smile_12',x:770,y:600,h:390,light:.8},{n:'floor_16',x:600,y:700,h:170,light:.8}]
const NOTHING=['아무것도 없다.','…아무 일도 없다.','차갑다. 그뿐이다.','먼지만 묻어난다.','손끝이 젖었다.']

const hud=(p=null)=>{$('#car').innerHTML='';const row=(t,c='')=>{const e=document.createElement('div');e.textContent=t;e.className=c;$('#car').append(e)}
 row(G.car+'호차');row('승차권 '+'▮'.repeat(G.life)+'▯'.repeat(3-G.life),'dim');if(p!==null)row('귀신이 나올 확률 '+p+'%','risk')}
const settle=()=>wait(R(500,1300))

// 한 칸. true = 살아서 다음 칸으로, false = 승차권을 다 잃음
async function car(id){
 const C=SCENES[id],[n,g,e]=rule(G.car)
 S=fresh();S.bg=C.bg;C.in&&C.in();const lit=S.lamp;S.light=0;hud();$('#car').hidden=false
 for(const v of[.25,.5,.75,1]){S.light=v;await wait(130)}
 const base=(10-G.car)*.045;setThreat(base);C.snd&&C.snd();for(const q of[].concat(C.say))await say(q,2100);cap()
 const what=shuffle([...Array(g).fill('ghost'),...Array(e).fill('exit'),...Array(n-g-e).fill('none')])
 let list=shuffle(C.spots.slice()).slice(0,n).map(([t,x,y],i)=>({t,x,y,w:what[i]})),step=0,open=false
 for(;;){
  const live=list.filter(o=>!o.marked),bad=live.filter(o=>o.w==='ghost').length,p=live.length?Math.round(bad/live.length*100):0
  hud(p);cap(open?'문이 열려 있다. 더 뒤져 볼까?':'')
  const opts=[];if(open)opts.push(['다음 칸으로','go']);if(G.ear>0&&bad&&!(live.length===bad))opts.push([`귀 기울이기 (${G.ear})`,'ear'])
  const v=await turn(open&&!live.length?[]:list,opts);cap();hud()
  if(v==='go')break
  if(v==='ear'){G.ear--;duck(0);cap('숨을 죽이고 듣는다.');await wait(1100);sfx.whisper();sfx.drag();const o=pickOne(live.filter(o=>o.w==='ghost'));o.marked=true;await say(`소리는 ‘${o.t}’에서 난다.`,2100);duck(1);continue}
  sfx[pickOne(['cloth','creak','step'])]()
  // 결과를 알 때까지의 침묵은 매번 다르다. 살아도 죽어도 같다
  duck(0);if(Math.random()<.5){await wait(R(500,1000));sfx.heart()}await settle();if(Math.random()<.3){S.light=.35;await wait(90);S.light=1;await wait(R(300,900))}
  if(v.w==='ghost'){S.lamp=lit;await C.attack(step);G.life--;setThreat(0);hud();await black(1100);hud();await say(C.end,1900,true)
   if(G.life<=0)return false
   await say(G.life===2?'승차권 한 장이 찢어졌다. 두 장 남았다.':'마지막 승차권이다.',2000);await black(200);return id==='last'?car(id):true}
  duck(1);list=list.filter(o=>o!==v)
  if(v.w==='exit'){sfx.lock();if(open)await say('여기도 열린다.',1300);else{open=true;await say(id==='last'?'문이 열린다.':'찾았다. 연결문이 열린다.',1600)}
   list.forEach(o=>{if(o.w==='exit')o.w='none'});if(id==='last')break}
  else if(Math.random()<ITEM){if(G.life<3&&Math.random()<.4){G.life++;hud();await say('누군가의 승차권을 주웠다.',1800)}else{G.ear++;await say('잠깐, 소리가 또렷해졌다. (귀 기울이기 +1)',2000)}}
  else await say(pickOne(NOTHING),1300)
  // 빈 곳을 누를 때마다 귀신이 슬며시 다음 단계로
  if(step<C.stage.length&&list.length){cap();const st=C.stage[step],om=C.omen[step];step++;setThreat(base+.22*step)
   if(st.ms){st();await wait(st.ms)}else if(/peek/.test(st.toString())||S.peek){st();await wait(4300)}else if(C.cut)await blink(st,650);else await creep(st,2800)
   const HM={man:'breath',glass:'giggle',ceil:'rattle',floor:'wheeze',guard:'teeth',coat:'cry',dark:'a',lean:'breath'}[id];if(HM&&Math.random()<.6)murmur(HM,.28,1.3)
   if(om)await say(om,1700)}
 }
 sfx.door();sfx.step();await black(600);return true}

async function play(){S=fresh();cap();box.textContent=spotBox.textContent='';$('#title').hidden=true;$('#text').hidden=false;$('#car').hidden=true;running=true;duck(1);music()
 Object.assign(G,{life:3,ear:2,car:10})
 sfx.door();await say('마지막 열차에 겨우 올라탔다.',1900)
 if(!store.get('seen')){await say('칸마다 다음 칸으로 가는 길이 숨어 있다.',2400);await say('잘못 건드리면, 그것이 나온다.',2400,true);store.set('seen',1)}
 const start=now
 for(;G.car>=1;G.car--){const ok=await car(STORY[10-G.car]);if(!ok)return over(10-G.car)}
 $('#car').hidden=true;store.set('best',10);store.set('wins',(+store.get('wins')||0)+1);await wait(700)
 if(G.life===3){S=fresh();S.bg='seats0';S.light=0;for(const v of[.3,.6,1]){S.light=v;await wait(250)}await say('이번에는 아무도 따라 내리지 않았다.',2800)}
 else{await say('살아서 내렸다.',1900);await say('“다음 열차는 어제 도착했습니다.”',2600,true)}
 await finish(`승차권 ${G.life}장을 남기고 생환`)}
async function over(done){const best=Math.max(done,+store.get('best')||0);store.set('best',best);$('#car').hidden=true;await say('종점까지 가는 승객이 한 명 늘었다.',2300,true);await finish(`${done}칸을 버텼다 · 최고 기록 ${best}칸`)}
async function finish(t){cap(t);(await ask(['다시 탄다',1],['처음으로',0]))?begin():home()}
const reset=()=>{hushMurmur();full(0);run++;timers=[];skip=null}
function begin(){reset();if(!ac){const X=window.AudioContext||window.webkitAudioContext;if(X){ac=new X;out=ac.createGain();out.connect(ac.destination);loadMusic().catch(()=>{});loadWhisper().catch(()=>{})}}music();if(ac)ac.resume();play();awake()}
function home(){reset();running=false;music();S=fresh();S.bg='aisle';S.light=.4;$('#car').hidden=$('#text').hidden=true;box.textContent=spotBox.textContent='';$('#title').hidden=false
 const b=+store.get('best')||0,w=+store.get('wins')||0;$('#best').textContent=w?`생환 ${w}번`:b?`최고 기록 ${b}칸`:'';$('#start span').textContent='탑승하기';$('#start').focus({preventScroll:true,focusVisible:false})}
const setCalm=()=>{$('#calm').textContent='공포 완화 '+(calm?'켜짐':'꺼짐');$('#calm').setAttribute('aria-pressed',calm)}
const setMute=()=>{$('#mute').textContent='소리 '+(muted?'꺼짐':'켜짐');$('#mute').setAttribute('aria-pressed',muted);if(out)out.gain.value=muted?0:.85}
$('#calm').onclick=()=>{calm=!calm;store.set('calm',calm?1:0);setCalm()}
$('#mute').onclick=e=>{e.stopPropagation();muted=!muted;store.set('mute',muted?1:0);setMute()}
$('#start').onclick=e=>{e.stopPropagation();begin()}
setCalm();setMute()
Promise.all([...PLATES,...SPR].map(async n=>{const p='real/'+n+'.webp',a=new Image;a.src=embed[p]||p;await a.decode();A[n]=a})).then(()=>{makeGrain();$('#start').disabled=false;resize();home();requestAnimationFrame(loop)}).catch(()=>{$('#start span').textContent='파일을 불러오지 못했습니다'})
