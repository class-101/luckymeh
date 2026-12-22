import {party} from './party.js';
import {SETS,CAPS,SQUASH,SLOW,LAYER,MOVE} from './caps.js';
import {Toppings,TABS} from './tops.js';
import {Luck} from './luck.js';
import * as T from 'three';
import {gemFx,melee,caustic,GEM,AZ} from './gem.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
const $=s=>document.querySelector(s), clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
const D=1.32, SLOTS=[[-D,D],[D,D],[-D,-D],[D,-D]], KEYS=['KeyD','KeyF','KeyJ','KeyK'];
const SW={clicky:'또각',tactile:'도각',soft:'보글',pebble:'조약돌',glass:'유리'};
const FEEL={sw:'clicky',press:.15,bounce:.6,vol:.7}; let S={caps:['sheep','jelly','hill','butt'],...FEEL,n:0,bg:'#6F86C9',tops:{},charm:'',f:-1,r:-1};
try{const o=JSON.parse(localStorage.luckymeh||'{}'); for(const k in S) if(typeof o[k]===typeof S[k]) S[k]=o[k]; if(!(S.caps.length===4&&S.caps.every(c=>CAPS[c]))) S.caps=['sheep','jelly','hill','butt']; if(!SETS.some(s=>s.bg===S.bg)) S.bg=SETS[0].bg; if(!SW[S.sw]) S.sw='clicky';}catch{}
const save=()=>{try{localStorage.luckymeh=JSON.stringify(S)}catch{}};

let sel=0, dirtyT=0, more=true, must=true; function dirty(t=900){dirtyT=Math.max(dirtyT,performance.now()+t); more=must=true} // more: 한 장이 오래 걸려도 다음 장은 꼭 그린다

// ---------- 장면 ----------
const mobile=matchMedia('(pointer:coarse)').matches;
const R=new T.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});
let dpr=Math.min(devicePixelRatio,mobile?1.5:2); R.setPixelRatio(dpr);
R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=.92; R.shadowMap.enabled=true; R.shadowMap.type=T.BasicShadowMap; R.shadowMap.autoUpdate=false;
// 아이폰 사파리에서는 하드웨어 그림자 비교가 어긋나 화면 전체가 그늘진다. three의 PCF와 같은 무늬를 직접 계산한다
{ const C=T.ShaderChunk, a='float getShadow( sampler2D shadowMap', i=C.shadowmap_pars_fragment.lastIndexOf(a); if(i<0) throw Error('three 버전이 바뀌어 그림자 코드를 찾지 못했습니다');
  C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.slice(0,i)+`float lmTap(sampler2D m,vec2 uv,vec2 s,float z){vec2 p=uv*s-.5,f=fract(p);ivec2 i=ivec2(floor(p)),h=ivec2(s)-1;
   vec4 d=vec4(texelFetch(m,clamp(i,ivec2(0),h),0).r,texelFetch(m,clamp(i+ivec2(1,0),ivec2(0),h),0).r,texelFetch(m,clamp(i+ivec2(0,1),ivec2(0),h),0).r,texelFetch(m,clamp(i+1,ivec2(0),h),0).r);
   d=step(vec4(z),d);return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y);}
  float lmShadow(sampler2D m,vec2 s,float k,float b,float r,vec4 c){c.xyz/=c.w;c.z+=b;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.;
   float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,q=0.;for(int i=0;i<5;i++){float a=float(i)*2.399963+ph;q+=lmTap(m,c.xy+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/5.)*r/s,s,c.z);}return mix(1.,q*.2,k);}
  `+C.shadowmap_pars_fragment.slice(i); C.lights_fragment_begin=C.lights_fragment_begin.replace('getShadow( directionalShadowMap','lmShadow( directionalShadowMap'); if(!C.lights_fragment_begin.includes('lmShadow')) throw Error('three 버전이 바뀌어 그림자 코드를 찾지 못했습니다') }
const scene=new T.Scene(), cam=new T.PerspectiveCamera(20,1,1,200); cam.up.set(0,0,1);
scene.background=new T.Color('#E3B4BE');
{ // 스튜디오 조명판이 비치는 환경
  const e=new T.Scene(), add=(w,h,p,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.up.set(0,0,1);m.lookAt(0,0,0);e.add(m)};
  e.background=new T.Color('#cfcac8'); add(6,3.5,[7,4,7],'#ffffff',9); add(1.2,7,[-9,-3,4],'#fff3e2',7); add(2,2,[-3,-6,9],'#ffffff',14); add(5,4,[3.4,6.4,8.6],'#ffffff',5); add(1.1,5,[-3.2,6.5,9],'#ffffff',4); add(40,40,[0,0,-6],'#6F86C9',.8);
  const g=new T.PMREMGenerator(R); scene.environment=g.fromScene(e,.02).texture; scene.environmentIntensity=.54;
}
const sun=new T.DirectionalLight('#fff6ea',3.7); sun.castShadow=true; sun.shadow.mapSize.set(mobile?2048:4096,mobile?2048:4096);
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:5,far:45}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=2.4; scene.add(sun,sun.target);
const floor=new T.Mesh(new T.CircleGeometry(70,64),new T.MeshStandardMaterial({color:'#6F86C9',roughness:.95,envMapIntensity:.7})); floor.position.z=-.34; floor.receiveShadow=true; scene.add(floor);
// 투명한 본체가 바닥에 떨구는 그림자: 본체를 빛 방향으로 바닥에 눌러 편다
const cast=[], shade=new T.MeshBasicMaterial({color:'#5F7FBF',side:T.DoubleSide}), castShade=g=>{const m=new T.Mesh(g,shade); m.matrixAutoUpdate=false; m.frustumCulled=false; cast.push(m); scene.add(m)}, FZ=floor.position.z+.004;

