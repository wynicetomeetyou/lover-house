import {T,at,mat,coat,emit,M,mesh,box,round,sphere,cyl,rod,tor,curve,outline,plane,texture,contact,glow,wash,rand,poly} from './kit.mjs';
import { H, roofY, stairClear, partition, hallWalls, foyerDoor, facadeWindows, atticWindow, wallRects } from './layout.mjs';
import { snowMaterial,projectUV,timber } from './surfaces.mjs';
const [lo,mid,up]=H.floors;
const plank=coat('#385369',.09), blue=coat('#405e73',.1), blueHi=coat('#547388',.08),
  seam=coat('#263849',.04), cut=timber('#463837'), cutHi=timber('#8e7764'),
  thin=coat('#a58674',.045), snow=snowMaterial(),
  white=coat('#d6d6d4',.10), shingles=coat('#273e53',.07);
export const snowM=snow;
function wideFloor(p,y,x0,x1,z0,z1,h=.18){
  if(x1-x0<.0001||z1-z0<.0001)return;
  box(p,cut,(x0+x1)/2,y-h/2,(z0+z1)/2,x1-x0,h,z1-z0);
}
function perforated(p,y,x0,x1,z0,z1,[a,b,c,d],h){
  wideFloor(p,y,x0,a,z0,z1,h);wideFloor(p,y,b,x1,z0,z1,h);
  wideFloor(p,y,a,b,z0,c,h);wideFloor(p,y,a,b,d,z1,h);
}
export function buildShell(house) {
  const shell=at(house);shell.name='Architectural shell';
  const {halfWidth:w,z:d,attic:a,atticHalf:aw}=H;
  const base=coat('#46516a',.1);
  box(shell,base,0,.19,0,14.16,.38,6.5);
  box(shell,trimStone(),0,.39,0,14.17,.08,6.52);
  wideFloor(shell,lo,-w,w,-d,d,.15);
  perforated(shell,mid,-w,w,-d,d,stairClear[0].slice(3),.17);
  perforated(shell,up,-w,w,-d,d,stairClear[0].slice(3),.17);
  perforated(shell,a,-aw,aw,-d,d,stairClear[1].slice(3),.17);
  // Three cut edges form the dark, wood-lined profile in the references.
  for(const y of H.floors){
    box(shell,cutHi,0,y-.03,d+.008,14.10,.06,.054);
    box(shell,cut,0,y-.112,d+.012,14.12,.113,.061);
    box(shell,thin,0,y-.061,d+.047,14.10,.012,.017);
  }
  box(shell,cut,0,a-.084,d+.018,aw*2+.1,.174,.081);
  box(shell,thin,0,a-.021,d+.065,aw*2+.1,.025,.02);
  for(let level=0;level<3;level++){
    const y=H.floors[level], ceiling=H.floors[level+1]??H.attic;
    const height=ceiling-y-.14;
    for(const sign of [-1,1]){
      const x=sign*partition.x;
      for(const [z0,z1] of hallWalls)box(shell,seam,x,y+height/2,(z0+z1)/2,partition.thickness,height,z1-z0);
      const [z0,z1]=partition.door;
      const lintel=height-partition.head;
      box(shell,seam,x,y+partition.head+lintel/2,(z0+z1)/2,partition.thickness,lintel,z1-z0);
      box(shell,cut,x,y+height/2,d+.020,partition.thickness,height,.12);
      box(shell,cutHi,x,y+height/2,d+.085,.047,height,.019);
    }
  }
  for(const sign of [-1,1]){
    const x=sign*(w-.055);
    box(shell,cut,x,(lo+H.eave)/2,d+.022,.18,H.eave-lo,.15);
    box(shell,cutHi,x,(lo+H.eave)/2,d+.101,.048,H.eave-lo,.023);
    box(shell,cut,sign*aw,(a+roofY(aw))/2,d+.014,.14,roofY(aw)-a+.04,.144);
    box(shell,cutHi,sign*aw,(a+roofY(aw))/2,d+.096,.038,roofY(aw)-a,.025);
  }
  const windowCovers=buildCladding(shell);
  const chimney=buildRoof(shell);
  const door=porch(shell);
  return {windowCovers,chimney,setDoorOpen(open){door.rotation.y=open?-Math.PI/2:0;}};
}
function trimStone(){return coat('#718098',.08);}
function paneTex(c1,c2,scale){
  return texture((c,w,h)=>{
    const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,c1);gr.addColorStop(.54,c2);gr.addColorStop(1,c1);
    c.fillStyle=gr;c.fillRect(0,0,w,h);
    for(let i=1;i<14;i++){c.fillStyle=i%2?'rgba(255,231,191,.11)':'rgba(60,27,60,.1)';c.fillRect(i*w/14,0,w*.018,h);}
    const r=rand(8);for(let i=0;i<2800;i++){c.fillStyle=i%2?'rgba(255,248,225,.09)':'rgba(26,42,74,.09)';c.fillRect(r()*w,r()*h,1+r()*2,1);}
  },96,128);
}
const paneCache=new Map();
export const windowGlass=new T.MeshBasicMaterial({color:'#b6cbe0',transparent:true,opacity:.063,depthWrite:false,side:T.DoubleSide});
function outsideWindow(parent,covers,{x,y,width,height,theme,style},depth){
  const g=at(parent,x,y,depth);
  const warm=['#bd8c6a','#6c93c5','#915685','#689f96','#7b79ba','#ecab66'][theme];
  const hot=['#ffd09e','#b2dbf9','#edb6d4','#a7e4c6','#c3c1f9','#ffd9a6'][theme];
  const thick=coat('#23384d',.07),frame=coat('#9eacb9',.08), inner=coat('#768c9f',.10);
  if(!paneCache.has(theme)){
    const glazing=paneTex(warm,hot);
    paneCache.set(theme,coat('#ffffff',.20,{map:glazing,emissiveMap:glazing}));
  }
  for(const side of [-1,1]){
    const jamb=side*(width/2+.018);
    box(g,thick,jamb,height/2,.008,.16,height+.19,.13);
    box(g,frame,jamb,height/2,.068,.08,height+.12,.082);
  }
  for(const yy of [-.024,height+.025])box(g,frame,0,yy,.068,width+.14,.091,.081);
  plane(g,windowGlass,0,height/2,.034,width-.028,height-.028);
  box(g,inner,0,0,.133,width+.23,.077,.20);
  box(g,snow,0,.045,.157,width+.16,.035,.125);
  if(style==='grid')for(const yy of [height*.34,height*.67])box(g,inner,0,yy,.122,width,.033,.027);
  else if(style==='tall')box(g,inner,0,height*.64,.122,width,.038,.027);
  box(g,inner,0,height/2,.123,.039,height,.026);
  box(g,frame,0,height+.073,.097,width+.19,.066,.12);
  const view=at(covers,x,y,depth);
  plane(view,paneCache.get(theme),0,height/2,.086,width-.018,height-.021);
  wash(view,hot,0,height*.47,.130,width*2.17,height*1.67,.12);
}
function buildCladding(s){
  const {halfWidth:w,z:d,eave,ridge}=H;
  const back=at(s,0,0,-d,Math.PI);back.name='Rear elevations';
  const covers=at(s);covers.name='Window lighting for the cutaway';
  const sides=[-1,1].map(side=>at(s,side*w,0,0,side*Math.PI/2));
  function skin(group,half,z,windows,depth){
    function course(material,y0,y1,position,thickness){
      for(const [x0,x1,lo,hi] of wallRects(-half,half,y0,y1,windows)){
        box(group,material,(x0+x1)/2,(lo+hi)/2,position,x1-x0,hi-lo,thickness);
      }
    }
    course(plank,.47,eave,-.058,depth);
    const rows=43,step=(eave-.47)/rows;
    for(let j=0;j<rows;j++){
      const y=.47+j*step,m=j%6===0?blueHi:j%4===0?blue:plank;
      course(m,y+.008,y+step-.009,z,.047);
      course(seam,y,y+.009,z+.025,.012);
    }
    const paneGroup=at(covers,group.position.x,0,group.position.z,group.rotation.y);
    for(const window of windows)outsideWindow(group,paneGroup,window,z+.038);
  }
  skin(back,w,.046,facadeWindows.rear,.196);
  sides.forEach((group,i)=>skin(group,d-.005,.018,facadeWindows[i?'right':'left'],.15));
  const gable=new T.Shape();
  gable.moveTo(-w,eave);gable.lineTo(w,eave);gable.lineTo(0,ridge-.017);gable.closePath();
  const hole=new T.Path();
  hole.absarc(0,atticWindow.y,atticWindow.radius,0,Math.PI*2,true);
  gable.holes.push(hole);
  mesh(back,new T.ExtrudeGeometry(gable,{depth:.196,bevelEnabled:false,curveSegments:14}),blue,0,0,-.156);
  for(let j=0;j<Math.floor((ridge-eave)/.158);j++){
    const y=eave+j*.158+.068,x=(ridge-y-.07)*w/(ridge-eave);
    if(x<=.01)continue;
    const dy=Math.max(0,Math.abs(y-atticWindow.y)-.082);
    const gap=Math.sqrt(Math.max(0,atticWindow.radius**2-dy**2));
    const spans=gap>0?[[-x,-gap],[gap,x]]:[[-x,x]];
    for(const [lo,hi] of spans){
      if(hi<=lo)continue;
      box(back,j%3?blue:blueHi,(lo+hi)/2,y,.041,hi-lo,.144,.049);
      box(back,seam,(lo+hi)/2,y-.074,.068,hi-lo,.011,.012);
    }
  }
  for(const [i,g] of sides.entries()){
    const side=i===0?-1:1;
    g.name='Side elevation';
    box(g,blueHi,-d+.052,(eave+.5)/2,.059,.13,eave-.5,.075);
    box(g,blueHi,d-.052,(eave+.5)/2,.059,.124,eave-.5,.075);
    box(g,blueHi,0,.46,.069,2*d+.062,.109,.109);
    box(back,blueHi,side*(w-.065),(eave+.5)/2,.089,.14,eave-.5,.105);
  }
  const {y,radius}=atticWindow;
  const circle=at(back,0,y,.081);
  mesh(circle,new T.CircleGeometry(radius,36),windowGlass);
  tor(circle,white,0,0,.018,radius,.046);
  box(circle,white,0,0,.024,radius*2,.037,.038);box(circle,white,0,0,.024,.037,radius*2,.038);
  const roundCover=at(covers,0,y,-d-.081,Math.PI);
  mesh(roundCover,new T.CircleGeometry(radius,36),paneCache.get(5),0,0,.003);
  wash(roundCover,'#e6be99',0,0,.011,1.36,1.36,.16);
  const eg=at(back,0,.52,.048), outer=coat('#314b60',.11), wood=coat('#663a4d',.14);
  box(eg,white,0,1.02,.069,1.25,2.14,.12);
  box(eg,wood,0,1.01,.136,1.02,2.02,.056);
  for(const y of [.45,1.21])for(const x of [-.221,.221]){
    box(eg,outer,x,y,.171,.35,y<1?.62:.51,.032);
    box(eg,wood,x,y,.19,.28,y<1?.55:.44,.025);
  }
  box(eg,coat('#a3bfd6',.41),0,1.7,.174,.83,.34,.035);
  box(eg,outer,0,1.70,.199,.029,.34,.023);
  sphere(eg,M.gold,.355,.955,.213,.055,.041,.033,12);
  for(const i of [-1,1])lantern(eg,i*.92,1.45,.13,.61);
  box(back,trimStone(),0,.368,.49,1.73,.19,.73);
  box(back,trimStone(),0,.16,.92,1.82,.16,.54);
  return covers;
}
export function lantern(g,x,y,z,sz=1){
  const p=at(g,x,y,z);p.scale.setScalar(sz);
  box(p,M.iron,0,.06,0,.145,.21,.055);
  curve(p,M.bronze,[[0,.12,.018],[0,.21,.189],[0,.14,.285],[0,.012,.281]],.023,14);
  const a=at(p,0,-.11,.28),el=emit('#ffcb7d',2.1);
  box(a,el,0,0,0,.14,.215,.14);
  for(const q of [-1,1])for(const r of [-1,1])rod(a,M.iron,[q*.087,-.124,r*.087],[q*.087,.126,r*.087],.010);
  box(a,M.iron,0,-.127,0,.195,.043,.195);
  cyl(a,M.iron,0,.147,0,.052,.151,.091,4).rotation.y=Math.PI/4;
  sphere(a,M.bronze,0,.2,0,.032,.034,.032,10);
  glow(a,'#ffbc70',0,.01,.10,.86,.54);
  wash(p,'#ffb971',0,-.12,.033,1.08,1.2,.34);
}
function buildRoof(s){
  const {halfWidth:w,z:d,eave,ridge}=H;
  const slope=Math.atan2(ridge-eave,w), W=(w+.26)/Math.cos(slope);
  const underside=coat('#5b4949',.14);
  const shape=at(s);shape.name='Snow-covered gabled roof';
  const texturedSnow=snowMaterial(true);
  const sh=[shingles,coat('#2f495d',.08),coat('#3d5169',.08),coat('#2c4054',.1),coat('#374a5b',.08)];
  const rr=rand(10142);
  for(const side of [-1,1]){
    const roof=at(shape,0,ridge+.077,0);roof.rotation.z=-slope*side;
    box(roof,underside,side*W/2,-.027,-.063,W,.145,6.69);
    box(roof,shingles,side*W/2,.073,-.06,W,.06,6.79);
    const run=W/16;
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const pitch=6.77/16,z=-3.445+(j+.5+(i%2?.20:0))*pitch;
      const d=Math.min((z+pitch/2),3.324)-Math.max(z-pitch/2,-3.445);
      if(d<.011)continue;
      box(roof,sh[(rr()*sh.length)|0],side*run*(i+.5),.123,z,run-.014,.055,d-.008);
    }
    // Continuous snow skin with varied melt and a scalloped eave.
    const pos=[],nor=[],colors=[],ind=[], nx=36,nz=42;
    const whiteSnow=new T.Color('#bccce5'), shadowSnow=new T.Color('#6a88ac');
    for(let v=0;v<=nz;v++)for(let u=0;u<=nx;u++){
      const q=u/nx,z=-3.493+v/nz*6.805, roll=(Math.sin(v*.63+side)*.049+Math.sin(v*1.81)*.029);
      const edge=.94+roll, x=side*(W*q*edge-.104*(1-q)**8);
      const ridges=.023*Math.sin(v*.51+u*.29)+.025*Math.sin(u*.73-v*.86)+.013*Math.sin(v*2.01+u*1.31);
      pos.push(x,.178+(.121+ridges)*(Math.sin(q*Math.PI)*.69+.47),z+.035*Math.sin(u*.45)*Math.cos(v*.33));
      const c=whiteSnow.clone().lerp(shadowSnow,Math.max(0,q*.33+Math.sin(v*.67-u*.8)*.09));colors.push(c.r,c.g,c.b);
      const k=v*(nx+1)+u;
      if(u&&v){
        if(side<0)ind.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
        else ind.push(k-nx-2,k,k-nx-1,k-nx-2,k-1,k);
      }
    }
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(ind);geom.computeVertexNormals();
    mesh(roof,projectUV(geom,.80),texturedSnow);
    for(const z of [-3.435,3.356]){
      box(roof,cut,side*W/2,-.016,z,W+.12,.20,.152);
      box(roof,cutHi,side*W/2,.043,z+(z>0?.083:-.083),W+.11,.042,.035);
      box(roof,snow,side*W/2,.103,z+.012,W+.12,.050,.15);
    }
    box(roof,blueHi,side*(W-.012),-.005,-.007,.139,.198,6.89);
    for(let j=0;j<19;j++){
      const z=-3.23+j*.347,sz=.025+rr()*.074;
      if(j%5!==2)sphere(roof,snow,side*(W-.07),.165,z,.12,sz,.23,10);
    }
  }
  curve(shape,snow,Array.from({length:18},(_,i)=>[.011*Math.sin(i*.7),ridge+.352+Math.sin(i*.76)*.014,-3.43+i*.390]),.035,26);
  const ch=at(s,-5.46,roofY(-5.46)-.27,-1.51);
  const mortar=coat('#695763',.085),brick=['#66525c','#7b5960','#8b6466','#584b59','#94706e'].map(c=>coat(c,.077));
  box(ch,mortar,0,1.022,0,.66,2.044,.64);
  for(let j=0;j<15;j++){
    const y=.06+j*.138;
    for(const f of [-1,1])for(let i=0;i<2;i++){
      const x=(i-.5)*.32;
      box(ch,brick[(j*3+i*2+(f>0?1:0))%5],x,y,f*.33,.311,.122,.041);
      box(ch,brick[(j+i*3+(f>0?3:0))%5],f*.337,y,x,.043,.122,.304);
    }
  }
  const cap=trimStone();
  box(ch,M.dark,0,2.051,0,.42,.023,.38);
  for(const j of [-1,1]){
    box(ch,cap,0,2.105,j*.278,.81,.134,.215);
    box(ch,cap,j*.29,2.105,0,.23,.134,.342);
    box(ch,snow,0,2.203,j*.301,.84,.09,.16);
    box(ch,snow,j*.343,2.206,0,.15,.082,.48);
  }
  return at(ch,0,2.12,0);
}
function porch(s){
  const g=at(s,0,0,3.27);g.name='Burgundy entrance and snow-covered porch';
  const outer=coat('#45667e',.12), linen=coat('#d2c5bc',.15),door=coat('#7f2b43',.22),panel=coat('#ae4358',.20),floor=trimStone();
  const opening=foyerDoor.halfWidth;
  const sides=(material,y,z,width,h,depth)=>{
    for(const sign of [-1,1])box(g,material,sign*(width+opening)/2,y,z,width-opening,h,depth);
  };
  sides(outer,1.54,-.061,1.32,2.23,.18);
  for(let j=0;j<13;j++){
    const m=j%5===0?blueHi:plank,y=.48+j*.169;
    if(y<foyerDoor.head)sides(m,y,.044,1.325,.154,.057);
    else box(g,m,0,y,.044,2.65,.154,.057);
  }
  sides(linen,1.41,.071,.99,2.047,.118);
  box(g,linen,0,2.430,.082,1.96,.093,.115);
  const hinge=at(g,-.531,0,.158);
  const leaf=at(hinge,.531,0,-.158);
  box(leaf,door,0,1.43,.158,1.062,1.966,.113);
  for(const x of [-.787,.787]){
    box(g,coat('#a87073',.17),x,1.43,.16,.243,1.906,.048);
    box(g,emit('#f0af86',.75),x,1.43,.189,.159,1.73,.026);
    for(const y of [.845,1.25,1.655,2.06])box(g,linen,x,y,.209,.175,.03,.032);
    box(g,linen,x,1.43,.213,.035,1.76,.037);
    wash(g,'#ffae86',x,1.43,.231,.58,2.07,.19);
  }
  for(const x of [-.317,.317])box(leaf,panel,x,1.448,.225,.065,1.78,.017);
  for(const yy of [.74,1.22,1.63,2.068])box(leaf,panel,0,yy,.225,.62,.043,.018);
  for(const [y,h] of [[.964,.32],[1.429,.29],[1.855,.346]]){
    box(leaf,panel,0,y,.231,.50,h,.033);
    box(leaf,door,0,y,.253,.434,h-.067,.031);
  }
  box(leaf,M.gold,0,1.333,.271,.238,.058,.021);
  box(leaf,M.dark,0,1.338,.283,.175,.012,.007);
  sphere(leaf,M.gold,.40,1.24,.279,.050,.042,.038,14);
  box(g,floor,0,.415,.62,2.77,.188,1.50);
  box(g,plank,0,.534,.62,2.58,.077,1.39);
  box(g,floor,0,.275,1.443,2.44,.173,.45);
  box(g,floor,0,.103,1.816,2.57,.15,.43);
  for(const x of [-1.06,1.06]){
    box(g,cut, x,.597,1.18,.204,.17,.215);
    box(g,linen,x,1.626,1.18,.142,1.993,.155);
    box(g,blue,x,2.55,1.18,.211,.147,.203);
  }
  for(const x of [-1.12,1.12])lantern(g,x,1.66,.13,.68);
  const gp=at(g,0,2.46,.63);
  const pw=1.40,ph=.62,pd=1.24;
  poly(gp,plank,[[-pw,0],[pw,0],[0,ph]],.65,.095);
  const a=Math.atan2(ph,pw);
  for(const sign of [-1,1]){
    const rg=at(gp,0,ph+.034,0);rg.rotation.z=-sign*a;
    const l=pw/Math.cos(a);
    box(rg,shingles,sign*l*.51,.012,0,l*1.04,.108,pd+.29);
    box(rg,snow,sign*l*.5,.085,0,l*1.073,.075,pd+.35);
    const r=rand(sign>0?533:721);
    for(let j=0;j<6;j++)sphere(rg,snow,sign*l*(j+.41)/6,.104,.66,.26,.034+r()*.057,.15,11);
    box(rg,plank,sign*l*.5,.0,.788,l*.995,.111,.067);
  }
  hinge.userData.keepTransform=true;
  return hinge;
}
