/* Get the apps: each app grows its own leafy 3D tree on black (no box).
   Renvo mint, Lastly changes season, Folderoo teal and gold, Drakio sky blue with its coral, lime and magenta. From overhead, in a pool of sunlight, the leaves are the app's QR code.
   three.js is self-hosted and only loads when this section comes into view. */
const Q={"snip":{"n":33,"r":["1fc4e7b7f","104131641","174e6a25d","174d1175d","1751bbd5d","104b09441","1fd55557f","1f50500","674d5ad0","1e340d2cf","df2ca203","79c64172","fda7b5b2","141b39d00","2589481c","1a8495e0d","1946f1bfd","227b0677","5cad70d6","140685082","1f7ca180d","1b88db6c5","c2b2f6f","fab57299","1056c71f0","11f5314","1fdf2a754","104d9ab1f","1744a83f6","175ac662b","1756297cc","1048a8101","1fcd70a3c"]},"lastly":{"n":37,"r":["1fc8ae707f","104cf07141","174a6e085d","1742236a5d","175164be5d","104e694441","1fd555557f","1663af00","67d7f2ed0","1d1b176a70","47130a980","161a22dd1e","772a16fdf","79e553f57","d494e9496","d238473f3","78a3680e","3374066c1","ad240ef97","8aaa2f27a","16d84d4592","519e23022","16c5a93490","1203560f8f","155dbb804d","b2eb4211d","9d9995f06","15925e1191","453eafbfc","10aabd1d","1fdd61895b","10455d631b","174323c5f8","175856cd5c","175d93427a","104b06fa0c","1fc655fc17"]},"folderoo":{"n":37,"r":["1fcb7a1d7f","1055b0d541","175b0ffe5d","175a19685d","175de3655d","105aa8fd41","1fd555557f","65bab00","4f4a238be","712fbe869","35002b2cd","d3ee0443a","5451b8269","29e3a7bc5","184a0c024d","1b3ba4e1ba","1fc63bb363","1a0d552fe5","1f5a1cc221","c3d6596e9","1aed3e2349","7a0841269","1bc99d7f3d","133534f6e8","2e9a22de8","8bc05452b","1cc24829e5","59b3a83c8","1a7acd71f1","102eb519","1fdab6e55d","105d127719","17406453f3","174a72d715","17532f5117","104cd1b328","1fcc1391a1"]},"drakio":{"n":37,"r":["1fd05f377f","1044517f41","1749aa945d","1751ec525d","1747bb8f5d","1043502741","1fd555557f","e822100","5de68e289","4b8c1329f","10fa18d84b","14100a1e90","562dcb8c3","daa9ea16f","1478b1b8e7","10043e6b10","1476b639c9","10ba7c054f","1decb2a88b","681c07c42","1afb4bd9e3","dbbae88c3","1770b5c557","198d2fec00","1841188751","d1677af2d","116c5e436f","9b1e02952","1bdcca9bf3","1eae5f13","1fcd2c5f57","1055b6cd13","175bc4d9f9","1749d8fdbf","175b4f33bd","1046bc9982","1fca25ab0b"]},"pluqo":{"n":37,"r":["1fc1c07e7f","1053bd0941","174b47225d","1743ed9b5d","1740ea5e5d","105a6e1d41","1fd555557f","18622400","1e81afe62","92b34c1f0","26571eda4","1b34609484","1a43ff33e7","1e06bd07b4","676f53e3c","1c36872234","1c690970ed","7131a3394","137b1ade50","1fb8da3565","8fa0e90c5","1b93d6a21a","dda6bdf4c","4b8bc89e4","7655a5bb7","1785ca0c4e","77f37c690","1d32137e","1878d961f3","15cca918","1fd075e95c","105026b517","175752a1fd","174abb5b64","1744e4b166","10476660a6","1fcaf0122f"]},"quadpace":{"n":37,"r":["1fc541fe7f","1055b7c941","174a08625d","174423cb5d","174018c65d","10596de141","1fd555557f","18e3c800","1e818cb62","132b1c8418","1a65f59ebc","db8d0b784","5cf1361ef","1c23dd67b4","ffcb3e3c","19b1ac2234","19c40a70ed","169895b394","1b7a59de50","17b39cb567","1400580c7","39203ca18","7ea1ae30c","8b98d1524","1345ca0e65","188dc25952","77ab35ac","6991e6046","1cf4ed93f7","1de1a918","1fdb49f95c","105b0eb517","175b7091fd","174b32cb64","1740a94166","1043e854a6","1fc12b622f"]}};
const NAMES={snip:"Renvo",lastly:"Lastly",folderoo:"Folderoo",drakio:"Drakio",pluqo:"Pluqo",quadpace:"Quadpace"};
const LOGOS={pluqo:'<svg viewBox="0 0 120 120" aria-hidden="true"><image href="/pluqo/icon.png" x="0" y="0" width="120" height="120"/></svg>',quadpace:'<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="30" fill="#0B0B0F"/><image href="/quadpace/icon.png" x="10" y="10" width="100" height="100"/></svg>',snip:'<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="30" fill="#101514"/><rect x="22" y="22" width="70" height="44" rx="9" fill="none" stroke="#2EE6C8" stroke-width="5" opacity=".3"/><rect x="28" y="32" width="70" height="44" rx="9" fill="none" stroke="#2EE6C8" stroke-width="5" opacity=".62"/><rect x="34" y="44" width="72" height="52" rx="10" fill="#2EE6C8"/><path d="M50 86V56H64a9 9 0 0 1 0 18H50M63 74L75 86" fill="none" stroke="#101514" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M95 40L87 100" stroke="#101514" stroke-width="4.5"/></svg>',lastly:'<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="#fff1dc" stroke="#0b0b0c" stroke-opacity=".12"/><path d="M28 22V78H78" fill="none" stroke="#9d8cff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 22V67H78" fill="none" stroke="#ff8fc7" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 22V56H78" fill="none" stroke="#ffa03a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>',folderoo:'<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="27" fill="#0A4441"/><ellipse cx="58" cy="107" rx="24" ry="3.2" fill="#07302E"/><g transform="translate(2 -8) rotate(-14 60 70)"><path d="M42 90 Q24 98 12 86 Q26 91 44 82 Z" fill="#E8A21F"/><ellipse cx="54" cy="99" rx="17" ry="5" fill="#E8A21F" transform="rotate(18 54 99)"/><ellipse cx="58" cy="72" rx="23" ry="26" fill="#E8A21F"/><ellipse cx="69" cy="48" rx="8" ry="13" fill="#E8A21F" transform="rotate(28 69 48)"/><ellipse cx="66" cy="23" rx="4.2" ry="9.5" fill="#E8A21F" transform="rotate(-34 66 23)"/><ellipse cx="66" cy="24" rx="1.9" ry="5.8" fill="#F3A6A0" transform="rotate(-34 66 24)"/><ellipse cx="73" cy="21" rx="4.2" ry="9.5" fill="#E8A21F" transform="rotate(-20 73 21)"/><ellipse cx="73" cy="22" rx="1.9" ry="5.8" fill="#F3A6A0" transform="rotate(-20 73 22)"/><ellipse cx="75" cy="36" rx="12" ry="10" fill="#E8A21F"/><ellipse cx="85" cy="40" rx="8" ry="6" fill="#E8A21F"/><circle cx="78" cy="33" r="2.3" fill="#17323A"/><circle cx="92" cy="39" r="2" fill="#17323A"/><ellipse cx="81" cy="60" rx="3.5" ry="8" fill="#E8A21F" transform="rotate(-70 81 60)"/><path d="M39 62 h12 a2 2 0 0 1 1.6 0.8 l2.8 3.6 h20.6 a3 3 0 0 1 3 3 v21 a5 5 0 0 1 -5 5 H44 a5 5 0 0 1 -5 -5 Z" fill="#0A4441"/><rect x="47" y="55" width="23" height="27" rx="2.8" fill="#FFFFFF" transform="rotate(-6 58 68)"/><rect x="51" y="60" width="13" height="2.6" rx="1.3" fill="#B9CBC8" transform="rotate(-6 58 68)"/><rect x="51" y="65.5" width="9" height="2.6" rx="1.3" fill="#B9CBC8" transform="rotate(-6 58 68)"/><path d="M39 76 Q59.5 86 79 76 V91 a5 5 0 0 1 -5 5 H44 a5 5 0 0 1 -5 -5 Z" fill="#5FC4B8"/></g></svg>',drakio:'<svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="22" fill="#000"/><path d="M20,32 V22 H30 M66,22 H76 V32 M76,64 V74 H66 M30,74 H20 V64" fill="none" stroke="#FF6F61" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M38,42 L58,40 L46,58 Z" fill="none" stroke="#3A3A44" stroke-width="1.6" stroke-linejoin="round"/><circle cx="38" cy="42" r="6" fill="#9BE38B"/><circle cx="58" cy="40" r="6" fill="#5EC8FF"/><circle cx="46" cy="58" r="6" fill="#E040FB"/><path d="M54,52 L68,60 L62,61.5 L59,68 Z" fill="#FFF4E6" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/></svg>'};
const PAL={
  snip:{bright:["#2EE6C8","#1FC9AE","#6FF2DC","#3BD9BB","#52EBD0","#9DF7E7"],code:["#0b5c50","#0f6b5d","#127a6a"]},
  lastly:{bright:["#ff8fc7","#ffb0d6","#f472b6","#ffc4e0"],code:["#4a3bb0","#a82a68","#b4530c"],
    seasons:[["#ff8fc7","#ffb0d6","#f472b6","#ffc4e0"],["#9d8cff","#b9acff","#c9b8ff","#8a76f5"],["#ffa03a","#ffc46b","#f08a1c","#ffb057"]]},
  folderoo:{bright:["#2fa597","#14857f","#4cc0ae","#3bb3a3","#E8A21F","#f6c453"],code:["#0d4f4b","#0b4541","#7a4d00"]},
  drakio:{bright:["#5EC8FF","#7AD3FF","#9BE38B","#FF6F61","#E040FB","#3FB4F2"],code:["#0F1F2C","#1F4560","#7a2a22"]},
  pluqo:{bright:["#F6E1E6","#E8A5B4","#D98A9B","#C0607A","#F2C4CF","#ff9fb8"],code:["#4A1020","#6b1a30","#7a2a3a"]},
  quadpace:{bright:["#A6C43C","#C8E25A","#2A9FCB","#1DB3AA","#8FAE2C","#5EC8FF"],code:["#22301A","#1b3a4a","#3a4a10"]}
};
// Dark style: light leaves on the dark page, with only a faint glow in the app's colour (no bright background).
const LIGHT={snip:["#9DF7E7","#6FF2DC","#2EE6C8"],lastly:["#ffc4e0","#d6ccff","#ffcf94"],folderoo:["#86e3d6","#f6c453","#b3f0e6"],drakio:["#9fdcff","#c4f0b9","#ffb8b0","#f3b4fb"],pluqo:["#f6e1e6","#e8a5b4","#ffd0dc"],quadpace:["#d4ec7a","#9fe3f0","#c8e25a"]};
const GLOW={snip:"46,230,200",lastly:"255,143,199",folderoo:"76,192,174",drakio:"94,200,255",pluqo:"217,138,155",quadpace:"166,196,60"};
let STYLE="dark";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const card=$("#qrLink"),flat=$("#qrCanvas"),holder=$("#qrTree"),logo=$("#qrLogo"),cap=$("#qrCap"),replay=$("#qrToggle"),tabs=$$(".get-tab");
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd=s=>{let x=s|0||1;return()=>((x^=x<<13,x^=x>>>17,x^=x<<5)>>>0)/4294967296};
const cl=t=>t<0?0:t>1?1:t,eio=t=>{t=cl(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},eo=t=>1-Math.pow(1-cl(t),3);
function mods(a){const q=Q[a],N=q.n,o=[],c0=(N-7)/2;q.r.forEach((h,y)=>{const b=BigInt("0x"+h).toString(2).padStart(N,"0");for(let x=0;x<N;x++)if(b[x]==="1"&&!(x>=c0&&x<c0+7&&y>=c0&&y<c0+7))o.push({x,y,f:(x<7&&y<7)||(x>=N-7&&y<7)||(x<7&&y>=N-7)})});return{N,M:N+8,o}}
const crownR=N=>N*.43, inCrown=(m,N)=>Math.hypot(m.x+.5-N/2,m.y+.5-N/2)<crownR(N);
function codeCol(a,m,N){const c=PAL[a].code;
  if(a==="folderoo")return (m.x*7+m.y*3)%5?c[(m.x+m.y)%2]:c[2];
  return a==="lastly"?c[((m.x+m.y)>>2)%3]:c[(m.x*5+m.y*3)%3]}
function finderCol(a){return PAL[a].code[0]}

let app="snip",three=null,S=null,M=41,HAND=null,CAM=null;

/* ---------- the scannable code (round dots, crisp corner markers, soft light glow, no box) ---------- */
function drawFlat(){
  const dpr=Math.min(devicePixelRatio||1,2),W=card.clientWidth||400,Z=Math.round(W*dpr);flat.width=flat.height=Z;const x=flat.getContext("2d");
  const {N,M:MM,o}=mods(app);M=MM;const size=Z*.7,ox=(Z-size)/2,cell=size/M,R=rnd(77);
  // a warm pool of sunlight (light enough behind the code for every phone to scan)
  card.classList.toggle("dark",STYLE==="dark");
  if(STYLE==="dark")return drawDark(x,Z,size,ox,cell,N,o,R);
  const g=x.createRadialGradient(Z/2,Z*.48,0,Z/2,Z/2,Z*.54);g.addColorStop(0,"rgba(255,249,234,1)");g.addColorStop(.6,"rgba(255,243,220,1)");g.addColorStop(.8,"rgba(255,226,170,.92)");g.addColorStop(.9,"rgba(255,196,110,.45)");g.addColorStop(1,"rgba(255,170,80,0)");x.fillStyle=g;x.fillRect(0,0,Z,Z);
  for(const m of o){if(m.f)continue;const cx=ox+(m.x+4.5)*cell,cy=ox+(m.y+4.5)*cell;x.fillStyle=codeCol(app,m,N);x.beginPath();
    if(app==="lastly")x.ellipse(cx,cy,cell*.5,cell*.44,(R()-.5)*.9,0,Math.PI*2);else x.arc(cx,cy,cell*.46,0,Math.PI*2);x.fill()}
  const fc=finderCol(app);
  for(const[fx,fy]of[[0,0],[N-7,0],[0,N-7]]){const X=ox+(fx+4)*cell,Y=ox+(fy+4)*cell;
    x.fillStyle=fc;x.beginPath();x.roundRect(X,Y,7*cell,7*cell,cell*.5);x.fill();
    x.fillStyle="#fff4de";x.beginPath();x.roundRect(X+cell,Y+cell,5*cell,5*cell,cell*.35);x.fill();
    x.fillStyle=app==="lastly"?PAL.lastly.code[1]:fc;x.beginPath();x.roundRect(X+2*cell,Y+2*cell,3*cell,3*cell,cell*.25);x.fill()}
}
// light dots on the dark page (an "inverted" code). The quiet zone stays dark so phones can find the code.
function drawDark(x,Z,size,ox,cell,N,o,R){
  x.clearRect(0,0,Z,Z);const L=LIGHT[app];
  const g=x.createRadialGradient(Z/2,Z/2,0,Z/2,Z/2,Z*.5);g.addColorStop(0,"rgba("+GLOW[app]+",.13)");g.addColorStop(.75,"rgba("+GLOW[app]+",.06)");g.addColorStop(1,"rgba("+GLOW[app]+",0)");x.fillStyle=g;x.fillRect(0,0,Z,Z);
  for(const m of o){if(m.f)continue;const cx=ox+(m.x+4.5)*cell,cy=ox+(m.y+4.5)*cell;x.fillStyle=L[(m.x*5+m.y*3)%L.length];x.beginPath();
    if(app==="lastly")x.ellipse(cx,cy,cell*.5,cell*.44,(R()-.5)*.9,0,Math.PI*2);else x.arc(cx,cy,cell*.46,0,Math.PI*2);x.fill()}
  for(const[fx,fy]of[[0,0],[N-7,0],[0,N-7]]){const X=ox+(fx+4)*cell,Y=ox+(fy+4)*cell;
    x.fillStyle=L[0];x.beginPath();x.roundRect(X,Y,7*cell,7*cell,cell*.5);x.fill();
    x.fillStyle="#0b0b0c";x.beginPath();x.roundRect(X+cell,Y+cell,5*cell,5*cell,cell*.35);x.fill();
    x.fillStyle=L[0];x.beginPath();x.roundRect(X+2*cell,Y+2*cell,3*cell,3*cell,cell*.25);x.fill()}
}
function setApp(a){
  app=a;card.href="/get/"+a+"/";
  flat.setAttribute("aria-label","QR code that opens "+NAMES[a]+" on Google Play");
  cap.innerHTML="Scan for <b>"+NAMES[a]+"</b>";
  logo.innerHTML=LOGOS[a];
  tabs.forEach(t=>t.setAttribute("aria-selected",t.dataset.app===a?"true":"false"));
  drawFlat();
}

/* ---------- 3D ---------- */
let booting=null;
// one shared start-up, so preloading and playing never build two 3D scenes
function boot(){if(!booting)booting=boot1();return booting}
async function boot1(){
  if(S)return true;if(RM)return false;
  let T;try{const c=document.createElement("canvas");if(!(c.getContext("webgl2")||c.getContext("webgl")))return false;T=await import("./three.module.min.js")}catch(e){return false}
  const r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  r.toneMapping=T.ACESFilmicToneMapping;r.setClearColor(0x000000,0);holder.appendChild(r.domElement);
  const scene=new T.Scene();
  {const env=new T.Scene(),g=new T.SphereGeometry(50,32,16),c=[],p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.12+.5*Math.max(0,p.getY(i)/50);c.push(k,k*.97,k*.93)}
   g.setAttribute("color",new T.Float32BufferAttribute(c,3));env.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
   for(const[x,y,z,s]of[[-20,30,10,14],[25,18,-15,10],[0,40,-25,18]]){const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)}
   scene.environment=new T.PMREMGenerator(r).fromScene(env,.04).texture}
  scene.add(new T.HemisphereLight(0xffffff,0x202030,.6));
  const key=new T.DirectionalLight(0xffffff,2.4);key.position.set(-20,45,25);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-34,right:34,top:34,bottom:-34,far:160});scene.add(key);
  // invisible floor that only shows soft shadows, so nothing looks like a box
  const floor=new T.Mesh(new T.PlaneGeometry(240,240),new T.ShadowMaterial({opacity:.35}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const cam=new T.PerspectiveCamera(34,1,.1,600);
  const petal=(()=>{const s=new T.Shape();s.moveTo(0,-.55);s.bezierCurveTo(.55,-.35,.5,.35,0,.6);s.bezierCurveTo(-.5,.35,-.55,-.35,0,-.55);const g=new T.ShapeGeometry(s,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.18*x*x+.08*y*y)}g.computeVertexNormals();g.rotateX(-Math.PI/2);return g})();
  S={T,r,scene,cam,petal,G:null,items:[],raf:0,t0:0};
  const resize=()=>{const W=card.clientWidth;r.setSize(W,W,false);r.domElement.style.width=r.domElement.style.height="100%"};resize();addEventListener("resize",resize);
  return true;
}
function clear(){const {scene}=S;if(S.G){scene.remove(S.G);S.G.traverse(o=>{if(o.geometry&&o.geometry!==S.petal)o.geometry.dispose();if(o.material)o.material.dispose()})}S.G=new S.T.Group();scene.add(S.G);S.U={}}
function build(){
  const {T}=S;clear();S.needShadow=true;const {N,M:MM,o}=mods(app);M=MM;const P=PAL[app],R=rnd(app.length*31+7);
  S.items=o.map(m=>({m,X:m.x+4-M/2+.5,Z:m.y+4-M/2+.5,c:new T.Color(P.bright[(R()*P.bright.length)|0]),cc:new T.Color(codeCol(app,m,N)),r1:R(),r2:R(),r3:R(),r4:R()}));
  S.items.forEach(it=>it.dist=Math.hypot(it.X,it.Z));
  const n=S.items.length,G=S.G,U=S.U;
  {
    // the tree: trunk, branches, thousands of leaves; grass where the code's corners are; no platform
    const H0=N*.6,VR=N*.5,CR=crownR(N),dummy=new T.Object3D(),col=new T.Color();
    const bark=new T.MeshStandardMaterial({color:0x6b4429,roughness:.9});
    const trunk=new T.Mesh(new T.CylinderGeometry(.75,1.3,H0,9),bark);trunk.position.y=H0/2;trunk.castShadow=true;G.add(trunk);U.trunk=trunk;
    const twigs=new T.Group();G.add(twigs);U.twigs=twigs;
    for(let k=0;k<9;k++){const len=CR*(.45+R()*.35),ang=k/9*Math.PI*2+R()*.4,y=H0*(.45+R()*.45),b=new T.Mesh(new T.CylinderGeometry(.12,.3,len,5),bark);b.castShadow=true;
      b.position.set(Math.cos(ang)*len*.42,y+len*.32,Math.sin(ang)*len*.42);b.lookAt(Math.cos(ang)*len,y+len*.9,Math.sin(ang)*len);b.rotateX(Math.PI/2);twigs.add(b)}
    const leafGeo=new T.CircleGeometry(.55,5);leafGeo.scale(1,.72,1);
    const crownPts=S.items.filter(it=>inCrown(it.m,N)),grassPts=S.items.filter(it=>!inCrown(it.m,N)),per=7,extra=1500;
    const leaves=new T.InstancedMesh(leafGeo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.7}),crownPts.length*per+extra);leaves.castShadow=true;
    let i=0;U.tint=[];const put=(x,z,y)=>{dummy.position.set(x,y,z);dummy.rotation.set(R()*6,R()*6,R()*6);dummy.scale.setScalar(.8+R()*.6);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);const pk=R(),sh=.8+R()*.3;U.tint.push([pk,sh]);col.set(P.bright[(pk*P.bright.length)|0]).multiplyScalar(sh);leaves.setColorAt(i++,col)};
    for(const it of crownPts){const rr=it.dist/CR,h=Math.sqrt(Math.max(0,1-rr*rr));for(let k=0;k<per;k++)put(it.X+(R()-.5)*.7,it.Z+(R()-.5)*.7,k?H0+VR*h*(R()*1.9-1):H0+VR*h*.95)}
    for(let k=0;k<extra;k++){const a=R()*Math.PI*2,rr=Math.sqrt(R())*CR*.92,hh=Math.sqrt(Math.max(0,1-(rr/CR)**2))*(.85+.25*Math.sin(a*3+1));put(Math.cos(a)*rr,Math.sin(a)*rr,H0+VR*hh*(R()*1.6-1)*.95)}
    G.add(leaves);U.leaves=leaves;U.H0=H0;
    const blades=new T.InstancedMesh(leafGeo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.75}),grassPts.length*4);blades.castShadow=true;i=0;
    U.fall=[];for(const it of grassPts)for(let k=0;k<4;k++){U.fall.push(R());dummy.position.set(it.X+(R()-.5)*.5,.05+k*.07,it.Z+(R()-.5)*.5);dummy.rotation.set(-Math.PI/2+(R()-.5)*.5,(R()-.5)*.4,R()*6);dummy.scale.setScalar(.75+R()*.4);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);col.set(P.bright[(R()*P.bright.length)|0]).multiplyScalar(.85+R()*.2);blades.setColorAt(i++,col)}
    G.add(blades);U.blades=blades;
    const drift=new T.InstancedMesh(leafGeo,new T.MeshStandardMaterial({side:T.DoubleSide}),40);U.drift=drift;U.dd=[];for(let k=0;k<40;k++){U.dd.push({a:R()*6.3,r:R()*CR,y:R()*H0*1.5,v:2+R()*2.5,s:R()*6});drift.setColorAt(k,col.set(P.bright[k%P.bright.length]))}G.add(drift);
    S.view={lift:H0*.75,dist:96};
    const sc=document.createElement("canvas");sc.width=sc.height=256;const sx=sc.getContext("2d"),sg=sx.createRadialGradient(128,128,0,128,128,128);if(STYLE==="dark"){sg.addColorStop(0,"rgba("+GLOW[app]+",.35)");sg.addColorStop(.7,"rgba("+GLOW[app]+",.12)");sg.addColorStop(1,"rgba("+GLOW[app]+",0)")}else{sg.addColorStop(0,"rgba(255,246,226,1)");sg.addColorStop(.6,"rgba(255,232,190,.85)");sg.addColorStop(1,"rgba(255,190,110,0)")}sx.fillStyle=sg;sx.fillRect(0,0,256,256);
    U.sun=new T.Mesh(new T.PlaneGeometry(M*1.15,M*1.15),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));U.sun.rotation.x=-Math.PI/2;U.sun.position.y=.02;G.add(U.sun)}
  G.traverse(o=>{if(o.isInstancedMesh)o.frustumCulled=false});
  if(U.mesh){S.items.forEach((it,k)=>U.mesh.setColorAt(k,it.c));U.mesh.instanceColor.needsUpdate=true}
}
const SHOW={snip:4,lastly:4,folderoo:4,drakio:4,pluqo:4,quadpace:4},HOLD=8,GROW=1.7; /* GROW: the tree grows 1.7x faster than before */let FLY=1.9;
function restart(){FLY=1.9;card.classList.remove("code");S.t0=performance.now();if(S.U)S.U.si=undefined}
// "Show QR": skip ahead to the fully grown tree and fly overhead in under a second
async function quick(){if(RM||!(await boot())){card.classList.add("code");return}if(S.built!==app){build();S.built=app}FLY=.8;S.t0=performance.now()-SHOW[app]*1000;if(!S.raf)S.raf=requestAnimationFrame(frame)}
function frame(now){
  if(!S)return;const {T,cam,U}=S,t=typeof window.__qrT==="number"?window.__qrT:Math.max(0,(now-S.t0)/1000),show=SHOW[app],TOP=show+FLY;
  if(HAND){HAND.az+=(HAND.azT-HAND.az)*.18;
    if(HAND.tw){const k=cl((performance.now()-HAND.tw.t0)/HAND.tw.dur);HAND.top=HAND.tw.from+(HAND.tw.to-HAND.tw.from)*k;if(k>=1)HAND.tw=null}else HAND.top+=(HAND.topT-HAND.top)*.1}
  const top=HAND?eio(HAND.top):eio((t-show)/(FLY-.15)),free=t*.22+.5,goal=HAND?Math.round(HAND.az/6.2832)*6.2832:Math.ceil((show*.22+.5)/6.2832+.4)*6.2832,
    az=HAND?HAND.az+(goal-HAND.az)*top:(t<show?free:free+(goal-free)*top);
  const fitD=M/.7/(2*Math.tan(T.MathUtils.degToRad(17)));
  const el=T.MathUtils.lerp(.32,Math.PI/2-.0008,top),dist=T.MathUtils.lerp(S.view.dist,fitD,top),ly=T.MathUtils.lerp(S.view.lift,0,top);
  cam.position.set(Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist+ly,Math.cos(az)*Math.cos(el)*dist);cam.lookAt(0,ly,0);
  const d=new T.Object3D(),col=new T.Color(),fade=eio((t-show+.2)/1.3);
  if(U.mesh){U.mesh.instanceMatrix.needsUpdate=true;U.mesh.instanceColor.needsUpdate=true}
  {const tg=t*GROW,g=eio(tg/1.4),gl=Math.max(.01,eio((tg-.5)/1.1));U.trunk.scale.set(1,Math.max(.01,g),1);U.trunk.position.y=U.H0*g/2;U.twigs.scale.setScalar(Math.max(.01,eio((tg-.3)/1)));
    U.leaves.scale.setScalar(gl);U.leaves.position.y=U.H0*(1-gl);U.blades.scale.setScalar(Math.max(.01,eio((tg-.9)/1.2)));
    U.dd.forEach((q,k)=>{q.y-=q.v*.016;if(q.y<.3)q.y=U.H0*1.4;const a=q.a+t*.3;d.position.set(Math.cos(a)*q.r+Math.sin(t*2+q.s)*.6,q.y,Math.sin(a)*q.r);d.rotation.set(t*2+q.s,t*1.3,q.s);d.scale.setScalar(tg>1.5&&t<show?.9:0);d.updateMatrix();U.drift.setMatrixAt(k,d.matrix)});U.drift.instanceMatrix.needsUpdate=true;
    U.sun.material.opacity=(HAND?top:eio((t-show)/FLY))*.9;
    // Lastly: the tree walks through the seasons while it turns
    if(app==="lastly"){const ss=PAL.lastly.seasons,si=HAND?Math.floor(t/2.5)%ss.length:Math.min(ss.length-1,Math.floor(t/1.35));if(si!==U.si){U.si=si;const pal=ss[si];U.tint.forEach(([pk,sh],k)=>U.leaves.setColorAt(k,col.set(pal[(pk*pal.length)|0]).multiplyScalar(sh)));U.leaves.instanceColor.needsUpdate=true;
      U.fall.forEach((pk,k)=>U.blades.setColorAt(k,col.set(pal[(pk*pal.length)|0])));U.blades.instanceColor.needsUpdate=true;for(let k=0;k<40;k++)U.drift.setColorAt(k,col.set(pal[k%pal.length]));U.drift.instanceColor.needsUpdate=true}}}
  S.r.shadowMap.autoUpdate=t<2.6||!!S.needShadow;S.needShadow=false;
  if(HAND)card.classList.toggle("code",HAND.topT>=1&&HAND.top>.7);else card.classList.toggle("code",t>=TOP-.35);
  // hold the code long enough to scan, then grow the tree again so it never sits as a plain code
  if(!HAND&&t>=TOP+HOLD&&typeof window.__qrT!=="number"){restart();S.raf=requestAnimationFrame(frame);return}
  if(HAND||t<TOP+.9||typeof window.__qrT==="number")S.r.render(S.scene,cam);
  S.raf=requestAnimationFrame(frame);
}
async function play(){
  FLY=1.9;card.classList.remove("code");
  if(!(await boot())){card.classList.add("code");return}
  cancelAnimationFrame(S.raf);if(S.built!==app){build();S.built=app}else if(S.U)S.U.si=undefined;S.t0=performance.now();S.raf=requestAnimationFrame(frame);
}

