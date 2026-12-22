// 100번마다 터지는 진주, 보석, 꽃, 네잎클로버와 뛰어가는 양. 바닥과 클로버에 실제로 부딪힌다
import * as T from 'three';
const G=-17, FLOOR=-.34, D=1.32, rnd=(a,b)=>a+Math.random()*(b-a), DEG=180/Math.PI;
const EDGE=[[0,3.08],[6,3.18],[14,3.5],[22,3.56],[30,3.26],[37,2.74],[42,2.36],[45,2.28]];
export function ground(x,y){ // 그 자리의 바닥 높이
  for(const a of [-D,D]) for(const b of [-D,D]) if(Math.abs(x-a)<.95&&Math.abs(y-b)<.95) return 1.2;
  const q=Math.PI/2, f=Math.abs((((Math.atan2(y,x)%q)+q)%q)-q/2)*DEG; let r=EDGE[7][1]; for(let i=1;i<8;i++) if(f<=EDGE[i][0]){const [a,p]=EDGE[i-1],[b,s]=EDGE[i];r=p+(s-p)*(f-a)/(b-a);break}
  return Math.hypot(x,y)<r?.49:FLOOR }
//        조각  개수  크기      튐  공기저항 색
const KINDS=[['pearl',46,.08,.21,.55,.1,['#FBF1EA','#F8CFD8','#E9DDFB','#F6E3C4']],['gem',26,.15,.27,.34,.1,['#F2508E','#3E8CF0','#2EB86A','#FFFFFF','#B36BF0']],['daisy',11,.32,.46,.08,1.5],['pink',9,.30,.44,.08,1.5],['clover',14,.28,.46,.08,1.5]];
export function party({scene,parts,sheep,mats,play}){
  const items=[], groups=KINDS.map(([n,c,a,b,bounce,drag,cols])=>{const ms=parts[n].map(({g,m})=>{const k=new T.InstancedMesh(g,mats[m]||mats.party[m]||m,c);k.castShadow=k.receiveShadow=true;k.frustumCulled=false;k.visible=false;scene.add(k);return k});
    for(let i=0;i<c;i++){ if(cols) for(const k of ms) k.setColorAt(i,new T.Color(cols[i%cols.length])); items.push({ms,i,a,b,bounce,drag,p:new T.Vector3(),v:new T.Vector3(),q:new T.Quaternion(),w:new T.Vector3(),flat:!cols}) } return ms}).flat();
  sheep.visible=false; scene.add(sheep);
  // 뛰는 길: 왼쪽 바깥 → 클로버 가운데 → 오른쪽 위 바깥
  const HOP=[[-7,-5.6,FLOOR],[-2.9,-4.4,FLOOR,1.5,.46],[0,-.1,.75,3.0,.62],[3.1,4.2,FLOOR,2.3,.6],[7.4,6.2,FLOOR,1.6,.5]], hopT=HOP.map((_,i)=>HOP.slice(1,i+1).reduce((s,h)=>s+h[4],0)), END=4.3;
  const m4=new T.Matrix4(), s3=new T.Vector3(), dq=new T.Quaternion(), up=new T.Quaternion(), ax=new T.Vector3(), Z=new T.Vector3(0,0,1); let t=-1, hops=0;
  const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
  return { get on(){return t>=0}, show(v){for(const k of groups) k.visible=v; sheep.visible=v; if(v){m4.makeScale(1e-4,1e-4,1e-4);for(const o of items) for(const k of o.ms){k.setMatrixAt(o.i,m4);k.instanceMatrix.needsUpdate=true} sheep.scale.setScalar(1e-3)}}, // 미리 한 번 그려 첫 이벤트가 멈칫하지 않게
    go(){ play('baa',2.4,0,.94); play('baa',1.1,.2,1.12,.16); if(quiet) return; play('beads',1.0,0,1,.55); t=0; hops=0;
      for(const o of items){const a=rnd(0,6.283),r=rnd(0,1); o.r=rnd(o.a,o.b); o.late=rnd(0,.16); o.p.set(Math.cos(a)*r*1.1,Math.sin(a)*r*1.1,rnd(.9,1.4)); o.v.set(Math.cos(a)*rnd(.6,3.3),Math.sin(a)*rnd(.8,5),rnd(6.5,13)); o.q.setFromAxisAngle(ax.randomDirection(),rnd(0,6)); o.w.randomDirection().multiplyScalar(rnd(3,11)); o.rest=0}
      for(const k of groups) k.visible=true; sheep.visible=true },
    step(dt){ if(t<0) return; t+=dt;
      for(const o of items){ if(t>o.late&&o.rest<8){const {p,v}=o, n=Math.max(1,Math.ceil(dt/.011)), h=dt/n, rr=o.flat?.05:o.r;
          for(let s=0;s<n;s++){ v.z+=G*h; if(o.drag){const k=1-o.drag*h*(v.z<0?1.6:.4); v.multiplyScalar(k)}
            const nx=p.x+v.x*h, ny=p.y+v.y*h, g=ground(nx,ny); if(g>p.z-rr*.4+.12){v.x*=-.4;v.y*=-.4} else {p.x=nx;p.y=ny} p.z+=v.z*h;
            const f=ground(p.x,p.y)+rr; if(p.z<f){p.z=f; if(v.z<-.9) v.z*=-o.bounce; else {v.z=0;o.rest++} v.x*=o.flat?.5:.86; v.y*=o.flat?.5:.86; o.w.multiplyScalar(o.flat?.3:.7); if(o.flat) o.lay=1} }
          const w=o.w.length(); if(w>.05){dq.setFromAxisAngle(ax.copy(o.w).divideScalar(w),w*dt);o.q.premultiply(dq)} if(o.lay){up.setFromUnitVectors(ax.copy(Z).applyQuaternion(o.q),Z).multiply(o.q);o.q.slerp(up,Math.min(1,dt*14))} }
        const life=Math.min(1,Math.max(0,(t-o.late)/.12))*Math.min(1,Math.max(0,(END-t-o.late*2)/.35)); m4.compose(o.p,o.q,s3.setScalar(Math.max(1e-4,o.r*life))); for(const k of o.ms){k.setMatrixAt(o.i,m4);k.instanceMatrix.needsUpdate=true} }
      let i=1; while(i<HOP.length&&t>hopT[i]) i++; if(i<HOP.length){const a=HOP[i-1],b=HOP[i],u=(t-hopT[i-1])/b[4], z=a[2]+(b[2]-a[2])*u+4*b[3]*u*(1-u), sq=Math.max(0,1-Math.min(u,1-u)/.13)*.28;
        if(i>hops){hops=i;play('hop',.5,b[0]/9,1.15);if(i===3)play('baa',.9,.2,1.2)} sheep.position.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,z); sheep.scale.set(.86*(1+sq*.5),.86*(1+sq*.5),.86*(1-sq)); sheep.rotation.set((.5-u)*.35,0,-.12+Math.sin(u*Math.PI)*.12);
        for(const n of ['ear0','ear1']) sheep.parts[n].rotation.y=(n==='ear0'?1:-1)*(u-.35)*1.1; for(const n of ['eye0','eye1']) sheep.parts[n].scale.z=u>.2&&u<.8?.16:1 } else sheep.visible=false;
      if(t>END){t=-1;for(const k of groups) k.visible=false;for(const o of items) o.lay=0} } } }
