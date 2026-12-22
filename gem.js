// 보석: 깎은 면을 평면식으로 넘겨, 화소마다 빛이 안에서 꺾이고 튕기는 길을 따라간다
import * as T from 'three';
const lite=matchMedia('(pointer:coarse)').matches; // 휴대폰은 빛을 네 번만 튕기고 색 갈라짐은 두 번만: 눈으로는 같고 보석 비용이 준다
export const GEM={perid:['#A6E63A',.62,1.66],ruby:['#FF2B4E',.46,1.72]}, AZ={value:0};
const STUDIO=`uniform float uAz;
float box(vec3 d,vec3 c,float a,float b){return smoothstep(a,b,dot(d,normalize(c)));}
vec3 studio(vec3 d){float s=sin(uAz),c=cos(uAz);d=vec3(c*d.x+s*d.y,c*d.y-s*d.x,d.z);float h=atan(d.y,d.x);
 vec3 k=mix(vec3(.05,.055,.075),vec3(.62,.64,.68),smoothstep(-.05,.95,d.z));k*=.30+.70*smoothstep(-.35,.35,sin(h*5.+d.z*4.));
 k+=vec3(6.5)*box(d,vec3(-.42,-.62,.72),.955,.975)+vec3(3.2,3.1,3.)*box(d,vec3(.75,.42,.66),.93,.96)+vec3(2.4,2.5,2.8)*box(d,vec3(-.72,.55,.55),.965,.98)+vec3(5.)*box(d,vec3(.12,.16,1.),.985,.992)+vec3(3.)*box(d,vec3(.55,-.75,.4),.975,.985);
 return d.z<0.?mix(k,vec3(.50,.49,.48),1.-smoothstep(-.35,0.,d.z)):k;}
float fr(float c,float f){return f+(1.-f)*pow(1.-clamp(c,0.,1.),5.);}`;
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export function gemFx(geo,[tint,depth,ior]){
  const g=geo.index?geo.toNonIndexed():geo, p=g.attributes.position, L=[], a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const n=b.clone().sub(a).cross(c.sub(a)); if(n.length()<1e-7) continue; n.normalize(); const w=n.dot(a); if(!L.some(q=>q.x*n.x+q.y*n.y+q.z*n.z>.9997&&Math.abs(q.w-w)<.004)) L.push(new T.Vector4(n.x,n.y,n.z,w))}
  const k=new T.Color(tint);
  return new T.ShaderMaterial({defines:{N:L.length,B:lite?4:6,D:lite?2:6},uniforms:{pl:{value:L},uK:{value:new T.Vector3(...k.toArray().map(v=>-Math.log(Math.max(.012,v))/depth))},uT:{value:k},uN:{value:ior},uG:{value:0},uAz:AZ},
   vertexShader:`varying vec3 vP,vC;varying mat3 vM;void main(){vP=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vM=mat3(modelMatrix);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec4 pl[N];uniform vec3 uK,uT;uniform float uN,uG;varying vec3 vP,vC;varying mat3 vM;${STUDIO}
   vec3 W(vec3 d){return studio(normalize(vM*d));}
   void main(){vec3 v=normalize(vP-vC),n=pl[0].xyz;float m=1e3;for(int i=0;i<N;i++){float e=abs(dot(pl[i].xyz,vP)-pl[i].w)+(dot(pl[i].xyz,v)>0.?1.:0.);if(e<m){m=e;n=pl[i].xyz;}}
    float F=fr(-dot(v,n),.075);vec3 o=W(reflect(v,n))*F,r=refract(v,n,1./uN),p=vP;float th=1.-F,s=0.;vec3 q=vec3(0.);
    for(int b=0;b<B;b++){float t=1e3;for(int i=0;i<N;i++){float d=dot(pl[i].xyz,r);if(d>1e-4){float x=(pl[i].w-dot(pl[i].xyz,p))/d;if(x<t){t=x;n=pl[i].xyz;}}}
     t=max(t,0.);p+=r*t;s+=t;vec3 ab=exp(-uK*s),e=refract(r,-n,uN);
     if(dot(e,e)>0.){float f=fr(-dot(e,-n),.075);vec3 w=W(e);if(b<D){vec3 eR=refract(r,-n,uN*.982),eB=refract(r,-n,uN*1.02);w=vec3(W(dot(eR,eR)>0.?eR:e).r,w.g,W(dot(eB,eB)>0.?eB:e).b);}q+=th*(1.-f)*ab*w;th*=f;if(th<.02)break;}
     r=reflect(r,n);}
    q+=th*exp(-uK*s)*W(r)*.6; o+=q*1.35+uT*uT*(.05+uG*.55*exp(-s*.35));
    gl_FragColor=vec4(o,1.);${END}`});
}
// 잔보석: 면마다 다른 밝기가 나오게 두 번 튕기는 흉내만 낸다
export const melee=c=>new T.ShaderMaterial({uniforms:{uT:{value:new T.Color(c)},uAz:AZ},vertexShader:`varying vec3 vW,vT;void main(){vec4 w=vec4(position,1.);vT=vec3(1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvT=instanceColor.rgb;\n#endif\nw=modelMatrix*w;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 uT;varying vec3 vW,vT;${STUDIO}
  void main(){vec3 uC=uT*vT;vec3 v=normalize(vW-cameraPosition),n=normalize(cross(dFdx(vW),dFdy(vW)));float F=fr(-dot(v,n),.09);vec3 r=refract(v,n,.6);
   float a=floor(atan(r.y+n.y*.6,r.x+n.x*.6)*1.2732+.5)/1.2732;vec3 p=normalize(vec3(cos(a),sin(a),1.05));r=reflect(r,p);r=reflect(r,normalize(vec3(-p.xy,p.z)));
   vec3 k=studio(normalize(r));gl_FragColor=vec4(uC*(k*1.15+.20)+uC*uC*.18+studio(reflect(v,n))*F,1.);${END}`});
// 보석 아래로 번지는 빛무늬
export const caustic=n=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:new T.Color(n==='ruby'?'#FF4A68':'#9ADF35')},uG:{value:0}},vertexShader:`varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 uT;uniform float uG;varying vec2 vU;void main(){float r=length(vU);vec2 p=vU*7.,i=p;float c=0.;for(int k=0;k<4;k++){float t=2.1+float(k)*1.7;i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.06),p.y/(cos(i.y+t)/.06)));}
   c=pow(clamp(c*.22,0.,1.),1.4);float e=1.-smoothstep(.40,.88,r);gl_FragColor=vec4(mix(uT*.92,vec3(1.),c*c*.8)*(1.+c*uG),e*(.62+.3*c+.08*uG));${END}`});
