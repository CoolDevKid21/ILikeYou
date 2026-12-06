// goma-peach-kit.js — reusable animated Goma & Peach cats (Three.js, r160+)
// Usage:  import {loadGomaPeach} from './goma-peach-kit.js';
//   const kit = await loadGomaPeach({scene, camera, base:'./'});
//   in your render loop:  kit.step(dt);
//   kit.play('hug');  kit.autoplay=true;   kit.goma.goTo(1,0);  kit.peach.say...  (see README)
import * as T from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a,b)=>a+Math.random()*(b-a);
const damp=(c,t,k,dt)=>c+(t-c)*(1-Math.exp(-k*dt));
const K=.55,LEG=.22,HIPY=.43;
const M=(c,r=.8,e)=>new T.MeshStandardMaterial({color:c,roughness:r,emissive:e||0,emissiveIntensity:e?1:0});
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o};
const tex=(draw,s=128)=>{const c=document.createElement('canvas');c.width=c.height=s;draw(c.getContext('2d'),s);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const aoTex=tex((x,s)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(60,70,110,.55)');g.addColorStop(.6,'rgba(60,70,110,.2)');g.addColorStop(1,'rgba(60,70,110,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
const heartTex=tex((x)=>{x.fillStyle='#ff6f9c';x.beginPath();x.moveTo(64,112);x.bezierCurveTo(4,72,12,16,48,20);x.bezierCurveTo(60,22,64,32,64,36);x.bezierCurveTo(64,32,68,22,80,20);x.bezierCurveTo(116,16,124,72,64,112);x.fill()});
const sparkTex=tex((x)=>{x.fillStyle='#fff3b0';x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?14:56;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.fill()});
export async function loadGomaPeach({scene,camera,base='./',castShadows=true}={}){
const cam=camera,api={cats:[],autoplay:false,cur:'',done:0,scenes:[],arena:4.2};
// particles
const pool=[];function burst(p,n,tx,{sz=.2,up=.9,spread=.6,life=1.4}={}){for(let i=0;i<n;i++){let s=pool.find(o=>!o.on);if(!s){if(pool.length>70)return;const sp=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));scene.add(sp);s={sp,on:false,v:new T.Vector3()};pool.push(s)}s.on=true;s.l=0;s.max=life*rnd(.7,1.2);s.sp.material.map=tx;s.sp.material.needsUpdate=true;s.sp.scale.setScalar(sz*rnd(.7,1.3));s.sp.position.copy(p).add(new T.Vector3(rnd(-.15,.15),0,rnd(-.15,.15)));s.v.set(rnd(-spread,spread),up*rnd(.6,1.2),rnd(-spread,spread));s.sp.visible=true}}
// ---------- cats (V3: procedural, matched to the illustrated reference) ----------
let simT=0;const cats=[];
const OUT=0x6a4236,outCache=new Map();
function outMat(th){let m=outCache.get(th);if(!m){m=new T.MeshBasicMaterial({color:OUT,side:T.BackSide});m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*'+th.toFixed(4)+';')};outCache.set(th,m)}return m}
function ell(a,b,c,deform,ws=40,hs=26){let g=new T.SphereGeometry(1,ws,hs);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(deform){[x,y,z]=deform(x,y,z)}p.setXYZ(i,x*a,y*b,z*c)}g.computeVertexNormals();return g}
function part(geo,mat,th){const g=new T.Group(),m=new T.Mesh(geo,mat);g.add(m);if(th){const h=new T.Mesh(geo,outMat(th));h.userData.noShadow=true;g.add(h)}return g}
const HEAD=(x,y,z)=>{const t=(1-y)/2;return[x*(1+.09*t),y>0?y*.9:y,z*(1+.03*t)]};
const earGeo=(()=>{let g=new T.ConeGeometry(.15,.25,24,1);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);g.scale(1,1,.5);g.translate(0,.11,0);g.computeVertexNormals();return g})();
const innerGeo=(()=>{let g=new T.ConeGeometry(.095,.17,20,1);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);g.scale(1,1,.35);g.translate(0,.09,.03);g.computeVertexNormals();return g})();
const FW=1.1,FH=.84,PX=700;
function faceCanvas(cfg,blushOnly){const c=document.createElement('canvas');c.width=Math.round(FW*PX);c.height=Math.round(FH*PX);const x=c.getContext('2d');const X=v=>(v+FW/2)*PX,Y=v=>(FH/2-v)*PX;
  if(blushOnly){for(const sx of[-1,1]){const g=x.createRadialGradient(X(sx*cfg.blushX),Y(cfg.blushY),0,X(sx*cfg.blushX),Y(cfg.blushY),.085*PX);g.addColorStop(0,cfg.blush);g.addColorStop(.7,cfg.blush);g.addColorStop(1,'rgba(255,150,170,0)');x.save();x.translate(X(sx*cfg.blushX),Y(cfg.blushY));x.scale(1,.66);x.translate(-X(sx*cfg.blushX),-Y(cfg.blushY));x.fillStyle=g;x.beginPath();x.arc(X(sx*cfg.blushX),Y(cfg.blushY),.085*PX,0,7);x.fill();x.restore()}}
  else{x.lineCap='round';x.strokeStyle='#6a4236';x.lineWidth=.011*PX;
    // Soft expressive brows: Goma is upbeat, Peach looks worried rather than angry.
    for(const sx of[-1,1]){const ex=X(sx*cfg.eyeX),ey=Y(cfg.eyeY);x.beginPath();
      if(cfg.expression==='sad'){
        x.moveTo(ex-sx*.05*PX,ey-.035*PX);
        x.quadraticCurveTo(ex,ey-.075*PX,ex+sx*.05*PX,ey-.015*PX);
      }else{
        x.moveTo(ex-sx*.05*PX,ey-.025*PX);
        x.quadraticCurveTo(ex,ey-.065*PX,ex+sx*.05*PX,ey-.025*PX);
      }
      x.stroke()}
    // Goma gets a warm smile; Peach gets a small, unmistakably sad frown.
    const mx=X(0),my=Y(cfg.mouthY);x.lineWidth=.012*PX;x.beginPath();
    if(cfg.expression==='sad'){
      x.moveTo(mx-.045*PX,my+.012*PX);x.quadraticCurveTo(mx,my-.035*PX,mx+.045*PX,my+.012*PX);
    }else{
      x.moveTo(mx-.05*PX,my-.012*PX);x.quadraticCurveTo(mx,my+.055*PX,mx+.05*PX,my-.012*PX);
    }
    x.stroke();
    // tiny nose dot line
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const ray=new T.Raycaster();
function makeCat(o){
  const cfg=o.cfg,rig=new T.Group(),hips=new T.Group();rig.add(hips);
  const fur=new T.MeshStandardMaterial({color:cfg.fur,roughness:.92}),pink=new T.MeshStandardMaterial({color:0xf6a5b2,roughness:.9});
  // body, tail, legs, arms
  const bodyG=part(ell(.3,.27,.28),fur,.01);bodyG.position.set(0,.27,-.02);hips.add(bodyG);
  const tail=new T.Group();tail.position.set(0,.14,-.26);const tm=part(ell(.065,.065,cfg.tail),fur,.008);tm.position.set(0,.03,-cfg.tail*.8);tm.rotation.x=.35;tail.add(tm);hips.add(tail);
  const legs=[-1,1].map(sx=>{const l=new T.Group();l.position.set(sx*.15,.135,.06);const f=part(ell(.085,.065,.115),fur,.008);f.position.set(0,-.075,.02);l.add(f);l.userData={side:sx};hips.add(l);return l});
  const arms=[-1,1].map(sx=>{const a=new T.Group();a.position.set(sx*.27,.25,.12);const f=part(ell(.07,.12,.075),fur,.008);f.position.set(0,-.085,0);a.add(f);a.userData={side:sx};hips.add(a);return a});
  // head
  const head=new T.Group();head.position.set(0,.65,.02);hips.add(head);
  const hg=ell(.53,.4,.47,HEAD,48,32);const headG=part(hg,fur,.012);head.add(headG);
  const ears=[-1,1].map(sx=>{const e=new T.Group();e.position.set(sx*.33,.27,.0);e.userData.base=-sx*.4;const eo=part(earGeo,fur,.009);const ei=new T.Mesh(innerGeo,pink);e.add(eo,ei);e.rotation.z=e.userData.base;head.add(e);return e});
  // decals that follow the head surface (front half only)
  const mkDecal=(map,op)=>{const g=hg.clone();const pos=g.attributes.position,nor=g.attributes.normal,uv=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){pos.setXYZ(i,pos.getX(i)+nor.getX(i)*.004,pos.getY(i)+nor.getY(i)*.004,pos.getZ(i)+nor.getZ(i)*.004);uv[i*2]=(pos.getX(i)+FW/2)/FW;uv[i*2+1]=(pos.getY(i)+FH/2)/FH}
    g.setAttribute('uv',new T.BufferAttribute(uv,2));const idx=g.index.array,keep=[];for(let i=0;i<idx.length;i+=3){if(pos.getZ(idx[i])>0&&pos.getZ(idx[i+1])>0&&pos.getZ(idx[i+2])>0)keep.push(idx[i],idx[i+1],idx[i+2])}g.setIndex(keep);
    const m=new T.Mesh(g,new T.MeshStandardMaterial({map,transparent:true,roughness:1,depthWrite:false,opacity:op,polygonOffset:true,polygonOffsetFactor:-2}));m.userData.noShadow=true;m.renderOrder=2;return m};
  const blushM=mkDecal(faceCanvas(cfg,true),cfg.blushOp),faceM=mkDecal(faceCanvas(cfg,false),1);head.add(blushM,faceM);
  // eyes: solid black beads sunk into the head surface
  const tmp=new T.Mesh(hg);const eyeMat=new T.MeshStandardMaterial({color:0x0a0809,roughness:.5});
  const eyes=[-1,1].map(sx=>{ray.set(new T.Vector3(sx*cfg.eyeX,cfg.eyeY,3),new T.Vector3(0,0,-1));tmp.updateMatrixWorld(true);const h=ray.intersectObject(tmp)[0],p=h.point.clone(),n=h.face.normal.clone().normalize();
    const e=new T.Group();e.position.copy(p).addScaledVector(n,-.004);e.lookAt(p.clone().add(n));const b=new T.Mesh(ell(cfg.eyeR,cfg.eyeR*1.08,cfg.eyeR*.5,null,20,14),eyeMat);e.add(b);e.userData.base=e.position.clone();head.add(e);return e});
  const ao=new T.Mesh(new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false}));ao.position.y=.012;ao.rotation.x=-Math.PI/2;ao.userData.noShadow=true;rig.add(ao);
  const hit=new T.Mesh(new T.SphereGeometry(.62,8,6),new T.MeshBasicMaterial({visible:false}));hit.position.y=.55;rig.add(hit);
  scene.add(rig);
  const c={name:o.name,cfg,rig,hips,head,body:head,eyes,legs,arms,tail,ears,blushM,hit,ao,x:o.x,z:o.z,yaw:o.yaw||0,spd:0,phase:Math.random()*6,goal:null,faceT:null,faceCam:false,follow:null,
    P:{sit:0,wave:0,lean:0,tilt:0,pitch:0,happy:0,surp:0,hop:0,dance:0,hug:0,jab:0,look:0,spin:0,run:0,blush:0},T:{},blink:rnd(1.5,3),blinkT:-1,gazeT:rnd(1,3),gaze:[0,0],ph:Math.random()*6};
  Object.keys(c.P).forEach(k=>c.T[k]=0);cats.push(c);return c}
