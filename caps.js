// 캡 24개: 이름, 세트, 눌리는 정도, 소리, 부위별 움직임
// top: 바닥색이 조명을 받아 화면 맨 위에서 보이는 색. 휴대폰 상태 표시줄을 여기에 맞춘다
export const SETS=[
 {n:'몽글 목장',bg:'#6F86C9',top:'#9EADD4',caps:{sheep:'양 얼굴',jelly:'클로버 젤리',hill:'들꽃 언덕',butt:'양 엉덩이'}},
 {n:'솜사탕 구름',bg:'#DE8FAE',top:'#E3B9C8',caps:{aurora:'오로라 구름',lemon:'레몬 구름',cream:'짤주머니 크림',window:'하늘 창문'}},
 {n:'진주 주방',bg:'#C08F6B',top:'#D8B795',caps:{pot:'진주 냄비',cake:'진주 케이크',pizza:'보석 피자',lace:'레이스 리본'}},
 {n:'보석 디저트',bg:'#3F62B5',top:'#6183CB',caps:{roll:'큐빅 롤케이크',sundae:'사파이어 선데',washer:'보석 세탁기',ruby:'루비 왕사탕'}},
 {n:'유니콘 장난감방',bg:'#6FB3CC',top:'#A9CCD5',caps:{moon:'봉제 달',horn:'유니콘 뿔',bath:'목욕하는 양',trotter:'은색 발굽'}},
 {n:'요정 보석함',bg:'#8F7FC0',top:'#B9A7D0',caps:{palace:'글리터 궁전',peridot:'페리도트',mirror:'물속 손거울',wing:'날개 하트'}}];