const phys=o=>new T.MeshPhysicalMaterial(o), std=o=>new T.MeshStandardMaterial(o);
const plateMap=new T.Texture(); plateMap.colorSpace=T.SRGBColorSpace; plateMap.anisotropy=8;
const plateImg=async()=>{const i=new Image(); i.src=URL.createObjectURL(new Blob([await grab('assets/resin.webp')],{type:'image/webp'})); await i.decode(); plateMap.image=i; plateMap.needsUpdate=true; dirty()};
const MAT={
  base:phys({color:'#F3E6D4',roughness:.28,clearcoat:.7,clearcoatRoughness:.12}),
  resin:phys({color:'#ffffff',roughness:.05,transmission:1,thickness:.3,ior:1.36,attenuationColor:'#9CC486',attenuationDistance:.3,envMapIntensity:1.5,clearcoat:1,clearcoatRoughness:.03,specularIntensity:1}),
  jelly:phys({color:'#F4FBEA',roughness:.03,transmission:1,thickness:.3,ior:1.16,attenuationColor:'#A3D47A',attenuationDistance:.42,clearcoat:1,clearcoatRoughness:.02}),
  air:phys({color:'#ffffff',roughness:0,transparent:true,opacity:.28,clearcoat:1}),
  leaf:std({vertexColors:true,side:T.DoubleSide,roughness:.5}), petal:std({vertexColors:true,side:T.DoubleSide,roughness:.6}),
  plate:std({color:'#ffffff',roughness:.7,envMapIntensity:.5,map:plateMap}), glit:std({color:'#FFF3CC',metalness:.5,roughness:.2,emissive:'#FFE9A8',emissiveIntensity:.35,side:T.DoubleSide}),
  metal:std({color:'#ECE9E4',metalness:1,roughness:.16}), stemr:phys({color:'#4E8E3C',roughness:.2,clearcoat:1}), stem:std({color:'#5E9A45',roughness:.5}), st:std({color:'#6E9A45',roughness:.6}),
  core:std({color:'#D9CDB8',roughness:1}), skin:phys({color:'#EFC4B4',roughness:.85,sheen:.6,sheenColor:'#ffd9cc'}), leg:std({color:'#EFC4B4',roughness:.9}), ear:std({color:'#E79A97',roughness:.9}),
  holo:phys({color:'#FDF7FF',roughness:.04,transmission:1,thickness:.12,ior:1.25,iridescence:1,iridescenceIOR:1.6,iridescenceThicknessMinimum:180,iridescenceThicknessMaximum:520,clearcoat:1,envMapIntensity:1.6}),
  sapph:phys({color:'#ffffff',roughness:.03,transmission:1,thickness:.5,ior:1.4,attenuationColor:'#2F6BE8',attenuationDistance:.32,clearcoat:1,envMapIntensity:1.6}),
  crysh:phys({color:'#FFE6F1',roughness:.02,transmission:.9,thickness:.6,ior:1.5,attenuationColor:'#F47FB2',attenuationDistance:.5,clearcoat:1,envMapIntensity:2.2}),
  dome:phys({color:'#ffffff',roughness:0,transmission:1,thickness:.06,ior:1.35,clearcoat:1,iridescence:.35,iridescenceIOR:1.4,envMapIntensity:3}), airg:phys({color:'#ffffff',roughness:0,transmission:1,thickness:.03,ior:1.2,clearcoat:1,envMapIntensity:2.4}),
  bubble:phys({color:'#ffffff',roughness:0,transparent:true,opacity:.3,clearcoat:1,iridescence:1,iridescenceIOR:1.5,depthWrite:false}), pane:phys({color:'#CFEAFF',roughness:.02,transparent:true,opacity:.42,clearcoat:1,envMapIntensity:1.8}),
  glow:std({color:'#FF5A4A',emissive:'#FF3A2A',emissiveIntensity:1.1,roughness:.4}), mirror:phys({color:'#A9DCF5',metalness:.55,roughness:.06,envMapIntensity:2.4,clearcoat:1}),
  ...Object.fromEntries([['pearl','#FBF1EA'],['pearlp','#F8CFD8'],['pearll','#E9DDFB'],['pearlc','#F6E3C4']].map(([n,color])=>[n,phys({color,roughness:.16,clearcoat:1,clearcoatRoughness:.05,iridescence:.5,iridescenceIOR:1.35})])),
  ...Object.fromEntries([['gempk','#FF4F96'],['gembl','#3E94FF'],['gemgr','#22C06A'],['gemlv','#B287FF'],['gemrd','#F0163C'],['gemcl','#F4F8FF']].map(([n,c])=>[n,melee(c)])),
  ...Object.fromEntries([['glity','#FFD91F'],['glitl','#A5DB2E'],['glitw','#FFFBE0'],['glitp','#FFF2FA'],['glitg','#FFE09A']].map(([n,color])=>[n,std({color,metalness:.55,roughness:.26,envMapIntensity:2,side:T.DoubleSide})])),
  cello:phys({vertexColors:true,side:T.DoubleSide,roughness:.12,transparent:true,opacity:.80,clearcoat:1,iridescence:.6,iridescenceIOR:1.4,envMapIntensity:1.8}),
  gold:std({color:'#F6C766',metalness:1,roughness:.22,envMapIntensity:1.5,emissive:'#8A5512',emissiveIntensity:.32}),
  sugarst:phys({color:'#ffffff',roughness:.45,clearcoat:.4}), silver:std({color:'#F1F3F8',metalness:1,roughness:.16,envMapIntensity:1.7}), candy:phys({vertexColors:true,roughness:.1,clearcoat:1}), resinp:phys({color:'#FF5E94',roughness:.05,clearcoat:1,envMapIntensity:1.6,emissive:'#8A1238',emissiveIntensity:.25}), resing:phys({color:'#37A632',roughness:.05,clearcoat:1,envMapIntensity:1.6,emissive:'#0F4A12',emissiveIntensity:.25}),
  eye:phys({color:'#0B0807',roughness:.05,clearcoat:1}), thread:std({color:'#A8554F',roughness:.9}), hoof:phys({color:'#8A5A52',roughness:.35,clearcoat:.5}), soil:std({color:'#2F3B1A',roughness:1}), pollen:std({color:'#F0B51E',roughness:.8})};