const goma=()=>({name:'Goma',x:-1.2,z:.2,yaw:.5,cfg:{fur:0xb9aead,tail:.13,eyeX:.2,eyeY:-.04,eyeR:.046,lid:.66,brow:'lid',expression:'happy',mouthY:-.15,blushX:.3,blushY:-.1,blush:'rgba(246,128,146,.95)',blushOp:.85}});
const peach=()=>({name:'Peach',x:1.2,z:.2,yaw:-.5,cfg:{fur:0xfffaf6,tail:.07,eyeX:.21,eyeY:-.05,eyeR:.043,lid:1,brow:'lid',expression:'sad',mouthY:-.15,blushX:.31,blushY:-.1,blush:'rgba(255,160,178,.9)',blushOp:.5}});
let G,P;
function update(c,dt,t){
  const p=c.P;for(const k in p){const rate=k==='hop'||k==='surp'?14:k==='jab'?16:k==='spin'?8:5;p[k]=damp(p[k],c.T[k],rate,dt)}
  let want=0,heading=null;
  if(c.follow){c.goal={x:c.follow.x,z:c.follow.z,speed:c.followSpeed||3,stop:c.followStop||.85,follow:true}}
  if(c.goal){const dx=c.goal.x-c.x,dz=c.goal.z-c.z,d=Math.hypot(dx,dz);heading=Math.atan2(dx,dz);const stop=c.goal.stop||.05;
    if(d<stop){if(!c.goal.follow&&c.goal.res){const r=c.goal.res;c.goal=null;r()}else if(c.goal.follow){want=0}}
    else{const turn=Math.abs(wrap(heading-c.yaw));want=c.goal.speed*clamp(1-turn/1.3,0,1)*clamp(d*2.5,.25,1)}}
  c.spd=damp(c.spd,want,want>c.spd?4:7,dt);
  let face=heading;if(!c.goal){if(c.faceCam)face=Math.atan2(cam.position.x-c.x,cam.position.z-c.z);else if(c.faceT)face=Math.atan2(c.faceT.x-c.x,c.faceT.z-c.z);else face=null}
  if(face!=null){const df=wrap(face-c.yaw),mx=(c.spd>.1?4.5:3.2)*dt;c.yaw+=clamp(df*(1-Math.exp(-6*dt)),-mx,mx)}
  c.x+=Math.sin(c.yaw)*c.spd*dt;c.z+=Math.cos(c.yaw)*c.spd*dt;
  const rr=Math.hypot(c.x,c.z);if(rr>api.arena){c.x*=api.arena/rr;c.z*=api.arena/rr}
  c.phase+=c.spd*dt*(7+c.spd*1.3);const amp=clamp(c.spd/1,0,1),run=clamp((c.spd-1.5)/1.5,0,1);
  const breath=Math.sin(t*2+c.ph),sit=p.sit;
  const hop=Math.abs(Math.sin(t*7.5+c.ph))*.14*p.dance+p.hop,bob=Math.abs(Math.sin(c.phase))*.035*amp*(1+run*.6)+hop;
  c.rig.position.set(c.x,c.lift||0,c.z);c.rig.rotation.y=c.yaw+p.spin+Math.sin(t*7.5+c.ph)*.18*p.dance;
  c.hips.position.y=bob-sit*.04;
  c.hips.rotation.set(run*.1+p.hug*.1,0,Math.sin(c.phase)*.07*amp+Math.sin(t*7.5+c.ph)*.08*p.dance);
  const sy=1+breath*.012-p.hug*.03-sit*.05;c.hips.scale.set(1/Math.sqrt(sy),sy,1/Math.sqrt(sy));
  c.head.position.y=.65+breath*.004;
  c.head.rotation.set(p.pitch-.03+p.hug*.1,p.look,p.tilt+Math.sin(t*1.1+c.ph)*.025+Math.sin(t*7.5+c.ph)*.1*p.dance);
  c.legs.forEach((l,i)=>{const sw=Math.sin(c.phase+(i?Math.PI:0))*(.65+.3*run)*amp;l.rotation.x=lerp(sw,-1.3,sit)});
  c.arms.forEach((a,i)=>{const sx=a.userData.side,sw=Math.sin(c.phase+(i?0:Math.PI))*.6*amp;let rx=sw,rz=sx*.14;
    rx=lerp(rx,-1.3+Math.sin(t*9)*.06,p.hug);rz=lerp(rz,-sx*.45,p.hug);
    const wv=sx>0?p.wave:0,jb=sx<0?p.jab:0;if(sx>0){rz=lerp(rz,2.45+Math.sin(t*13)*.3,p.wave);rx=lerp(rx,.7,p.wave)}else{rx=lerp(rx,-1.45-Math.sin(t*18)*.2,p.jab);rz=lerp(rz,.1,p.jab)}
    const fw=Math.max(wv,jb,p.hug*.7);a.position.set(sx*(.27+.16*wv),.25+.12*wv,.12+.27*fw);a.rotation.set(rx,0,rz)});
  c.tail.rotation.y=Math.sin(t*3+c.ph)*.4*(.5+amp)+Math.sin(t*9)*.25*p.happy;c.tail.rotation.x=-p.happy*.25;
  c.ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.z=e.userData.base+s*(p.surp*.12)+Math.sin(t*1.7+i*2)*.03-c.spd*.05*s;e.rotation.x=-p.surp*.22+Math.sin(t*2.3+i)*.03+p.pitch*-.3});
  c.blink-=dt;if(c.blink<=0&&c.blinkT<0){c.blinkT=0;c.blink=rnd(2.2,4.8)}let by=1;if(c.blinkT>=0){c.blinkT+=dt;const u=c.blinkT/.16;by=u<.5?1-u*2*.92:(u<1?.08+(u-.5)*2*.92:1);if(u>=1){c.blinkT=-1;by=1}}
  c.gazeT-=dt;if(c.gazeT<=0){c.gazeT=rnd(1.2,3.4);c.gaze=[rnd(-1,1),rnd(-.6,.6)];if(!c.goal&&!c.faceT&&!c.faceCam&&p.sit<.9||Math.random()<.4)c.T.look=rnd(-.3,.3)}
  const sq=1-p.happy*.5,big=1+p.surp*.3,lid=lerp(c.cfg.lid,1,p.surp);
  c.eyes.forEach(e=>{e.scale.set(big,by*sq*big*lid,big);e.position.set(e.userData.base.x+c.gaze[0]*.008,e.userData.base.y+c.gaze[1]*.006,e.userData.base.z)});
  c.blushM.material.opacity=clamp(c.cfg.blushOp+p.blush*.5+p.happy*.12,0,1);
  c.ao.scale.setScalar(1+sit*.06);c.ao.material.opacity=clamp(1-bob*2,.4,1);
}
// ---------- director ----------
const waits=[];let epoch=0;const CANCEL={};
const until=(f)=>new Promise((res,rej)=>waits.push({f,res,rej,e:epoch}));
const wait=s=>{const end=simT+s;return until(()=>simT>=end)};
const goTo=(c,x,z,speed=1.3,stop=.05)=>{c.follow=null;c.T.sit=0;return new Promise((res,rej)=>{c.goal={x,z,speed,stop,res};waits.push({f:()=>false,res:()=>{},rej,e:epoch,dummy:true})})};
const look=(c,o)=>{c.faceT=o?{get x(){return o.x},get z(){return o.z}}:null;c.faceCam=false};
const lookCam=c=>{c.faceT=null;c.faceCam=true};
const set=(c,o)=>Object.assign(c.T,o);
const heart=(c,n=4,y=.9)=>burst(new T.Vector3(c.x,y,c.z),n,heartTex,{sz:.24,spread:.4});
const spark=(c,n=6,y=.6)=>burst(new T.Vector3(c.x,y,c.z),n,sparkTex,{sz:.16,spread:.8,up:.5,life:.8});
const hopTo=async(c,h=.18)=>{c.P.hop=h};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const calm=c=>{set(c,{sit:0,wave:0,lean:0,tilt:0,pitch:0,happy:0,surp:0,hop:0,dance:0,hug:0,jab:0,look:0});c.follow=null;c.faceCam=false;c.faceT=null};
async function meet(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-2.6,.6,1.6),goTo(b,2.6,.6,1.6)]);look(a,b);look(b,a);await wait(.5);set(a,{wave:1,happy:.8});await wait(1.4);set(a,{wave:0});set(b,{wave:1,happy:.8});spark(b,5);await wait(1.5);set(b,{wave:0});set(a,{tilt:.2});set(b,{tilt:-.2});await wait(.5);
  await Promise.all([goTo(a,-.62,.4,1.3,.04),goTo(b,.62,.4,1.3,.04)]);set(a,{happy:1,tilt:0});set(b,{happy:1,tilt:0});heart(a,3);heart(b,3);await wait(1.2);lookCam(a);lookCam(b);set(a,{sit:1});set(b,{sit:1});await wait(1)}