/* ---------- wiring ---------- */
setApp("lastly");
/* ---------- hand control: move to turn the tree, raise your hand to lift the camera, make a fist for the QR code ---------- */
const handBtn=$("#qrHand"),camBox=$("#handCam"),hStat=$("#handStatus"),guide=$("#handGuide");
// The three gestures stay on screen the whole time the camera is on; the one you're doing lights up.
function guideStep(k){if(guide)guide.querySelectorAll("li").forEach(li=>li.classList.toggle("on",li.dataset.k===k||(k==="open"&&li.dataset.k==="fist")))}
function onHand(h){
  if(!HAND)return;
  if(!h){HAND.fistAt=0;return}
  HAND.azT=.5+(.5-h.x)*5;
  const now=performance.now();
  if(h.fist){if(!HAND.fistAt)HAND.fistAt=now;if(now-HAND.fistAt>300&&HAND.topT<1){HAND.topT=1;HAND.tw={from:HAND.top,to:1,t0:now,dur:1100}}}
  else{HAND.fistAt=0;if(h.open){const lift=Math.max(0,Math.min(.55,(.75-h.y)/.5*.55));if(HAND.topT>=1)HAND.tw={from:HAND.top,to:lift,t0:now,dur:900};HAND.topT=lift}}
  hStat.textContent=HAND.topT>=1?"There's your QR code. Open your hand to grow the tree back":h.fist?"Keep your fist closed…":"Hand found. Now close your fist ✊ to see the QR code";
  guideStep(HAND.topT>=1?"open":h.fist?"fist":HAND.topT>.1?"lift":"move");
}
function stopHand(){if(guide)guide.hidden=true;card.classList.remove("snap");if(CAM)CAM.stop();CAM=null;HAND=null;camBox.hidden=true;hStat.hidden=true;handBtn.textContent="Use my hand ✋";handBtn.setAttribute("aria-pressed","false")}
async function toggleHand(){
  if(CAM||HAND){stopHand();play();return}
  hStat.hidden=false;handBtn.disabled=true;
  if(!(await boot())){hStat.textContent="3D isn't available on this device.";handBtn.disabled=false;return}
  if(S.built!==app){build();S.built=app}
  HAND={az:.5,azT:.5,top:0,topT:0,fistAt:0};
  const {startHandCam}=await import("./handcam.js?v=3");
  if(guide){guide.hidden=false;guideStep("")}
  camBox.hidden=false; // keep the video on screen while starting: iPhones only give frames from a visible video
  const force=(location.hash.match(/engine=([\w-]+)/)||[])[1];
  CAM=await startHandCam({video:$("#handVideo"),canvas:$("#handSkel"),color:()=>LIGHT[app][0],onHand,onStatus:t=>hStat.textContent=t,force});
  handBtn.disabled=false;
  if(!CAM){HAND=null;camBox.hidden=true;if(guide)guide.hidden=true;return}
  window.__cam=CAM;handBtn.textContent="Stop camera";handBtn.setAttribute("aria-pressed","true");
  card.classList.remove("code");cancelAnimationFrame(S.raf);S.t0=performance.now();S.raf=requestAnimationFrame(frame);
}
if(handBtn){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)handBtn.hidden=true;else handBtn.addEventListener("click",toggleHand)}

if(RM||!("IntersectionObserver" in window)){card.classList.add("code");replay.hidden=true;const qb=$("#qrQuick");if(qb)qb.hidden=true;if(handBtn)handBtn.hidden=true}
else{
  let visible=false;
  const io=new IntersectionObserver(es=>{const v=es.some(e=>e.isIntersecting);if(v===visible)return;visible=v;
    if(v)play();else{if(CAM)stopHand();card.classList.remove("code");if(S){cancelAnimationFrame(S.raf);S.raf=0}}},{rootMargin:"0px",threshold:.08});io.observe(card);
  // load three.js while the visitor is still scrolling towards the section, so the tree starts growing the moment it appears
  const pre=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){pre.disconnect();boot()}},{rootMargin:"900px 0px"});pre.observe(card);
}
tabs.forEach(t=>t.addEventListener("click",()=>{setApp(t.dataset.app);if(!RM)play()}));
replay.addEventListener("click",()=>{if(!RM){FLY=1.9;play()}});
const quickBtn=$("#qrQuick");if(quickBtn)quickBtn.addEventListener("click",quick);
addEventListener("resize",drawFlat);