// ---------- 털: 블렌더에서 심은 가닥을 한 올씩 그린다 ----------
const ribbons={}; const ribbon=K=>ribbons[K]??=(()=>{const g=new T.InstancedBufferGeometry(),p=[],ix=[],M=mobile?(K>7?5:K>4?4:3):K;for(let k=0;k<M;k++){const y=Math.round(k*(K-1)/(M-1));p.push(-1,y,0,1,y,0);if(k){const a=2*k;ix.push(a-2,a-1,a,a-1,a+1,a)}}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));g.setIndex(ix);return g})();
const hairs=[]; const SKIP=38, Q0=mobile?.5:1; let hairQ=mobile?.35:1; // 휴대폰은 가닥 절반을 조금 굵게, 마디도 절반만
const HV=`uniform sampler2D tP;uniform vec3 uC;uniform float uR,uTip;varying float vT;varying float vO;varying float vS;varying vec3 vB;varying float vI;
vec3 hp(int k){int i=gl_InstanceID*HK+k;return texelFetch(tP,ivec2(i%2048,i/2048),0).xyz;}
void hair(out vec3 P,out vec3 N,out vec3 B){int k=int(position.y);P=hp(k);vec3 T=normalize(hp(min(k+1,HK-1))-hp(max(k-1,0)));vec3 V=normalize(uC-P);B=normalize(cross(T,V));vec3 O=normalize(hp(HK-1)-hp(0));
 {int q=gl_InstanceID*HK+k;vO=texelFetch(tP,ivec2(q%2048,q/2048),0).w;}vT=float(k)/float(HK-1);vS=position.x;vI=fract(sin(float(gl_InstanceID)*12.9898)*43758.5453);N=normalize(cross(B,T)*.4+O*HO+V*HF);P+=B*position.x*uR*(1.-(1.-uTip)*vT*vT);}
`;
function hairMat(o){
  const u={tP:{value:o.tex},uC:{value:new T.Vector3()},uR:{value:o.r},uTip:{value:o.tip}};
  const vs=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n#define HK ${o.k}\n#define HO ${o.ho}\n#define HF ${o.hf}\n${HV}`).replace('#include <begin_vertex>','vec3 hP,hN,hB;hair(hP,hN,hB);vec3 transformed=hP;')};
  const m=std({color:o.color,roughness:o.rough,side:T.DoubleSide,envMapIntensity:1.25});
  m.onBeforeCompile=s=>{vs(s);
    s.vertexShader=s.vertexShader.replace('vec3 hP,hN,hB;hair(hP,hN,hB);vec3 transformed=hP;','vec3 transformed=hP;vB=normalize(normalMatrix*hB);').replace('#include <beginnormal_vertex>','vec3 hP,hN,hB;hair(hP,hN,hB);vec3 objectNormal=hN;');
    s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>','#include <shadowmap_vertex>\n#if NUM_DIR_LIGHT_SHADOWS>0\nvDirectionalShadowCoord[0].z-=.0034;\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vT;varying float vO;varying float vS;varying vec3 vB;varying float vI;')
     .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(normalize(vNormal)*sqrt(max(0.,1.-vS*vS*.8))+normalize(vB)*vS*.55);vec3 nonPerturbedNormal=normal;')
     .replace('#include <color_fragment>',`#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(${o.root}),vec3(1.),smoothstep(${o.o0},${o.o1},vO)*smoothstep(-.35,${o.ao},vT))*(.95+.08*vI);${o.tipc?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${o.tipc}),smoothstep(.55,1.,vT)*.45*vI);`:''}`)
     .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*${o.glow}*(.35+.65*vT);\n#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'h'+o.k+o.ho+o.root+o.ao+o.tipc+o.glow;
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}); d.onBeforeCompile=vs; d.customProgramCacheKey=()=>'hd'+o.k+o.ho;
  return [m,d,u];
}
const KIND={wool:{color:'#FFF1DC',rough:.85,root:'.36,.27,.20',ao:'.2',o0:'.05',o1:'.8',tip:.6,glow:'.10',w:1.8},fz:{color:'#FFE3D8',rough:1,root:'.98,.94,.92',ao:'.2',o0:'-1.',o1:'.2',tip:.6,glow:'.24',w:2.2,ho:'.7',hf:'.6'},
 g0:{color:'#5F8F35'},g1:{color:'#7DA845'},g2:{color:'#456F2A'},g3:{color:'#A3BE63'}};
const inv=new T.Matrix4(), v3=new T.Vector3();
function hairMesh(d){
  const soft={cot:{rough:.9,root:'.62,.55,.62',ao:'.1',o0:'.0',o1:'.75',tip:.6,glow:'.20',w:2},vel:{rough:.9,root:'.6,.54,.62',ao:'.1',o0:'-.2',o1:'.7',tip:.7,glow:'.16',w:2},man:{rough:.6,root:'.5,.42,.4',ao:'.2',o0:'.05',o1:'.8',tip:.6,glow:'.12',w:2},fur:{rough:.75,root:'.55,.36,.42',ao:'.2',o0:'.05',o1:'.8',tip:.5,glow:'.14',w:2}}[d.mat.replace(/\d+$/,'')];
  const kd=KIND[d.mat]||(soft&&{...soft,color:new T.Color().setRGB(...d.col)})||KIND.fz, o={rough:.5,ho:'.8',hf:'0.',o0:'.12',o1:'.72',root:'.16,.2,.1',ao:'.5',tip:.06,glow:'.05',w:1,tipc:d.mat[0]==='g'?'.62,.78,.25':'',...kd,k:d.k,tex:d.tex,r:d.r*(kd.w||1)};
  const [m,dm,u]=hairMat(o), g=ribbon(d.k).clone(); g.instanceCount=d.n; const me=new T.Mesh(g,m); me.customDepthMaterial=dm; me.castShadow=d.mat!=='fz'&&d.mat!=='ef'; me.receiveShadow=me.castShadow; me.frustumCulled=false; me.userData={n:d.n,have:d.have,r:o.r,u,g};
  const eye=c=>{u.uC.value.copy(v3.setFromMatrixPosition(c.matrixWorld)).applyMatrix4(inv.copy(me.matrixWorld).invert())};
  me.onBeforeRender=(r,s,c)=>{g.instanceCount=r.getRenderTarget()?0:me.userData.cnt;eye(c);m.uniformsNeedUpdate=true}; me.onBeforeShadow=(r,ob,c,sc)=>{g.instanceCount=mobile?me.userData.cnt*.4|0:me.userData.cnt;eye(sc);dm.uniformsNeedUpdate=true};
  setQ(me); hairs.push(me); return me;
}
function setQ(me){const q=hairQ,d=me.userData;d.g.instanceCount=d.cnt=Math.min(d.have,Math.ceil(d.n*q));d.u.uR.value=d.r/Math.sqrt(q)*(q<1?1.05:1)}

// ---------- 모델 불러오기 ----------
const VER=new URL(import.meta.url).search, grab=async(u,left=5)=>{try{const r=await fetch(u+VER); if(!r.ok) throw Error(r.status); return await r.arrayBuffer()}catch(e){if(!left) throw e; await new Promise(r=>setTimeout(r,200*(6-left))); return grab(u,left-1)}}; // 연결이 끊기면 다시 받는다
const man={}, src={}, spare={}, jobs={}, gl=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/draco/gltf/').setWorkerLimit(mobile?2:4).preload());
let live=0; const line=[], turn=async f=>{ if(live>=4) await new Promise(r=>line.push(r)); live++; try{return await f()} finally{live--; line.shift()?.()} }; // 연결이 몰리면 실패해서 한 번에 4개까지만
// 털 풀기: 앞 두 점으로 내다본 자리와의 차이만 들어 있다(pack.py 의 hair 와 짝)
function unhair(b,p,n,k,f,from){ const c=n*k*4, a=new Int32Array(n*k*4);
  for(let q=0,i=p;q<4;q++) for(let j=0;j<k;j++) for(let s=0;s<n;s++,i++){ const z=b[i]|b[i+c]<<8, e=(z>>1)^-(z&1), o=(s*k+j)*4+q;
    a[o]=j? (q<3&&j>1? e+2*a[o-4]-a[o-8] : e+a[o-4]) : e+(s?a[o-k*4]:0) }
  for(let i=0,o=from*k*4;i<c;i++) f[o+i]=(i&3)===3?a[i]*520/32767:a[i]*16*2.2/32767; return p+2*c }
// 화면용과 투명 비침용 재질을 모두 미리 준비해 끼우는 순간 멈칫하지 않게 한다
const rtw=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}), warm=async o=>{ await R.compileAsync(o,cam,scene); R.setRenderTarget(rtw); const p=R.compileAsync(o,cam,scene); R.setRenderTarget(null); await p };
const ensure=n=>jobs[n]??=(async()=>{ // 끼울 캡만 받고, 한 번 받은 것은 다시 쓴다
  const [j,g]=await Promise.all([turn(()=>grab(`assets/${n}.json`)).then(b=>JSON.parse(new TextDecoder().decode(b))),turn(()=>grab(`assets/${n}.glb`)).then(b=>gl.parseAsync(b,''))]), H=j.strands.length?await Promise.all((mobile?['hair']:['hair','more']).map(e=>turn(()=>grab(`assets/${n}.${e}`)).then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()).then(b=>new Uint8Array(b)))):[]; man[n]=j;
  const at=[0,0]; for(const s of j.strands){ const lo=Math.ceil(s.n/2), have=mobile?lo:s.n, h=Math.ceil(have*s.k/2048), f=new Float32Array(2048*h*4);
    H.forEach((b,i)=>{at[i]=unhair(b,at[i],i?s.n-lo:lo,s.k,f,i?lo:0)}); s.have=have;
    s.tex=new T.DataTexture(f,2048,h,T.RGBAFormat,T.FloatType);s.tex.needsUpdate=true}
  src[n]=g.scene;
  if(n==='body') g.scene.traverse(o=>{if(o.isMesh&&(o.name+o.parent.name).includes('plate')){const p=o.geometry.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/8.4+.5;u[i*2+1]=p.getY(i)/8.4+.5}o.geometry.setAttribute('uv',new T.BufferAttribute(u,2))}});
  else {spare[n]=build(n); await warm(spare[n])}
})().catch(e=>{delete jobs[n]; throw e});
await Promise.all([turn(plateImg),...['body',...new Set(S.caps)].map(ensure)]).catch(e=>{const l=$('#load'); l.innerHTML='<button>파일을 받지 못했어요. 눌러서 다시 열기</button>'; l.firstChild.onclick=()=>location.reload(); throw e});
function build(n){
  const G=new T.Group(), top=new T.Group(), parts={}; G.add(top); top.position.z=.42;
  const slot=p=>{ if(p==='main') return null; if(!parts[p]){const v=man[n].pivots[p],q=new T.Group(); q.position.set(v[0],v[1],v[2]-.42); q.userData.o=v; top.add(q); parts[p]=q} return parts[p] };
  const put=(me,name)=>{const [p,m]=name.includes('__')?name.split('__'):['main',name], q=slot(p);
    if(n==='body'||(p==='main'&&m.startsWith('base'))) G.add(me); else if(q){const v=q.userData.o; me.position.set(-v[0],-v[1],-v[2]); q.add(me)} else {me.position.set(0,0,-.42); top.add(me)}};
  src[n].traverse(o=>{ if(!o.isMesh) return; const nm=(o.name.includes('__')?o.name:o.parent.name).replace(/\.\d+$/,''), mt=nm.split('__')[1], me=new T.Mesh(o.geometry,GEM[mt]?gemFx(o.geometry,GEM[mt]):mt==='caus'?caustic(n):MAT[mt]||o.material);
    if(mt==='resin') castShade(me.geometry);
    me.castShadow=!['jelly','air','resin','glit','dome','airg','bubble','caus','glow','pane','cello'].includes(mt)&&!(n==='palace'&&mt[0]==='g'&&mt[1]==='l'); me.receiveShadow=!['jelly','air','dome','airg','bubble'].includes(mt); put(me,nm)});
  if(mobile&&n!=='body'){const L=[]; G.traverse(o=>o.isMesh&&L.push(o)); if(!L.some(o=>o.material.transmission>0)) for(const o of L) o.onBeforeRender=r=>o.geometry.setDrawRange(0,r.getRenderTarget()&&pol>SKIP?0:Infinity)} // 위에서 볼 때 캡은 투명한 몸체에 가려지지 않는다
  for(const s of man[n].strands) put(hairMesh(s),s.name);
  return Object.assign(G,{top,parts,cap:n});
}
const body=build('body'); scene.add(body);
const ring=new T.Mesh(new T.TorusGeometry(1.62,.035,8,4),std({color:'#fff',emissive:'#fff',emissiveIntensity:.8})); ring.rotation.z=Math.PI/4; ring.position.z=.53; ring.visible=false; scene.add(ring);
let tops=null, luck=null; const keys=SLOTS.map(([x,y],i)=>{const hit=new T.Mesh(new T.BoxGeometry(2.35,2.35,1.5)); hit.position.set(x,y,.95); hit.updateMatrixWorld(); hit.userData.i=i;
  const k={i,x,y,hit,z:0,v:0,s:0,sv:0,down:0,act:0,on:false,wag:0,th:0,w:0,goal:0,swap:null,lag:[]}; mount(k,S.caps[i]); return k});
function mount(k,n){ if(k.o){scene.remove(k.o);k.o.traverse(m=>{const j=hairs.indexOf(m);if(j>=0){hairs.splice(j,1);m.material.dispose();m.geometry.dispose()}})} k.o=spare[n]||build(n); delete spare[n]; k.o.position.set(k.x,k.y,.27); scene.add(k.o); k.cap=n; tops?.bind(k); k.lag=Object.keys(k.o.parts).map(()=>0); dirty() }

// ---------- 소리 ----------
const LIM=3; // 셰이퍼 입력 폭. 앞 게인을 1/LIM로 줄여 넣는다
const AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}), out=AC.createGain(), buf={}, limit=c=>new WaveShaperNode(c,{curve:Float32Array.from({length:4097},(_,i)=>{const x=(i/2048-1)*LIM,a=Math.abs(x);return a<.7?x:Math.sign(x)*(.7+.28*Math.tanh((a-.7)/.28))})}); out.connect(limit(AC)).connect(AC.destination); // 크게+묵직하게에서 찢어지지 않게
try{navigator.audioSession.type='playback'}catch{}
const load=async n=>{try{const b=await AC.decodeAudioData(await grab(`sounds/${n}.mp3`)),d=b.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.02)i++;b.t0=Math.max(0,i/b.sampleRate-.001);buf[n]=b}catch(e){console.warn('소리 없음',n)}};
const names=['pop','snap','baa','squish','rustle','thump','beads','hop','pearl','puff','chime','cloth','tick','water']; for(const s in SW) names.push(`${s}_down_1`,`${s}_down_2`,`${s}_down_3`,`${s}_up_1`,`${s}_up_2`);
{const q=[...names.filter(n=>n.startsWith(S.sw)),...names.filter(n=>!n.startsWith(S.sw))]; for(let i=0;i<4;i++) (async()=>{while(q.length) await load(q.shift())})()} // 고른 스위치부터, 한 번에 4개씩
for(const n of ['pointerup','keydown']) addEventListener(n,()=>AC.state!=='running'&&AC.resume(),true); // 터치는 손을 뗄 때 소리가 풀린다
function play(n,g=1,pan=0,rate=1,wait=0){const b=buf[n]; if(!b||AC.state!=='running'||!S.vol) return; const s=AC.createBufferSource(),a=AC.createGain(),p=AC.createStereoPanner(); s.buffer=b; s.playbackRate.value=rate*(1+(Math.random()-.5)*.06); a.gain.value=g*S.vol*S.vol*1.5/LIM; p.pan.value=pan; s.connect(a).connect(p).connect(out); s.start(wait&&AC.currentTime+wait,b.t0)}
// 키압: 묵직할수록 낮고 두껍게. 되튐: 탱글할수록 높고 또렷하게, 느릴수록 늦고 둔하게
const downSnd=(c,p)=>{play(pick(S.sw+'_down_',3),.85+.35*S.press,p,1.08-.42*S.press); if(S.press>.2) play('thump',(S.press-.2)*1.1,p,1.05-.4*S.press); play(LAYER[c],.45,p,1.06-.3*S.press)};
const upSnd=p=>play(pick(S.sw+'_up_',2),.25+.5*S.bounce,p,.78+.5*S.bounce,Math.max(0,.6-S.bounce)*.16);
const pick=(a,n)=>a+(1+Math.random()*n|0);

// ---------- 누르기 ----------
function press(k,at=performance.now()){ AC.state!=='running'&&AC.resume(); k.down++; if(k.down>1) return; k.t0=at; k.on=false; k.wait=S.press*130; if(k.wait<10) fire(k); if(open==='caps'){sel=k.i;mark()} dirty() }
function fire(k){ k.on=true; k.wag=performance.now(); if(k.goal-k.th<15) k.goal+=2*Math.PI; k.w+=4; const p=k.x>0?.35:-.35; downSnd(k.cap,p); try{navigator.vibrate?.(8)}catch{} if(k.demo) return; S.n++; $('#n').textContent=S.n.toLocaleString(); if(S.n%100===0) celebrate(); tops?.sound(k,p); luck?.hit(k) }
function release(k,at=performance.now()){ if(!k.down) return; k.down--; if(k.down) return; if(!k.on&&at-k.t0>=k.wait) fire(k); const p=k.x>0?.35:-.35; if(k.on){upSnd(p); save()} else play('thump',.25,p,1.3); k.on=false; dirty(2500) }
// ---------- 100번마다 ----------
let fest=null; const festMat=phys({color:'#fff',roughness:.16,clearcoat:1,clearcoatRoughness:.05,iridescence:.5,iridescenceIOR:1.35}), gemMat=phys({color:'#fff',roughness:.04,metalness:.25,clearcoat:1,envMapIntensity:3,flatShading:true});
const makeFest=async()=>{ await nap(1500); await ensure('sheep'); const g=(await gl.parseAsync(await grab('assets/bits.glb'),'')).scene, parts={}; g.traverse(o=>{if(!o.isMesh) return; const [p,m]=(o.name.includes('__')?o.name:o.parent.name).split('__'); (parts[p]??=[]).push({g:o.geometry,m:m.replace(/\.?\d+$/,'')})});
  const sheep=build('sheep'); sheep.children.forEach(c=>{if(c!==sheep.top) c.visible=false}); const p=party({scene,parts,sheep,mats:{...MAT,pearl:festMat,gempk:gemMat},play}); p.show(true); await R.compileAsync(scene,cam); fest=p; dirty(200); setTimeout(()=>{if(!p.on) p.show(false)},400)}; setTimeout(()=>makeFest().catch(e=>console.warn('이벤트 준비 실패',e))); // 첫 화면이 뜬 뒤에 받는다
function celebrate(){ if(!fest) return play('baa',2.4); fest.go(); wide(8.5); const n=$('#n'); n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit'); setTimeout(()=>n.classList.remove('hit'),950) }
const wide=r=>{const c=sun.shadow.camera; if(c.right===r) return; Object.assign(c,{left:-r,right:r,top:r,bottom:-r}); c.updateProjectionMatrix()};

// 설정을 만지는 동안 첫 캡이 실제로 눌리며 들려준다. 횟수는 세지 않고, 바쁠 때 온 변경은 끝난 뒤 한 번 더
let busy=false, again=false; const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function demo(){ if(busy){again=true;return} const k=keys[0]; if(k.down) return; busy=true;
  if(AC.state!=='running') await Promise.race([AC.resume(),nap(300)]);
  do{ again=false; k.demo=true; k.down=1; k.on=false; k.t0=performance.now(); k.wait=S.press*130; dirty(2500);
    await nap(k.wait); if(!k.on) fire(k); await nap(85); release(k); k.demo=false; await nap(70+Math.max(0,.6-S.bounce)*160) } while(again); busy=false }
const ray=new T.Raycaster(), ptr=new Map(), el=$('#c'); let az=0, pol=60, vaz=0, vpol=0;
el.addEventListener('pointerdown',e=>{ e.preventDefault(); if(luck?.on) return; el.setPointerCapture(e.pointerId); ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);
  if(open==='tops'&&tops){ if(tops.down(keys[sel],ray.ray)){ptr.set(e.pointerId,{t:1}); return} const h=ray.intersectObjects(keys.map(k=>k.hit))[0]; if(h&&h.object.userData.i!==sel){sel=h.object.userData.i; tops.tip(); dirty()} else ptr.set(e.pointerId,{x:e.clientX,y:e.clientY}); return }
  const h=ray.intersectObjects(keys.map(k=>k.hit))[0]; if(h){const k=keys[h.object.userData.i]; ptr.set(e.pointerId,{k}); press(k,e.timeStamp)} else ptr.set(e.pointerId,{x:e.clientX,y:e.clientY}) });
el.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId); if(!p||p.k) return; if(p.t){ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam); tops.move(keys[sel],ray.ray); return} vaz=-(e.clientX-p.x)*.32; vpol=(e.clientY-p.y)*.22; az+=vaz; pol=clamp(pol+vpol,16,86); p.x=e.clientX; p.y=e.clientY; dirty()});
const up=e=>{const p=ptr.get(e.pointerId); if(p?.k) release(p.k,e.timeStamp); if(p?.t) tops.up(); ptr.delete(e.pointerId)}; el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{const i=KEYS.indexOf(e.code); if(i>=0&&!luck?.on&&!$('#shot').open&&!e.repeat&&!e.metaKey&&!e.ctrlKey){ptr.set(e.code,1); press(keys[i])}}); addEventListener('keyup',e=>{const i=KEYS.indexOf(e.code); if(i>=0&&ptr.delete(e.code)) release(keys[i])});
addEventListener('blur',()=>{ptr.clear(); keys.forEach(k=>{k.down=k.down?1:0; release(k)})});
for(const n of ['touchstart','touchmove','gesturestart','contextmenu','dblclick']) el.addEventListener(n,e=>e.preventDefault(),{passive:false}); document.addEventListener('gesturestart',e=>e.preventDefault()); // 두 손가락 확대 막기

// ---------- 메뉴 ----------
let open=null;
const mark=()=>{ring.visible=open==='caps'; ring.position.x=keys[sel].x; ring.position.y=keys[sel].y; document.querySelectorAll('#caps .g button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===keys[sel].cap)); dirty()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{open=open===b.dataset.p?null:b.dataset.p; for(const x of document.querySelectorAll('nav button')){x.setAttribute('aria-expanded',x.dataset.p===open);$('#'+x.dataset.p).hidden=x.dataset.p!==open} document.body.classList.toggle('open',!!open); document.body.classList.toggle('deco',open==='tops'); tops?.shown(open==='tops'); mark(); layout()});
let tab=Math.max(0,SETS.findIndex(s=>s.caps[S.caps[0]]));
const paint=()=>{const f=new T.Color(S.bg); floor.material.color.copy(f); shade.color.copy(f).multiplyScalar(.80); $('#load').style.background=document.documentElement.style.background=document.body.style.background=$('meta[name=theme-color]').content=SETS.find(s=>s.bg===S.bg).top; dirty()};
const shelf=()=>{ $('#sets').innerHTML=SETS.map((s,i)=>`<button role="tab" data-i="${i}" aria-selected="${i===tab}">${s.n}</button>`).join('');
  $('#caps .g').innerHTML=Object.entries(SETS[tab].caps).map(([c,n])=>`<button data-c="${c}"><img src="thumbs/${c}.webp" alt="" draggable="false">${n}</button>`).join('') };
async function wear(k,c){ if(k.want===c||(!k.want&&k.cap===c)) return; k.want=c; const b=document.querySelector(`#caps [data-c="${c}"]`); b?.setAttribute('aria-busy','true');
  try{await ensure(c)}catch{ if(k.want===c) k.want=null; $('#tip').textContent='캡을 받지 못했어요. 연결을 확인하고 다시 눌러주세요'; b?.removeAttribute('aria-busy'); return }
  b?.removeAttribute('aria-busy'); while(k.swap) await nap(60); if(k.want!==c) return; k.want=null; k.swap={t:performance.now(),c}; play('pop',.8,k.x>0?.35:-.35); dirty(1500) }
const tint=()=>{const s=SETS.find(s=>S.caps.filter(c=>s.caps[c]).length>2); if(s&&s.bg!==S.bg){S.bg=s.bg; save(); paint()}}; // 한 세트가 세 개 넘게 모이면 바닥 색도 바뀐다
$('#sets').onclick=e=>{const b=e.target.closest('button'); if(!b) return; tab=+b.dataset.i; shelf(); mark()};
$('#caps .g').onclick=e=>{const b=e.target.closest('button'); if(b) wear(keys[sel],b.dataset.c)};
$('#all').onclick=()=>Object.keys(SETS[tab].caps).forEach((c,i)=>setTimeout(()=>wear(keys[i],c),i*110)); shelf(); paint();
$('#sw').innerHTML=Object.entries(SW).map(([c,n])=>`<button role="radio" data-s="${c}" aria-checked="${c===S.sw}">${n}</button>`).join('');
$('#sw').onclick=e=>{const b=e.target.closest('button'); if(!b) return; S.sw=b.dataset.s; feel(); save(); demo()};
const feel=()=>{for(const x of $('#sw').children) x.setAttribute('aria-checked',x.dataset.s===S.sw); for(const n of ['press','bounce','vol']) $('#'+n).value=S[n]};
for(const n of ['press','bounce','vol']){const i=$('#'+n); i.oninput=()=>{S[n]=+i.value; feel(); save(); demo()}; i.onpointerdown=()=>demo()}
$('#reset').onclick=e=>{const b=e.currentTarget; b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin'); Object.assign(S,FEEL); feel(); save(); demo()}; feel(); // 캡과 누른 횟수는 그대로 둔다
$('#n').textContent=S.n.toLocaleString();

const foc=new T.Vector3(0,0,.85); let vh=0, zo=0, ho=0; function layout(){R.setSize(innerWidth,innerHeight,false); cam.aspect=innerWidth/innerHeight; dirty()} addEventListener('resize',layout);
function aim(dt,W=innerWidth,V=innerHeight){ const hw=open==='tops'&&tops?.whole?1:0; ho+=(hw-ho)*Math.min(1,dt*7); if(Math.abs(hw-ho)>.002) dirty(100); // 참을 고를 때는 고리 아래까지
  const ui=open||luck?.on?$('#ui').offsetHeight:58; vh+=(ui-vh)*Math.min(1,dt*9); if(Math.abs(ui-vh)>.5) dirty(100);
  const H=V-vh-40, th=Math.tan(cam.fov*Math.PI/360), a=az*Math.PI/180, p=pol*Math.PI/180, need=Math.max(lerp(9.1+ho*1.6,3.5,zo)/2/th*(V/H),lerp(8.2,3.1,zo)/2/th/cam.aspect), t=new T.Vector3(0,-.45-ho*.75,.25), t0=new T.Vector3(0,-.45,.25), z1=open==='tops'&&!tops?.whole?1:0; zo+=(z1-zo)*Math.min(1,dt*7); if(Math.abs(z1-zo)>.002) dirty(100); foc.lerp(new T.Vector3(keys[sel].x,keys[sel].y-.05,.85),Math.min(1,dt*9)); t.lerp(foc,zo);
  cam.position.set(t.x+need*Math.sin(a)*Math.cos(p),t.y-need*Math.cos(a)*Math.cos(p),t.z+need*Math.sin(p)); cam.lookAt(t); cam.setViewOffset(W,V,0,(vh-40)/2,W,V);
  const l=new T.Vector3(-4.6,-8,17).applyAxisAngle(new T.Vector3(0,0,1),a); sun.position.copy(l).add(t0); {const a=l.x/l.z,b=l.y/l.z; for(const m of cast){m.matrix.set(1,0,-a,a*FZ, 0,1,-b,b*FZ, 0,0,0,FZ, 0,0,0,1); m.matrixWorldNeedsUpdate=true}} sun.target.position.copy(t0); scene.environmentRotation.z=a; AZ.value=a }

// ---------- 매 프레임 ----------
// 움직임이 멎으면 같은 그림을 다시 그리지 않는다(휴대폰이 뜨거워지면 스스로 느려진다)
let pose=[], drew=false; const moved=()=>{ const a=[...cam.position]; for(const k of keys){ const o=k.o; a.push(o.position.z,o.scale.x,...o.top.scale,...k.lag); for(const n in o.parts){const g=o.parts[n]; a.push(...g.position,...g.scale,g.quaternion.x,g.quaternion.y,g.quaternion.z,g.quaternion.w,+g.visible)} }
  const m=a.length!==pose.length||a.some((v,i)=>Math.abs(v-pose[i])>.0015); if(m) pose=a; return m };
let last=performance.now(), slow=0, frames=0, half=false, fN=0, fT=0; /* half: 가장 낮춘 화질로도 벅차면 들쭉날쭉한 대신 초당 30장으로 고르게 */ const ease=x=>1-(1-x)**3;
function tick(now){ requestAnimationFrame(tick); if(half&&now-last<28) return; const raw=now-last, dt=Math.min(.033,raw/1000); last=now;
  if(now>dirtyT&&!more&&!keys.some(k=>k.down)&&!fest?.on){ if(half&&now>dirtyT+4000){half=false;slow=16;frames=21} return } more=false;
  if(![...ptr.values()].some(p=>p.x!==undefined)){az+=vaz;vaz*=.93;pol=clamp(pol+vpol,16,86);vpol*=.9; if(Math.abs(vaz)>.02) dirty(100)} else {vaz*=.8;vpol*=.8}
  const K=lerp(130,620,S.bounce), C=lerp(24,13,S.bounce);
  for(const k of keys){ if(k.down&&!k.on&&now-k.t0>=k.wait) fire(k); const tgt=k.down?(k.on?1:.42):0, sk=SLOW[k.cap]||1;
    for(let h=0;h<4;h++){const d=dt/4, kk=k.down?1500:K*1.3, cc=k.down?60:C*1.5; k.v+=((tgt-k.z)*kk-k.v*cc)*d; k.z+=k.v*d; k.sv+=((tgt-k.s)*(k.down?900:K*sk)-k.sv*(k.down?34:C*Math.sqrt(sk)*(sk<1?1.5:1)))*d; k.s+=k.sv*d}
    k.z=clamp(k.z,-.12,1.05); const o=k.o,q=SQUASH[k.cap],s=k.s; let lift=0,sc=1;
    if(k.swap){const t=now-k.swap.t; if(!k.swap.done){const e=clamp(t/200,0,1);lift=e*e*2.6;sc=1-e*e*.9; if(t>200){mount(k,k.swap.c);S.caps[k.i]=k.swap.c;k.swap.done=1;save();mark();tint();continue}} else {const e=clamp((t-200)/210,0,1);lift=(1-e*e)*2.6;sc=ease(e); if(e===1){k.swap=null;play('snap',1);k.sv=9}} }
    k.o.position.z=.27-.23*k.z+lift; k.o.scale.setScalar(Math.max(.01,sc)); o.top.scale.set(1+q*.42*s,1+q*.42*s,1-q*s);
    if(k.goal){k.w+=((k.goal-k.th)*17-k.w*7.6)*dt; k.th+=k.w*dt; dirtyT=Math.max(dirtyT,now+100); if(Math.abs(k.goal-k.th)<.002&&Math.abs(k.w)<.01) k.goal=k.th=k.w=0} // 연달아 누르면 회전이 이어지며 빨라진다
    let j=0; for(const n in o.parts){const g=o.parts[n], L=k.lag, r=4+((j*7)%5)*2.2; L[j]+=(s-L[j])*Math.min(1,dt*(k.down?26:r)); const l=L[j++];
      const [,p,num]=n.match(/^([a-z]+)(\d*)$/); MOVE[p]?.({g,o:g.userData.o,s,l,t:(now-k.wag)/1000,a:k.th,i:+num,v:k.v,h:.42}); } }
  if(fest?.on){fest.step(dt); if(!fest.on) wide(6)}
  if(tops?.step(now,dt)) dirty(60);
  aim(dt); if(luck?.step(dt)) dirty(80); const was=drew; drew=moved()||must||!!fest?.on; must=false; if(drew){R.shadowMap.needsUpdate=true; R.render(scene,cam)}
  if(was&&drew&&raw<200&&++frames>20){slow=slow*.95+Math.min(raw,45)*.05; /* 한 번 멈칫한 것으로는 화질을 낮추지 않는다 */ fN++;fT+=raw; if(frames>50&&slow>24&&hairQ<=.25) half=true; if(frames>(mobile?50:70)&&slow>(mobile?20:24)&&hairQ>.25){hairQ*=.7;const d=dpr>1.5?1.5:mobile?1.25:dpr; if(d<dpr){dpr=d;R.setPixelRatio(d);layout()}hairs.forEach(setQ);frames=21;slow=16}}
}
layout(); aim(1); vh=58; $('#load').classList.add('off'); try{sessionStorage.removeItem('lm')}catch{} requestAnimationFrame(tick); dirty(1500);
if(mobile) R.transmissionResolutionScale=.6;
tops=new Toppings({scene,man,keys,S,MAT,save,play,dirty,tipEl:$('#tip2'),body:body,parse:async()=>(await gl.parseAsync(await grab('assets/tops.glb'),'')).scene}); tops.ui($('#tops'),()=>sel);
luck=new Luck({warm:o=>R.compileAsync(o,cam,scene),scene,cam,S,save,play,dirty,keys,wear,gold:MAT.gold,tops,busy:()=>fest?.on,bar:()=>vh,snap:()=>snap(),shut:()=>document.querySelector('nav [aria-expanded=true]')?.click()});
// 주소 끝에 #fps 를 붙이면 5초마다 속도를 적는다. '계산'은 늘 같은 셈에 걸린 시간이라, 이것도 함께 늘면 휴대폰이 스스로 느려진 것이다
if(location.hash==='#fps'){ const b=document.createElement('pre'), L=[]; b.id='fps'; b.style.cssText='position:fixed;left:12px;top:112px;z-index:9;margin:0;font:11px/1.45 ui-monospace,monospace;color:#fff;pointer-events:none;text-shadow:0 0 3px #0008'; document.body.append(b);
  setInterval(()=>{ if(fN<10) return; let x=0, c=1e9; for(let n=0;n<3;n++){const t=performance.now(); for(let i=0;i<1e7;i++) x+=Math.sqrt(i+n); c=Math.min(c,performance.now()-t)} L.push(`${performance.now()/1000|0}초 ${Math.round(1000*fN/fT)}장 계산${x?c|0:0} ${dpr}${half?' 고르게':''} ${S.caps.map(c=>CAPS[c].split(' ').pop()).join('·')}`); b.textContent=L.slice(-12).join('\n'); fN=fT=0 },5000) }
// ---------- 이미지 저장: 지금 꾸민 모습(운세가 펴져 있으면 운세)을 인스타 4:5 사진으로 ----------
let pic=null, snapping=false; const shot=$('#shot');
function photo(w=1080,h=1350){ // 화면과 같은 장면을 사진 크기로 한 장 그리고 바로 되돌린다
  const was={vh,zo,ho,hairQ,r:ring.visible,t:R.transmissionResolutionScale}, c=document.createElement('canvas'), x=c.getContext('2d'); c.width=w; c.height=h;
  try{ R.setPixelRatio(1); R.setSize(w,h,false); R.transmissionResolutionScale=1; cam.aspect=w/h; vh=40; zo=0; ho=S.charm&&!luck.on?1:0; ring.visible=false; hairQ=Q0; hairs.forEach(setQ); aim(0,w,h); if(luck.on) luck.pose(); R.shadowMap.needsUpdate=true; R.render(scene,cam); x.drawImage(R.domElement,0,0) }
  finally{ ({vh,zo,ho,hairQ}=was); ring.visible=was.r; R.transmissionResolutionScale=was.t; hairs.forEach(setQ); R.setPixelRatio(dpr); layout(); aim(0); R.shadowMap.needsUpdate=true; R.render(scene,cam) }
  const g=x.createRadialGradient(w*.45,h*.42,h*.38,w*.45,h*.42,h*.8); g.addColorStop(0,'rgba(20,24,60,0)'); g.addColorStop(1,'rgba(20,24,60,.22)'); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.fillStyle='#fff'; x.font='800 50px SUITE,"Apple SD Gothic Neo",sans-serif'; x.fillText('럭키메에',54,92); return c }
async function snap(){ if(snapping||shot.open) return; snapping=true; try{ while(luck.on&&luck.t<2.4) await nap(50); // 종이가 다 펴진 뒤에 찍는다
  const name=luck.on?'luckymeh-fortune.jpg':'luckymeh.jpg', b=await new Promise((r,j)=>photo().toBlob(b=>b?r(b):j(Error('사진을 만들지 못했습니다')),'image/jpeg',.94)); pic=new File([b],name,{type:b.type});
  const i=shot.querySelector('img'); URL.revokeObjectURL(i.src); i.src=URL.createObjectURL(pic); await i.decode(); shot.querySelector('p').textContent=mobile?(luck.on?'글자 없는 곳을':'사진을')+' 길게 눌러도 저장돼요':''; shot.showModal(); shot.focus(); play('snap',.7) } finally{snapping=false} }
$('#save').onclick=()=>snap();
shot.onclick=async e=>{ const a=e.target.closest('button')?.dataset.a; if(a==='close') shot.close(); if(a!=='down') return;
  if(mobile&&navigator.canShare?.({files:[pic]})) try{ return await navigator.share({files:[pic]}) }catch(e){ if(e.name==='AbortError') return } // 휴대폰은 공유 창에서 사진첩에 넣는다
  Object.assign(document.createElement('a'),{href:shot.querySelector('img').src,download:pic.name}).click() };
window.__lm={luck:()=>luck,tops:()=>tops,sel:i=>{sel=i;dirty()},wear,ensure,SETS,party:()=>celebrate(),fest:()=>fest,buf,limit,S,keys,hairs,R,cam,scene,set:(a,p)=>{az=a;pol=p;vaz=vpol=0;dirty()},stat:()=>({slow,hairQ,frames,tri:R.info.render.triangles,calls:R.info.render.calls})};