async function hug(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-1.1,.2,1.5),goTo(b,1.1,.2,1.5)]);look(a,b);look(b,a);set(a,{wave:1});await wait(1);set(a,{wave:0});await Promise.all([goTo(a,-.52,.2,.9,.03),goTo(b,.52,.2,.9,.03)]);set(a,{hug:1,happy:1,tilt:.1});set(b,{hug:1,happy:1,tilt:-.1});for(let i=0;i<4;i++){heart(a,2,1);heart(b,2,1);await wait(.55)}set(a,{hug:0,happy:.6,tilt:0});set(b,{hug:0,happy:.6,tilt:0});await wait(.8)}
async function bump(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-1.2,.3,1.4),goTo(b,1.2,.3,1.4)]);look(a,b);look(b,a);set(a,{tilt:.2});set(b,{tilt:-.2});await wait(.7);await Promise.all([goTo(a,-.55,.3,2.2,.02),goTo(b,.55,.3,2.2,.02)]);set(a,{pitch:.18,hop:.1,happy:1});set(b,{pitch:.18,hop:.1,happy:1});spark(a,10,.7);spark(b,10,.7);await wait(.35);await Promise.all([goTo(a,-1.1,.3,1.4),goTo(b,1.1,.3,1.4)]);set(a,{pitch:0,tilt:0});set(b,{pitch:0,tilt:0});await wait(.4);set(a,{hop:.16});set(b,{hop:.16});await wait(.9)}
async function poke(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-.7,.2,1.5),goTo(b,1.0,.2,1.1)]);look(a,b);look(b,a);set(b,{sit:1,pitch:-.05});await wait(.9);for(let i=0;i<3;i++){set(a,{jab:1,pitch:.1});await wait(.3);set(a,{jab:0,pitch:0});await wait(.35)}set(b,{surp:1,sit:0,hop:.28});b.T.look=-.3;await wait(.25);set(b,{hop:0});await wait(1);set(b,{surp:0,happy:1,tilt:.2});set(a,{happy:1});heart(b,3);await wait(1.4)}
async function chase(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-1.4,.5,1.3),goTo(b,-.2,.5,1.3)]);look(a,b);set(a,{jab:1});await wait(.45);set(a,{jab:0});set(b,{surp:1,hop:.2});await wait(.45);set(b,{surp:0});faceNone(a);const pts=[[-2,-1.5],[0,-3],[2.2,-1.2],[2.2,1.6],[0,2.2],[-2.2,1],[-2,-1.5]];b.followSpeed=3.4;b.followStop=.7;set(b,{happy:.6});a.faceT=null;let done=false,t0=simT;(async()=>{for(const[x,z]of pts){await goTo(a,x,z,3);if(simT-t0>14)break}done=true})().catch(()=>{});b.follow=a;await until(()=>dist(a,b)<.8&&simT-t0>5||simT-t0>16);b.follow=null;a.goal=null;b.goal=null;a.spd*=.3;set(a,{surp:.6,happy:0});set(b,{happy:1});look(a,b);look(b,a);await wait(1.2);set(a,{sit:1,happy:1});set(b,{sit:1,happy:1});spark(a,5);await wait(1.8)}
const faceNone=c=>{c.faceT=null;c.faceCam=false};
async function dance(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-.7,.9,1.5),goTo(b,.7,.9,1.5)]);lookCam(a);lookCam(b);set(a,{happy:1,dance:1});set(b,{happy:1,dance:1});for(let i=0;i<4;i++){heart(i%2?a:b,2);await wait(1.1)}a.T.spin=Math.PI*2;await wait(.9);a.P.spin=0;a.T.spin=0;b.T.spin=-Math.PI*2;await wait(.9);b.P.spin=0;b.T.spin=0;set(a,{dance:0});set(b,{dance:0});spark(a,6);spark(b,6);await wait(.8)}
async function lookcam(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-.65,.8,1.4,.04),goTo(b,.65,.8,1.4,.04)]);lookCam(a);lookCam(b);set(a,{sit:1,happy:.7});set(b,{sit:1,happy:.7});await wait(1.2);set(a,{tilt:.28});await wait(1);set(a,{tilt:0});set(b,{tilt:-.28});await wait(1);set(b,{tilt:0});set(a,{wave:1});set(b,{wave:1});heart(a,2);heart(b,2);await wait(2);set(a,{wave:0});set(b,{wave:0});await wait(1)}
async function idle(){const[a,b]=[G,P];calm(a);calm(b);await Promise.all([goTo(a,-.7,-.4,1.2,.04),goTo(b,.55,-.4,1.2,.04)]);set(a,{sit:1});set(b,{sit:1});look(a,b);look(b,a);await wait(2);lookCam(a);lookCam(b);a.T.tilt=.25;await wait(1.6);a.T.tilt=0;look(b,a);look(a,b);await wait(2.2)}
const SCENES={meet,hug,bump,poke,chase,dance,lookcam,idle};const names=Object.keys(SCENES);let queue=[],last='';
async function runLoop(){for(;;){if(!api.autoplay&&!queue.length){await new Promise(r=>setTimeout(r,150));continue}const n=queue.shift()||pickNext();last=n;const my=epoch;api.cur=n;try{await SCENES[n]();api.done++}catch(e){if(e!==CANCEL&&e!==undefined&&e.message)console.error(e)}if(my!==epoch)continue}}
const pickNext=()=>{let n;do n=names[Math.floor(Math.random()*names.length)];while(n===last);return n};
function trigger(n){queue=[n];epoch++;waits.splice(0).forEach(w=>w.rej(CANCEL));cats.forEach(c=>{c.goal=null;c.follow=null})}
function react(c){const o=cats.find(x=>x!==c);c.T.surp=1;c.P.hop=.25;set(c,{happy:0});spark(c,6,.8);look(o,c);setTimeout(()=>{c.T.surp=0;c.T.happy=1;heart(c,3)},700)}