export const CAPS=Object.assign({},...SETS.map(s=>s.caps));
export const SQUASH={sheep:.24,butt:.24,jelly:.2,hill:.16,aurora:.4,lemon:.28,cream:.2,window:.05,pot:.05,cake:.04,pizza:.05,lace:.24,roll:.07,sundae:.05,washer:.05,ruby:.08,moon:.22,horn:.2,bath:.06,trotter:.14,palace:.04,peridot:.05,mirror:.05,wing:.05};
export const SLOW={aurora:.3,lemon:.6,moon:.6}; // 떼면 천천히 부푸는 캡
export const LAYER={sheep:'thump',butt:'thump',jelly:'squish',hill:'rustle',aurora:'puff',lemon:'puff',cream:'squish',window:'puff',pot:'pearl',cake:'squish',pizza:'pearl',lace:'pearl',roll:'chime',sundae:'chime',washer:'chime',ruby:'chime',moon:'cloth',horn:'tick',bath:'water',trotter:'snap',palace:'tick',peridot:'chime',mirror:'water',wing:'tick'};
const S=Math.sin, P=Math.PI, E=Math.exp, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), hop=(t,i,f=11,k=3)=>Math.abs(S(f*t+i*.9))*E(-k*t)*clamp(t/.05,0,1);
// g: 부위, o: 원래 자리, s: 눌린 정도, l: 조금 늦게 따라오는 s, t: 딸깍한 뒤 초, i: 번호, v: 눌리는 속도, h: 층 기준 높이
const orb=(g,o,a,z)=>{g.position.set(o[0]*Math.cos(a)-o[1]*S(a),o[0]*S(a)+o[1]*Math.cos(a),z);g.rotation.z=a}; // 가운데를 축으로 함께 돈다
export const MOVE={
 pz:({g,a})=>g.rotation.z=a, tp:({g,o,a,t,i,h})=>orb(g,o,a,o[2]-h+.17*hop(t,i,9,2.6)),
 slc:({g,o,a,l,h})=>{const d=.30*Math.max(0,l);g.position.set(S(a)*d,-Math.cos(a)*d,o[2]-h+.17*l);g.rotation.set(0,0,a)}, // 한 조각이 빠져나오고
 str:({g,o,a,l,h})=>{orb(g,o,a,o[2]-h);const d=Math.max(0,l);g.visible=d>.03;g.scale.set(1,.30*d+.001,.37*d+.001)}, // 치즈가 따라 늘어난다
 cak:({g,a,l,t})=>{const j=.035*S(20*t)*E(-3.4*t);g.rotation.z=a;g.scale.set(1+.07*l+j,1+.07*l+j,1-.20*l-j*1.6)}, chr:({g,o,a,l,t,i,h})=>orb(g,o,a,o[2]-h-.13*l+.34*hop(t,i,8,2.4)),
 rol:({g,a})=>g.quaternion.setFromAxisAngle({x:0,y:-.5,z:.866},a), jwl:({g,o,a,l,h})=>{g.rotation.z=a;g.position.z=o[2]-h+.07*l}, spn:({g,a})=>g.rotation.z=-a,
 cdy:({g,o,a,l,t,h})=>{g.rotation.x=a;g.position.z=o[2]-h+.10*hop(t,0,8,2.6);g.children[0].material.uniforms.uG.value=Math.max(0,l)},
 rck:({g,t})=>{g.rotation.y=.27*S(6.4*t)*E(-1.5*t);g.rotation.z=.13*S(4.6*t)*E(-1.5*t)}, twl:({g,o,a,t,i,h})=>{g.rotation.z=a;g.position.z=o[2]-h+.24*hop(t,i,8,2.2)},
 eye:({g,s})=>g.scale.set(1+.25*clamp(s,0,1),1-.84*clamp(s*1.3,0,1),1),
 ear:({g,i,v,s})=>g.rotation.y=(i?1:-1)*(v*-.035+s*.22), tail:({g,t})=>g.rotation.z=t<.9?S(t*P*4.4)*.42*(1-t/.9):0,
 clover:({g,s})=>g.scale.setScalar(1+.13*s), fl:({g,o,l})=>{g.rotation.set(-o[1]*l*1.1,o[0]*l*1.1,0);g.scale.z=1-.25*l},
 fall:({g,o,t,h})=>{const u=t/.75,b=clamp((t-.9)/.5,0,1); if(u<1){g.position.set(o[0]*(1+.55*u),o[1]*(1+.55*u),o[2]-h+.35*u-1.25*u*u);g.scale.setScalar(1.25*(1-u*u)+.001);g.rotation.z=u*4} else {g.position.set(o[0],o[1],o[2]-h);g.scale.setScalar(Math.max(.001,b));g.rotation.z=0}},
 swirl:({g,a})=>g.rotation.z=-a, swirlb:({g,a})=>g.rotation.z=-a,
 shut:({g,i,l})=>g.rotation.y=(i?1:-1)*2.15*l, peek:({g,o,l,h})=>g.position.z=o[2]-h+.42*l,
 prl:({g,o,t,i,h})=>{g.position.z=o[2]-h+.17*hop(t,i);g.rotation.z=.10*S(9*t+i)*E(-3*t)}, 

 rib:({g,o,t,i,h})=>{g.position.z=o[2]-h+.12;const a=E(-2.4*t)*S(15*t+i*1.4);g.rotation.set(.45*a,0,(i?-1:1)*.16*a)},
 chy:({g,o,t,h})=>{g.position.z=o[2]-h+.55*hop(t,0,9,2.6);g.rotation.x=.3*S(9*t)*E(-3*t)}, drum:({g,a})=>g.rotation.z=-a, jem:({g,o,t,a,h})=>{g.position.z=o[2]-h+.8*hop(t,0,8,3);g.rotation.z=a},
 glow:({g,l})=>g.scale.setScalar(.75+.75*l), wrp:({g,t,l,i})=>{g.rotation.x=(i?1:-1)*1.0*S(8*t)*E(-2.6*t);g.scale.x=1-.16*l}, twk:({g,t,i})=>g.rotation.z=.5*S(10*t+i)*E(-2.2*t),
 horn:({g,a})=>g.quaternion.setFromAxisAngle({x:0,y:.6222,z:.7828},a), bsheep:({g,o,l,h})=>g.position.z=o[2]-h-.42*l,
 bub:({g,o,t,i,h})=>{const u=clamp((t-i*.05)/1.1,0,1),b=clamp((t-1.5)/.5,0,1);g.position.set(o[0]+.1*S(u*7+i),o[1],o[2]-h+(u<1?1.1*u:0));g.scale.setScalar(Math.max(.001,u<1?1+.4*u:b))},
 sno:({g,o,t,i,h})=>{const u=Math.max(0,t-i*.03)/(.3+.05*(i%4));g.position.z=o[2]-h+.62*u*E(1-u)*(.55+.45*((i*3%8)/8));g.rotation.z=1.4*(1-E(-1.4*t))},
 cau:({g,l,a})=>{const k=.86+.16*l;g.scale.set(k,k,1);g.rotation.z=a;g.children[0].material.uniforms.uG.value=l}, rip:({g,t,i})=>{const u=clamp(t*1.05-i*.2,0,1);g.visible=u>0&&u<1;g.scale.setScalar((.05+.55*u)/(.16+.16*i));g.scale.z=1-u},
 wing:({g,l,t,i})=>g.rotation.y=(i?-1:1)*(1.15*l+.3*S(13*t)*E(-3*t))};