G=makeCat(goma());P=makeCat(peach());
const wrapCat=c=>({blush:(v=1)=>set(c,{blush:v}),get x(){return c.x},get z(){return c.z},cat:c,
  goTo:(x,z,speed=1.3)=>goTo(c,x,z,speed),place(x,z,yaw=0){c.x=x;c.z=z;c.yaw=yaw;c.spd=0;c.goal=null},
  lookAt:o=>look(c,o&&(o.cat||o)),lookCamera:()=>lookCam(c),lookFree:()=>{c.faceT=null;c.faceCam=false},
  sit:(on=true)=>set(c,{sit:on?1:0}),wave:(on=true)=>set(c,{wave:on?1:0}),happy:(v=1)=>set(c,{happy:v}),tilt:(v=.25)=>set(c,{tilt:v}),
  dance:(on=true)=>set(c,{dance:on?1:0}),hug:(on=true)=>set(c,{hug:on?1:0}),poke:(on=true)=>set(c,{jab:on?1:0}),
  hop:(h=.2)=>{c.P.hop=h},surprise:()=>react(c),hearts:(n=4)=>heart(c,n),sparkles:(n=6)=>spark(c,n),reset:()=>calm(c),
  lift:y=>{c.lift=y},getPosition:()=>new T.Vector3(c.x,0,c.z),eyes:c.eyes,rig:c.rig});
Object.assign(api,{goma:wrapCat(G),peach:wrapCat(P),cats:[G,P],scenes:names,
  step(dt){dt=Math.min(.05,dt);simT+=dt;for(let i=waits.length-1;i>=0;i--){const w=waits[i];if(!w.dummy&&w.f()){waits.splice(i,1);w.res()}}
    cats.forEach(c=>update(c,dt,simT));
    for(const s of pool)if(s.on){s.l+=dt;s.sp.position.addScaledVector(s.v,dt);s.v.multiplyScalar(1-dt*.8);s.sp.material.opacity=clamp(1-s.l/s.max,0,1);if(s.l>=s.max){s.on=false;s.sp.visible=false}}},
  play:n=>trigger(n),stop(){queue=[];epoch++;waits.splice(0).forEach(w=>w.rej(CANCEL));cats.forEach(c=>{c.goal=null;c.follow=null})},wait,until,calm:()=>cats.forEach(calm),midpoint:()=>new T.Vector3((G.x+P.x)/2,.4,(G.z+P.z)/2),
  heart:(x,y,z,n=5)=>burst(new T.Vector3(x,y,z),n,heartTex,{sz:.24,spread:.4}),sparkle:(x,y,z,n=8)=>burst(new T.Vector3(x,y,z),n,sparkTex,{sz:.16,spread:.8,up:.5,life:.8}),
  });Object.defineProperty(api,'time',{get:()=>simT});
cats.forEach(c=>c.rig.traverse(o=>{if(o.isMesh)o.castShadow=castShadows&&!o.userData.noShadow}));
runLoop();return api}
