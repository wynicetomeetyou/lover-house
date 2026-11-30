import {T,at,bake,mat,coat,emit,M,mesh,box,round,sphere,cyl,rod,tor,curve,outline,plane,texture,contact,glow,wash,rand,poly} from './kit.mjs';
import {sofa,table,chair,rug,lamp,wallLamp,chandelier,print,pleats,curtains,plant,book,vase} from './props.mjs';
import { H, roofY, stairClear, partition, hallWalls, spiralPoint, roomOffset, facadeWindows, atticWindow, wallRects } from './layout.mjs';
import { windowGlass } from './architecture.mjs';
import { roomLight } from './lighting.mjs';
import { fabric,timber } from './surfaces.mjs';

const roomStyles={
  green:['#376c50','#234b39','#76976d','#49684f','diamond','#53ff8a'],
  blue:['#38528f','#202e55','#7791ae','#454766','damask','#547cff'],
  orange:['#b87545','#815033','#d8a77e','#8d6247','stripe','#ff9c46'],
  red:['#8a2546','#520e2c','#9f6472','#6b2540','damask','#ff397b'],
  tank:['#3f86a1','#2a667b','#84b4c4','#46768b','tile','#45d2ff'],
  pink:['#a95c7f','#773657','#c87c9b','#78465f','stripe','#ff78bc'],
};
const lighting = {
  green:{fill:['#5dfb9e',.56],sources:[[-1.75,1.30,-1.97,'#b8ff86',8.5,4.35],[1.75,1.31,-1.96,'#aeff88',8.5,4.35],[.33,2.28,.49,'#23ed97',13,4.5]],furniture:[[.06,-1.99,1.61,.58,.44],[1.45,.9,.83,.78,.28],[-1.58,.62,.68,.66,.23]]},
  blue:{fill:['#5688ff',.63],sources:[[.0,1.9,.19,'#afcaff',10.5,4.4],[0,2.03,-2.11,'#3558ff',18,5.6],[-1.68,1.51,.91,'#ffd098',3.4,2.8],[2.37,1.54,1.65,'#ffcf8a',4.8,3.1]],furniture:[[0,.26,1.78,1.17,.41]]},
  orange:{fill:['#ffad5b',.57],sources:[[0,1.96,-.79,'#ffc176',9.8,4.9],[-.40,1.58,-2.5,'#ff9a4e',12.2,4.7],[2.10,1.21,.32,'#ffca87',5.6,3.45]],furniture:[[0,-2.4,2.1,.56,.33],[-2.17,-.64,.42,.41,.3]]},
  red:{fill:['#ff467e',.49],sources:[[0,1.96,.20,'#ffc0dc',8.1,4.65],[-2.05,1.71,-1.98,'#ff7599',6.2,3.9],[2.05,1.71,-1.98,'#ff859f',6.8,4.0],[0,1.44,-2.45,'#ff2359',16.6,4.9]],furniture:[[0,-1.98,1.41,.66,.49],[-1.52,.89,.75,.66,.42],[1.5,.89,.68,.68,.42],[0,-.05,.88,.47,.31]]},
  tank:{fill:['#46cfff',.67],sources:[[-.57,1.12,.63,'#58e9ff',8.1,3.05],[-1.2,2.58,-1.36,'#1eafff',15.5,5.25],[1.62,1.27,-1.84,'#2865ff',4.9,3.65]],furniture:[[-.53,.77,1.18,.91,.37]]},
  pink:{fill:['#ff8cbe',.55],sources:[[.59,2.95,.18,'#ffd0e0',10.5,5.2],[1.31,2.02,-2.21,'#ff48a9',12,4.4],[1.99,1.13,.57,'#ffc0c9',6,3.1],[-1.48,1.26,.72,'#ffadd2',3.2,2.9]],furniture:[[.94,-.56,1.35,1.0,.42],[-1.73,.7,.61,.62,.19]]}
};
const [lo,mid,up]=H.floors, ah=H.attic, A=H.atticHalf;
const zBack=-3.006, zFront=3.11;
const curtainColors={green:'#224e39',blue:'#293975',orange:'#a85936',red:'#6e203d',pink:'#a54875'};
const frontWindows={
  green:[[-1.11,.86,1.70,1.345],[1.12,.86,1.70,1.345]],
  blue:[[-1.24,1.04,1.36,1.19],[1.24,1.04,1.36,1.19]],
  orange:[[0,.88,2.18,1.36]],
  red:[[-1.15,1.04,1.26,1.17],[1.15,1.04,1.26,1.17]],
  tank:[[.85,1.06,1.95,1.16]],
  pink:[[0,.83,2.16,1.47]],
  landing:[[0,1.00,1.21,1.28]],
};
const exteriorFinish=timber('#344b64');
const wallCache=new Map();
function wallM(c,kind){
  const key=c+kind;if(wallCache.has(key))return wallCache.get(key);
  const t=texture((g,W,h)=>{
    g.fillStyle=c;g.fillRect(0,0,W,h);
    const r=rand(705);
    for(let i=0;i<11000;i++){g.fillStyle=i%2?'rgba(255,255,255,.075)':'rgba(0,0,0,.09)';g.fillRect(r()*W,r()*h,1+r()*2.6,1);}
    g.lineWidth=1;
    if(kind==='diamond'){
      for(let y=-24;y<h+35;y+=25)for(let x=-24;x<W+35;x+=29){
        g.strokeStyle='rgba(221,243,190,.28)';g.beginPath();g.moveTo(x,y-25);g.lineTo(x+14.5,y);g.lineTo(x,y+25);g.lineTo(x-14.5,y);g.closePath();g.stroke();
        g.fillStyle='rgba(230,244,192,.30)';g.beginPath();g.arc(x,y,2,0,6.3);g.fill();
      }
    } else if(kind==='damask'){
      for(let y=11;y<h;y+=36)for(let x=8;x<W;x+=31){
        g.strokeStyle='rgba(241,199,203,.19)';g.beginPath();g.moveTo(x,y-12);g.quadraticCurveTo(x+19,y,x,y+12);g.quadraticCurveTo(x-19,y,x,y-12);g.stroke();
        g.beginPath();g.moveTo(x-7,y);g.quadraticCurveTo(x+2,y-8,x+7,y);g.quadraticCurveTo(x-2,y+8,x-7,y);g.stroke();
      }
    } else if(kind==='tile'){
      g.strokeStyle='rgba(222,240,245,.2)';
      for(let y=0;y<h;y+=25){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=(y/25%2)*21;x<W;x+=42){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+25);g.stroke();}}
    } else {
      for(let x=0;x<W;x+=19){g.fillStyle='rgba(255,228,210,.09)';g.fillRect(x,0,5,h);g.fillStyle='rgba(60,18,22,.083)';g.fillRect(x+8,0,1,h);}
    }
  },384,256);
  const m=coat('#ffffff',.015,{map:t,roughness:.92});wallCache.set(key,m);return m;
}
function floorM(c,att=false){
  return coat('#ffffff',.013,{roughness:.71,map:texture((g,W,h)=>{
    const r=rand(83);
    g.fillStyle=c;g.fillRect(0,0,W,h);
    for(let y=0;y<h;y+=19){
      for(let x=-r()*105;x<W;){
        const len=57+r()*90;
        g.fillStyle=r()>.4?'rgba(255,212,190,.09)':'rgba(32,16,18,.14)';g.fillRect(x,y,len,18);
        g.fillStyle='rgba(25,14,17,.38)';g.fillRect(x,y,1,19);x+=len;
      }
      g.fillStyle='rgba(29,18,19,.29)';g.fillRect(0,y,W,1);
    }
    for(let i=0;i<2850;i++){g.fillStyle=i%2?'rgba(255,207,183,.13)':'rgba(38,22,40,.17)';g.fillRect(r()*W,r()*h,3+r()*22,1);}
  },512,384)});
}
export function buildRooms(b){
  const all=at(b);all.name='Room sets';
  const frontWalls=Array.from({length:4},(_,i)=>{
    const group=at(b);group.name='Walk-through front wall '+(i+1);
    return group;
  });
  const windowCovers=at(b);windowCovers.name='Window backdrops for the cutaway';
  const specs=[['green',-1,0],['blue',1,0],['orange',-1,1],['red',1,1],['tank',-1,2],['pink',1,2]];
  let aquarium;
  for(const [id,s,level] of specs){
    const y=H.floors[level],offset=s*roomOffset, wallHeight=y===up?2.60:2.525;
    const g=at(all,offset,y,0);g.name=id;
    const [wall,base,line,floor,pat,light]=roomStyles[id];
    const wm=wallM(wall,pat),bm=coat(base,.13),lm=coat(line,.13),fm=floorM(floor);
    roomLight(g,lighting[id]);
    plane(g,fm,0,.006,-.028,5.45,6.19,-Math.PI/2,0,21);
    const dado=(id==='red'||id==='blue')?.96:.22;
    const rear=at(g,0,0,zBack);
    const side=at(g,s*2.692,0,0,-s*Math.PI/2);
    finishWall(rear,-2.75,2.75,wallHeight,localWindows('rear',id,y,offset),wm,bm,lm,dado,curtainColors[id]);
    finishWall(side,zBack,zFront,wallHeight,localWindows(s<0?'left':'right',id,y),wm,bm,lm,dado,id==='pink'?curtainColors[id]:undefined);
    const backdrop=at(windowCovers,offset,y,zBack);
    for(const aperture of localWindows('rear',id,y,offset))windowBackdrop(backdrop,aperture);
    if(y!==up){
      const ceiling=coat(id==='blue'?'#7784ad':id==='red'?'#af8298':id==='green'?'#8d9d87':'#bd9874',.06);
      plane(g,ceiling,0,2.525,.018,5.46,6.21,Math.PI/2,0,10);
    }
    const innerWall=at(g,s*(partition.x+partition.thickness/2-roomOffset+.003),0,0,s*Math.PI/2);
    finishPartition(innerWall,wm,bm,lm,dado);
    const rimColor=coat(line,.20);
    box(g,rimColor,0,2.55,zBack+.045,5.5,.075,.085);
    box(g,rimColor,s*2.71,2.55,(zBack+zFront)/2,.075,.075,zFront-zBack);
    if(y===up){
      const pts=upperRoomGable(offset,s);
      poly(g,coat(wall,.045),pts,zBack-.013,.016);
    }
    wash(g,light,0,1.48,zBack+.015,5.17,2.56,.11);
    const details=({green,blue,orange,red,tank,pink}[id])(g);
    if(id==='tank')aquarium=details;
    const enclosure=at(frontWalls[level],offset,y,0);
    roomLight(enclosure,lighting[id]);
    const front=at(enclosure,0,0,3.15,Math.PI);
    finishWall(front,-2.759,2.759,wallHeight,frontOpenings(id),wm,bm,lm,id==='green'?.59:dado,curtainColors[id],true);
    if(y===up)poly(enclosure,coat(wall,.065),upperRoomGable(offset,s),3.069,.16);
  }
  buildHall(all,frontWalls,windowCovers);
  buildAttic(all,frontWalls[3]);
  return {frontWalls,windowCovers,aquarium};
}

function upperRoomGable(offset,s){
  const corner=(A-roomOffset)*s;
  const [left,right]=[corner,2.75*s].sort((a,b)=>a-b);
  const top=x=>roofY(offset+x)-up-.011;
  return [[left,2.596],[right,2.596],[right,top(right)],[left,top(left)]];
}

function localWindows(face,room,floorY,offset=0){
  return facadeWindows[face].filter(window=>window.room===room)
    .map(window=>({...window,x:-window.x-offset,y:window.y-floorY}));
}

function frontOpenings(room){
  return (frontWindows[room]??[]).map(([x,y,width,height])=>({x,y,width,height,style:'tall'}));
}

function finishWall(group,left,right,top,windows,paper,panels,trim,dado,curtain,front=false){
  const face=front ? .089 : 0;
  for(const [x0,x1,y0,y1] of wallRects(left,right,0,top,windows)){
    const w=x1-x0,h=y1-y0,x=(x0+x1)/2,y=(y0+y1)/2;
    if(front)box(group,exteriorFinish,x,y,0,w,h,.173);
    // Carry the same wallpaper pattern across the sill, lintel and jambs.
    const geometry=new T.PlaneGeometry(w,h,6,6);
    const uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(x0-left+uv.getX(i)*w)/(right-left),(y0+uv.getY(i)*h)/top);
    }
    mesh(group,geometry,paper,x,y,face);
  }
  panelWall(group,(left+right)/2,face+.008,right-left,panels,trim,dado);
  box(group,trim,(left+right)/2,top-.054,face+.017,right-left,.060,.061);
  for(const {x,y,width:w,height:h} of windows){
    const z=face+.025, glazingDepth=front?-.03:-.128;
    for(const sign of [-1,1]){
      box(group,panels,x+sign*(w/2-.012),y+h/2,(z+glazingDepth)/2,.055,h,.19);
      box(group,trim,x+sign*(w/2+.028),y+h/2,z,.085,h+.13,.052);
    }
    box(group,trim,x,y+h+.032,z,w+.14,.076,.055);
    round(group,trim,x,y-.024,z+.04,w+.18,.075,.21,.014);
    if(front){
      plane(group,windowGlass,x,y+h/2,glazingDepth,w-.02,h-.02);
      box(group,trim,x,y+h/2,glazingDepth+.021,.048,h,.050);
      box(group,trim,x,y+h*.53,glazingDepth+.021,w,.044,.048);
    }
    if(curtain)curtains(group,x,y-.018,z+.095,w+.35,h+.08,curtain,false);
  }
}

function finishPartition(wall,paper,base,trim,dado){
  for(const [start,end] of hallWalls){
    // World z advances in opposite directions on the two sides of the wall.
    const x=-Math.sign(wall.rotation.y)*(start+end)/2;
    plane(wall,paper,x,1.264,0,end-start,2.528,0,0,12);
    panelWall(wall,x,.012,end-start,base,trim,dado);
  }
  const [start,end]=partition.door;
  const direction=-Math.sign(wall.rotation.y);
  const doorWidth=end-start;
  const center=direction*(start+end)/2;
  plane(wall,paper,center,(2.528+partition.head)/2,0,doorWidth,2.528-partition.head,0,0,6);
  for(const side of [-1,1])box(wall,trim,center+side*(doorWidth/2+.016),partition.head/2,.018,.066,partition.head,.041);
  box(wall,trim,center,partition.head+.016,.018,doorWidth+.089,.064,.045);
}

function panelWall(g,x,z,width,bm,lm,height){
  box(g,bm,x,height/2,z,width,height,.032);
  box(g,lm,x,.058,z+.024,width,.11,.052);
  box(g,lm,x,height+.02,z+.025,width,.045,.052);
  if(height<.5)return;
  const n=Math.max(1,Math.floor(width/.81)), pitch=width/n;
  for(let j=0;j<n;j++){
    const q=x-width/2+pitch*(j+.5),ww=pitch-.12;
    box(g,lm,q,.508,z+.024,ww,.56,.023);
    box(g,bm,q,.508,z+.042,ww-.064,.49,.027);
  }
}
let backdropMaterial;
function windowBackdrop(group,{x,y,width,height}){
  if(!backdropMaterial)backdropMaterial=new T.MeshBasicMaterial({map:texture((c,W,D)=>{
    const a=c.createLinearGradient(0,0,0,D);
    a.addColorStop(0,'#173764');a.addColorStop(.68,'#3e689b');a.addColorStop(1,'#749ccd');
    c.fillStyle=a;c.fillRect(0,0,W,D);
    const r=rand(3);
    for(let k=0;k<10;k++){const x=r()*W,y=D*(.81+r()*.29),h=22+r()*45;c.fillStyle=k%2?'#315478':'#264464';c.beginPath();c.moveTo(x,y-h);c.lineTo(x-h*.32,y);c.lineTo(x+h*.32,y);c.fill();}
  },96,140)});
  plane(group,backdropMaterial,x,y+height/2,.008,width,height);
}
function drum(g,x,y,z,r,l,m,front=true){
  const o=at(g,x,y,z);
  const drumskin=coat('#dad2ac',.18), chrome=mat('#c1bdaf',{metalness:.55,roughness:.28});
  const body=cyl(o,m,0,0,0,r,r,l,32);
  if(front)body.rotation.x=Math.PI/2;
  const ax=front?'xy':'xz';
  for(let j of [-1,1]){
    const pos=front?[0,0,j*(l/2+.007)]:[0,j*(l/2+.007),0];
    const face=cyl(o,j===1&&front?coat('#283135',.14):drumskin,...pos,r*.966,r*.966,.019,32);
    if(front)face.rotation.x=Math.PI/2;
    tor(o,chrome,...pos,r,.017,ax);
  }
  for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a)*r,s=Math.sin(a)*r; if(front)rod(o,chrome,[c,s,-l*.41],[c,s,l*.41],.012);else rod(o,chrome,[c,-l*.41,s],[c,l*.41,s],.012);}
}
function cymbal(g,x,h,z,r){
  rod(g,M.iron,[x,0,z],[x,h,z],.024);
  for(let i=0;i<3;i++){const a=i*2.094;rod(g,M.iron,[x,.28,z],[x+Math.cos(a)*.23,.02,z+Math.sin(a)*.23],.018);}
  const o=at(g,x,h,z);o.rotation.z=.13;o.rotation.x=.09;
  cyl(o,M.gold,0,0,0,r*.93,r,.024,32);
  sphere(o,M.bronze,0,.013,0,r*.35,.047,r*.35,14);
  tor(o,M.gold,0,.009,0,r*.77,.008,'xz');sphere(o,M.iron,0,.062,0,.029,.023,.029,9);
}
function green(g){
  const c=[coat('#163e30',.055),coat('#315845',.06),coat('#acaf77',.06)];
  rug(g,-.1,.014,.23,4.42,4.25,['#497659','#afbd8a','#65845f']);
  sofa(g,.06,.02,-1.99,2.81,c);
  sofa(g,-1.58,.02,.62,.97,c,-.48);
  table(g,-.42,.018,-.5,1.43,.67,.45,coat('#765144',.15),M.wood,.08,true);
  vase(g,-.53,.474,-.52,.16,true);
  book(g,-.05,.475,-.55,.21,.038,.17,coat('#ba9459',.12),.3);
  for(const x of [-1.75,1.83]){
    table(g,x,.01,-2.22,.59,.51,.49,coat('#624735',.14),M.wood,0,true);
    lamp(g,x,.5,-2.22,.77,'#f0d292');
  }
  print(g,0,1.81,-2.941,.64,.59,'botanic');
  plant(g,-2.31,.014,-.53,1.13,'snow',47);
  const cabinet=at(g,-2.28,0,1.65,.08);
  round(cabinet,timber('#42352e'),0,.42,0,.59,.77,.39,.024);
  box(cabinet,fabric(coat('#353c36',.04)),0,.433,.202,.49,.61,.019);
  box(cabinet,timber('#785a44'),0,.749,.21,.49,.08,.026);
  for(let i=0;i<4;i++)sphere(cabinet,M.bronze,(i-1.5)*.094,.754,.227,.015,.016,.010,8);
  const drumG=at(g,1.45,.019,.9,-.16), k=coat('#285452',.16,{roughness:.28});
  drum(drumG,.08,.36,.16,.35,.437,k);
  drum(drumG,-.31,.84,.03,.174,.21,k,false);drum(drumG,.055,.91,-.067,.185,.24,k,false);
  drum(drumG,.49,.45,-.23,.252,.31,k,false);
  for(const x of [.3,.68])rod(drumG,M.iron,[x,.03,-.25],[x,.34,-.25],.02);
  cymbal(drumG,-.43,1.20,.02,.25);cymbal(drumG,.59,1.16,.075,.28);cymbal(drumG,.19,1.26,-.38,.24);
  cyl(g,coat('#173636',.16),1.58,.52,.1,.28,.24,.075);rod(g,M.iron,[1.58,.04,.1],[1.58,.52,.1],.042);
  const mantel=at(g,-2.56,0,-1.43,Math.PI/2);
  fireplace(mantel,'#503932',.8);
}
function blue(g){
  rug(g,.01,.014,.32,4.65,4.53,['#222f65','#b99c86','#5a66a7']);
  const royal=coat('#364e8f',.19), legs=coat('#805844',.16),top=coat('#5269a7',.17);
  table(g,0,.015,.26,3.34,1.42,.78,top,legs,0,true);
  for(let i=-1;i<=1;i++){
    chair(g,i*.91,.018,1.29,Math.PI,royal,legs);
    chair(g,i*.91,.018,-.78,0,royal,legs);
  }
  chair(g,-1.99,.016,.26,Math.PI/2,royal,legs);chair(g,1.99,.016,.26,-Math.PI/2,royal,legs);
  for(let i=-1;i<=1;i++)for(const sz of [-1,1]){
    cyl(g,M.white,i*.89,.800,.26+.43*sz,.096,.092,.014,18);
    tor(g,M.gold,i*.89,.813,.26+.43*sz,.087,.006,'xz');
    rod(g,M.gold,[i*.89+.135,.79,.26+.36*sz],[i*.89+.135,.79,.26+.51*sz],.009);
  }
  vase(g,0,.795,.26,.23);
  chandelier(g,0,2.52,.19,.53,'blue');
  for(const x of [-2.39,2.37])lamp(g,x,.014,1.72,1.50,'#f2d8a1');
  plant(g,2.32,.01,-2.17,1.47,'snow',61);
  const a=print(g,2.668,1.61,-1.44,.46,.63,'night');a.rotation.y=-Math.PI/2;
}
function orange(g){
  rug(g,.08,.014,.57,3.75,2.7,['#a17042','#e8b271','#8f5332'],true);
  const frame=timber('#bd7e52'),pad=fabric(coat('#c48a64',.055)),buff=fabric(coat('#d7ac83',.055));
  const arch=[];
  for(let i=0;i<=40;i++){const a=Math.PI*i/40;arch.push([Math.cos(a)*2.16,1.68+Math.sin(a)*.64,-2.613]);}
  outline(g,frame,arch,.056,false);
  for(const s of [-1,1])box(g,frame,s*2.16,1.169,-2.616,.093,1.02,.087);
  box(g,frame,0,.285,-2.385,4.31,.55,.74);
  round(g,buff,0,.59,-2.365,4.33,.18,.81,.052);
  for(let i=-2;i<=2;i++){const o=round(g,i%2?pad:buff,i*.76,.735,-2.5,.55,.191,.257,.055);o.rotation.x=-.28;}
  const rust=coat('#b75d3b',.16);
  chair(g,-2.17,.013,-.64,-.7,rust);
  table(g,-1.94,.013,-.11,.60,.56,.51,coat('#94704c',.17),M.wood,0,true);
  vase(g,-1.95,.529,-.10,.155);
  table(g,2.15,.013,.28,.48,.54,.55,rust,M.wood,0,true);lamp(g,2.15,.57,.28,.68,'#f8cb98');
  book(g,-1.84,.02,1.14,.27,.048,.21,coat('#4a7769',.14),.34);
  book(g,1.7,.022,1.29,.23,.036,.17,coat('#aa583f',.14),.74);
  sphere(g,M.bulb,0,1.959,-.79,.129,.135,.129);rod(g,M.gold,[0,2.58,-.79],[0,2.02,-.79],.014);
  glow(g,'#ffd096',0,1.96,-.65,1.29,.46);
  const pic=print(g,-2.658,1.63,-1.36,.43,.43); pic.rotation.y=Math.PI/2;
}
function fireplace(g,c,w=1.12,hearth=false){
  const m=coat(c,.18), stone=coat('#a37373',.15);
  box(g,stone,0,.06,.189,w+.16,.12,.58);
  box(g,M.dark,0,.39,.07,w*.63,.67,.11);
  for(const s of [-1,1]){box(g,m,s*w*.41,.44,.169,w*.2,.82,.32);box(g,stone,s*w*.34,.44,.294,.045,.77,.036);}
  box(g,m,0,.802,.171,w,.18,.36);round(g,stone,0,.921,.195,w+.13,.093,.45,.03);
  const ash=coat('#593d38',.1);
  for(let k=-1;k<=1;k++){rod(g,ash,[k*.083,.143,.29],[k*.05+.12,.198,.237],.035);sphere(g,emit(k===0?'#ffb668':'#c95a39',.75),k*.095,.17,.305,.052,.022,.036,8);}
  glow(g,'#f9a665',0,.21,.34,.47,.27);
  if(hearth){
    const brick=coat('#593238',.13),grout=coat('#43262e',.10);
    for(let row=0;row<6;row++){
      const y=.14+row*.083;
      box(g,brick,0,y,.133,w*.589,.075,.025);
      for(let k=-1;k<=1;k++){
        box(g,grout,(k+(row%2?.26:-.26))*.17,y,.148,.009,.073,.006);
      }
    }
    rod(g,ash,[-.22,.144,.373],[.18,.167,.255],.046);
    rod(g,ash,[-.17,.157,.243],[.21,.182,.372],.039);
    const ember=emit('#ff9a54',1.17),coal=emit('#d14f28',.65),r=rand(562);
    for(let n=0;n<15;n++){
      const s=.009+r()*.021;
      sphere(g,n%3?coal:ember,(r()-.5)*.41,.13+r()*.073,.234+r()*.171,s,s*.69,s,7);
    }
    wash(g,'#e88952',0,.27,.395,.75,.57,.14);
  }
}
function red(g){
  const c=['#54172e','#78203e','#a96980'].map(color=>new T.MeshPhysicalMaterial({
    color,emissive:color,emissiveIntensity:.045,sheen:.64,sheenRoughness:.76,sheenColor:new T.Color('#b45c79'),
  }));
  rug(g,.0,.014,.3,4.68,4.57,['#873046','#d48e9c','#c26779']);
  sofa(g,0,.022,-1.98,2.38,c);
  sofa(g,-1.52,.022,.89,1.03,c,-.83);sofa(g,1.50,.022,.89,1.03,c,.83);
  table(g,0,.022,-.05,1.8,.81,.46,coat('#4f293a',.16),M.gold,0,true);
  vase(g,-.22,.487,-.16,.22);
  const bottle=at(g,.34,.487,-.12);
  cyl(bottle,coat('#34263b',.08,{roughness:.27}),0,.108,0,.052,.066,.214,12);
  cyl(bottle,M.bronze,0,.231,0,.023,.033,.102,10);
  cyl(bottle,coat('#bb7a84',.08),0,.098,0,.061,.065,.067,12);
  const confetti=rand(965);
  const glints=[coat('#aa5572',.08),coat('#c99773',.07),coat('#d8a9b2',.06)];
  for(let i=0;i<34;i++){
    const x=(confetti()-.5)*4.2,z=1.13+confetti()*1.39;
    const sliver=plane(g,glints[i%3],x,.027,z,.012+confetti()*.023,.02,-Math.PI/2);
    sliver.rotateZ(confetti()*6.28);
  }
  for(const j of [-1,1]){
    cyl(g,M.white,j*.55,.489,-.04,.081,.066,.026,16);
    sphere(g,coat('#9e617a',.27),j*.55,.532,-.04,.044,.05,.043);
    lamp(g,j*2.12,.01,-2.01,1.72,'#ffd2bd','bowl');
  }
  const fp=at(g,2.62,0,-.56,-Math.PI/2);fireplace(fp,'#462339',1.12,true);
  const top=print(g,2.669,1.49,-.52,.59,.43,'roses');top.rotation.y=-Math.PI/2;
  chandelier(g,0,2.57,.19,.45);
  const points=[];
  for(let i=0;i<=12;i++){const a=i/12,x=-1.99+a*3.98,y=1.84-.31*Math.sin(a*Math.PI);points.push([x,y,-2.662]);sphere(g,M.bulb,x,y-.04,-2.645,.026,.025,.031,8);}
  curve(g,M.bronze,points,.009,24);
  plant(g,-2.31,.015,-.47,.72,'leaves',75);
}
function tank(g){
  const stand=coat('#39798a',.21), edge=coat('#93d1d9',.26,{metalness:.12}), glass=M.glass;
  const a=at(g,-.53,0,.77);
  round(a,stand,0,.084,0,2.26,.167,1.86,.067);
  const profile=[[0,.17],[.54,.17],[.71,.23],[.88,.39],[1.005,.66],[1.05,.95],[1.01,1.22],[.9,1.43],[.77,1.60],[.69,1.66]];
  const lat=(m,pts)=>mesh(a,new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),64),m);
  const outer=lat(glass,profile);outer.renderOrder=10;
  const insideGlass=new T.MeshPhysicalMaterial({
    color:'#9de1e9',roughness:.22,clearcoat:.35,opacity:.075,transparent:true,depthWrite:false,side:T.BackSide,
  });
  lat(insideGlass,profile.map(([x,y])=>[Math.max(0,x-.032),y])).renderOrder=8;
  const aq=new T.MeshPhysicalMaterial({color:'#2177a0',emissive:'#198cca',emissiveIntensity:.15,transparent:true,opacity:.32,side:T.FrontSide,roughness:.14,depthWrite:false});
  const waterline=1.335;
  lat(aq,[[0,.19],[.54,.19],[.69,.245],[.86,.408],[.985,.67],[1.026,.94],[.994,1.21],[.946,waterline],[0,waterline]]).renderOrder=9;
  tor(a,coat('#6ec5dc',.25,{metalness:.23}),0,1.657,0,.69,.028,'xz');
  const meniscus=new T.MeshBasicMaterial({color:'#8ad5e8',transparent:true,opacity:.46,depthWrite:false});
  tor(a,meniscus,0,waterline-.001,0,.946,.006,'xz').renderOrder=9.5;
  const rock=[coat('#324e69',.18),coat('#496781',.15),coat('#647c87',.17)];
  const R=rand(45);
  for(let i=0;i<24;i++){const theta=R()*6.28,r=R()*.67;const q=.035+R()*.093;sphere(a,rock[i%3],r*Math.cos(theta),.215+q*.15,r*Math.sin(theta),q*1.2,q*.54,q,8);}
  const swayReeds=aquariumReeds(a,g.userData.roomLight,R);
  const castle=coat('#567886',.17);box(a,castle,.36,.376,-.15,.29,.31,.31);
  for(const x of [.23,.48]){cyl(a,castle,x,.451,-.145,.08,.08,.42,8);cyl(a,edge,x,.71,-.145,0,.108,.15,7);}
  // These partial reflections follow the curved glass rather than outlining the whole bowl.
  const shine=new T.MeshBasicMaterial({color:'#a0ecff',transparent:true,opacity:.31,depthWrite:false});
  curve(a,shine,[[.55,.36,.59],[.68,.62,.71],[.71,.97,.74],[.67,1.23,.66],[.58,1.43,.58]],.018,26).renderOrder=11;
  curve(a,shine,[[-.66,.61,.69],[-.75,.86,.69],[-.69,1.13,.7]],.011,18).renderOrder=11;
  const l=at(g,.75,.013,.38,-.19);
  for(const s of [-1,1])curve(l,edge,[[0,0,s*.19],[-.27,1.44,s*.19],[-.46,1.73,s*.19],[-.70,1.65,s*.19]],.023,24);
  for(let k=1;k<=6;k++){const q=k/7;rod(l,edge,[-.27*q,q*1.44,-.19],[-.27*q,q*1.44,.19],.021);}
  const vanity=coat('#478797',.19);round(g,vanity,-2.07,.43,-1.88,.83,.86,.62,.042);
  for(const y of [.32,.62])box(g,edge,-2.07,y,-1.557,.43,.025,.043);
  print(g,-1.97,1.65,-2.934,.49,.67,'night');
  const d=at(g,1.66,0,-2.922);interiorDoor(d,coat('#357789',.17),edge);
  wallLamp(g,-.94,1.77,-2.94,'#a3e9ff');
  plant(g,2.28,.014,-2.12,.89,'snow');

  const fish=aquariumFish(a),updateWater=aquariumWater(a,waterline);
  return {sizeIn:fish.sizeIn,update(time){fish.update(time);updateWater(time);swayReeds(time);}};
}

function aquariumReeds(bowl,roomLight,random){
  const reeds=at(bowl);
  reeds.name='Aquarium reeds';
  reeds.userData.roomLight=roomLight;
  const colors=['#3e9277','#63a785'].map(color=>coat(color,.22));
  for(let i=0;i<8;i++){
    const x=-.48+(i%3)*.11,z=-.255+i*.046,midY=.41+random()*.31;
    curve(reeds,colors[i%2],[[x,.25,z],[x-.07,midY,z+.02],[x+.08,midY+.23,z-.024]],.022,15);
  }
  bake(reeds);
  reeds.userData.keepTransform=true;
  const parts=reeds.children.map(({geometry})=>{
    const vertex=geometry.attributes.position;
    const rest=vertex.array.slice();
    const bend=new Float32Array(rest.length);
    for(let i=0;i<rest.length;i+=3){
      const height=T.MathUtils.clamp((rest[i+1]-.288)/.66,0,1);
      const phase=rest[i]*1.8+rest[i+2]*5.4-height*.82;
      const flex=height*height;
      bend[i]=flex*Math.cos(phase);
      bend[i+1]=flex*Math.sin(phase);
      bend[i+2]=flex;
    }
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius+=.03;
    vertex.setUsage(T.DynamicDrawUsage);
    return {vertex,rest,bend};
  });

  let lastTime;
  return time=>{
    if(time===lastTime)return;
    lastTime=time;
    const current=Math.sin(time*.91),lag=Math.cos(time*.91);
    const drift=.0045*Math.sin(time*1.29+.8);
    for(const {vertex,rest,bend} of parts){
      for(let i=0;i<rest.length;i+=3){
        // The tips respond at slightly different times while the roots stay put.
        const side=current*bend[i]+lag*bend[i+1];
        const depth=lag*bend[i]-current*bend[i+1];
        vertex.array[i]=rest[i]+.021*side+drift*bend[i+2];
        vertex.array[i+2]=rest[i+2]+.010*depth;
      }
      vertex.needsUpdate=true;
    }
  };
}

function aquariumWater(bowl,waterline){
  const cycle=6.8;
  const sourceX=.59,sourceZ=-.33,sourceY=.305;
  const random=rand(1864);
  const smooth=T.MathUtils.smoothstep,wrap=T.MathUtils.euclideanModulo;
  const bubbleMap=texture((ctx)=>{
    const rim=ctx.createRadialGradient(48,48,22,48,48,46);
    rim.addColorStop(0,'rgba(178,232,252,0)');
    rim.addColorStop(.49,'rgba(178,232,252,.10)');
    rim.addColorStop(.66,'rgba(210,245,255,.71)');
    rim.addColorStop(.83,'rgba(158,219,250,.33)');
    rim.addColorStop(1,'rgba(158,219,250,0)');
    ctx.fillStyle=rim;ctx.fillRect(0,0,96,96);
    ctx.beginPath();ctx.arc(48,48,37,3.57,4.58);
    ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='rgba(247,253,255,.86)';ctx.stroke();
  },96);
  const bubbles=[0,.51,1.22,2.06,2.61,3.56,4.46,5.47,6.15].map(offset=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:bubbleMap,transparent:true,depthWrite:false}));
    sprite.renderOrder=8.5; // The water is drawn over the transparent rims.
    bowl.add(sprite);
    return {sprite,offset,rise:4.55+random()*1.18,size:.023+random()*.020,phase:random()*Math.PI*2};
  });
  const ripples=[0,3,6].map((index,i)=>{
    const material=new T.MeshBasicMaterial({color:'#b7edff',transparent:true,depthWrite:false});
    const wave=tor(bowl,material,sourceX,waterline+.002,sourceZ,.23,.0041,'xz',Math.PI*(1.32+i*.12));
    wave.rotateZ(.46+i*1.14);
    wave.renderOrder=9.5;
    const {offset,rise,phase}=bubbles[index];
    return {wave,pop:offset+rise,phase};
  });

  return time=>{
    for(const {sprite,offset,rise,size,phase} of bubbles){
      const progress=wrap(time-offset,cycle)/rise;
      sprite.visible=progress<1;
      if(!sprite.visible)continue;
      const drift=time*1.57+phase;
      const sway=smooth(progress,0,.28);
      const heightProgress=progress*(.81+.19*progress);
      sprite.position.set(sourceX+.030*Math.sin(drift)*sway,
        T.MathUtils.lerp(sourceY,waterline-.014,heightProgress),
        sourceZ+.025*Math.sin(drift*.79+phase)*sway);
      const diameter=size*(.78+.22*progress);
      sprite.scale.set(diameter,diameter*1.08,1);
      sprite.material.opacity=.62*smooth(progress,0,.12)*(1-smooth(progress,.91,1));
    }
    for(const {wave,pop,phase} of ripples){
      const age=wrap(time-pop,cycle);
      const progress=age/2.35;
      wave.visible=progress<1;
      if(!wave.visible)continue;
      const drift=(time-age)*1.57+phase;
      wave.position.x=sourceX+.030*Math.sin(drift);
      wave.position.z=sourceZ+.025*Math.sin(drift*.79+phase);
      const radius=.16+.84*progress;
      wave.scale.set(radius,radius*.88,1);
      wave.material.opacity=.24*smooth(progress,0,.20)*(1-smooth(progress,.32,1));
    }
  };
}

function aquariumFish(bowl){
  const school=at(bowl);
  school.name='Goldfish swimming in the glass bowl';
  school.userData.keepTransform=true;
  const scales=['#ffbb6e','#efa457','#ffe1a2','#f58c54','#ffc47c'].map(color=>coat(color,.45,{roughness:.43}));
  const tracks=[
    {width:.60,depth:.31,centerZ:.08,level:1.075,bob:.041,phase:.42,size:1},
    {width:.54,depth:.15,centerZ:.36,level:.858,bob:.028,phase:1.89,size:.88},
    {width:.47,depth:.35,centerZ:.10,level:1.180,bob:.036,phase:2.93,size:.79},
    {width:.42,depth:.15,centerZ:.40,level:.745,bob:.029,phase:4.19,size:.97},
    {width:.56,depth:.24,centerZ:.19,level:1.065,bob:.031,phase:5.19,size:.86},
  ];
  const fish=tracks.map((track,i)=>{
    const swimmer=at(school);
    swimmer.rotation.order='YXZ';
    swimmer.scale.setScalar(track.size);
    const body=at(swimmer);
    sphere(body,scales[i],.006,0,0,.110,.049,.036,12);
    poly(body,scales[i],[[-.068,.025],[-.041,.068],[.036,.038]],-.003,.006);
    for(const side of [-1,1])sphere(body,M.dark,.065,.014,side*.029,.010,.011,.008,7);
    bake(body);
    const tail=at(swimmer,-.084,0,0);
    poly(tail,scales[i],[[.008,.010],[-.111,.061],[-.079,.006],[-.117,-.046],[.008,-.010]],-.004,.008);
    return {swimmer,tail,track};
  });

  const viewProjection=new T.Matrix4(),frustum=new T.Frustum();
  const waterBounds=new T.Sphere(new T.Vector3(0,.86,.04),1.04),worldBounds=new T.Sphere();
  const viewCenter=new T.Vector3();
  return {
    update(time){
      for(const {swimmer,tail,track} of fish){
        // The deeper arcs clear the plants and castle. Lower fish stay in front of them.
        const {phase}=track;
        const angle=time*.63+phase+.15*Math.sin(time*.70+phase);
        const alongX=-track.width*Math.sin(angle),alongZ=track.depth*Math.cos(angle);
        const tide=angle*2+phase;
        swimmer.position.set(track.width*Math.cos(angle),track.level+track.bob*Math.sin(tide),
          track.centerZ+track.depth*Math.sin(angle));
        swimmer.rotation.set(.077*Math.sin(angle+phase),Math.atan2(-alongZ,alongX),
          .61*Math.atan2(2*track.bob*Math.cos(tide),Math.hypot(alongX,alongZ)));
        tail.rotation.y=.47*Math.sin(time*(10.2+phase*.27)+phase*2.1);
      }
    },
    sizeIn(camera,pixelHeight){
      worldBounds.copy(waterBounds).applyMatrix4(school.matrixWorld);
      frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!frustum.intersectsSphere(worldBounds))return 0;
      const viewZ=viewCenter.copy(worldBounds.center).applyMatrix4(camera.matrixWorldInverse).z;
      const projection=camera.projectionMatrix.elements;
      const depth=projection[11]*viewZ+projection[15];
      return pixelHeight*Math.abs(projection[5])*worldBounds.radius/Math.max(.1,depth);
    },
  };
}
function interiorDoor(g,panel,trim){
  box(g,trim,0,1.007,0,.91,2.02,.099);
  box(g,panel,0,1.008,.055,.79,1.94,.073);
  for(const y of [.43,1.3])for(const x of [-.175,.175]){
    box(g,trim,x,y,.095,.28,y>.6?.78:.49,.026);
    box(g,panel,x,y,.109,.24,y>.6?.72:.43,.021);
  }
  sphere(g,M.gold,.275,1.01,.142,.039,.039,.032,12);
}
function pink(g){
  rug(g,.02,.014,0,4.66,4.55,['#8c405f','#e99fbc','#b7698a']);
  const a=at(g,.94,.016,-.56,-Math.PI/2+.06);
  const frame=fabric(coat('#8a355e',.045)),sheet=fabric(coat('#db92a8',.04)),quilt=fabric(coat('#a54773',.04)),light=fabric(coat('#efb3c6',.04));
  for(const i of [-1,1])for(const j of [-1,1])rod(a,frame,[i*.69,0,j*1.04],[i*.69,.24,j*1.04],.045);
  round(a,frame,0,.286,0,1.59,.33,2.38,.087);
  round(a,sheet,0,.502,.009,1.55,.236,2.28,.075);
  round(a,quilt,0,.588,.27,1.57,.135,1.67,.052);
  const seam=coat('#bc6c92',.042);
  for(let i=-5;i<=5;i++){
    const x=i*.132;
    curve(a,seam,[[x,.648,-.54],[x,.655,-.33],[x,.657,.39],[x,.652,.86],[x,.617,1.10]],.005,11);
  }
  for(const z of [-.21,.18,.57,.93])curve(a,seam,[[-.744,.64,z],[-.63,.654,z],[0,.658,z],[.63,.654,z],[.744,.64,z]],.005,10);
  const throwCloth=coat('#e4a9c4',.025,{side:T.DoubleSide});
  pleats(a,-.11,.38,1.105,.68,.272,fabric(throwCloth),'plain');
  round(a,frame,0,.764,-1.15,1.65,1.18,.157,.084);
  round(a,quilt,0,.93,-1.042,1.46,.7,.109,.057);
  for(let i=-1;i<=1;i++)sphere(a,sheet,i*.42,.96,-.978,.026,.026,.016,9);
  for(const x of [-.39,.39]){
    const o=round(a,light,x,.672,-.795,.63,.177,.39,.083);o.rotation.x=-.12;
  }
  const pp=round(a,frame,.04,.741,-.54,.34,.133,.28,.065);pp.rotation.y=.22;
  for(const z of [-1.64,.58]){table(g,1.98,.016,z,.53,.49,.54,sheet,M.gold,0,true);lamp(g,1.98,.57,z,.55,'#ffb8ce');}
  const d=at(g,-1.69,0,-2.92);interiorDoor(d,frame,sheet);
  const vt=at(g,-1.73,0,.7,.18);
  table(vt,0,.012,0,1.02,.48,.83,sheet,M.gold);chair(vt,0,.012,.59,Math.PI,quilt,M.gold,{s:.76});
  const mirror=mesh(vt,new T.CircleGeometry(.295,40),coat('#c999bb',.30,{metalness:.21,roughness:.16}),0,1.182,-.163);mirror.scale.x=.78;
  tor(vt,M.gold,0,1.18,-.15,.296,.019).scale.x=.78;
  rod(vt,M.gold,[0,.82,-.16],[0,.92,-.16],.025);
  vase(vt,.35,.846,.042,.11,false);
  chandelier(g,.59,roofY(4.74)-up-.09,.18,.79);
  round(g,quilt,-1.0,.215,-.68,.60,.28,.47,.095);
  for(const x of [-1.21,-.79])for(const z of [-.82,-.54])rod(g,M.gold,[x,.022,z],[x,.10,z],.02);
}
function floorEntry(g){
  const cream=coat('#ae8d81',.15),walnut=coat('#503438',.15);
  plane(g,floorM('#604952'),0,.005,-.03,2.38,6.17,-Math.PI/2);
  plane(g,wallM('#65526b','stripe'),0,1.22,-3.004,2.43,2.43);
  panelWall(g,0,-2.986,2.4,walnut,cream,.70);
  table(g,0,.014,-2.71,1.08,.45,.80,walnut,M.wood);
  vase(g,.30,.819,-2.73,.17);
  print(g,0,1.56,-2.93,.52,.65,'roses');
  wallLamp(g,-.79,1.76,-2.93);
  rug(g,0,.013,1.06,1.28,2.51,['#5a4156','#a78483','#72566b']);
}
function buildHall(p,frontWalls,windowCovers){
  const entry=at(p,0,lo,0);
  floorEntry(entry);
  const base=at(p,0,mid,0);base.name='Spiral staircase and landing';
  roomLight(base,{fill:['#9ba8ff',.32],sources:[[.0,2.17,-1.4,'#c0c4ff',5.0,3.9],[-.85,1.83,-2.65,'#ffc18b',3.1,2.8]]});
  const trim=coat('#b2a9bc',.24), iron=coat('#938da9',.22,{metalness:.19});
  const hallPaper=wallM('#574c63','tile');
  const hallBase=coat('#423744',.12);
  const rearLanding=localWindows('rear','landing',mid);
  finishWall(at(base,0,0,zBack),-1.22,1.22,2.525,rearLanding,hallPaper,hallBase,trim,.67);
  for(const aperture of rearLanding)windowBackdrop(at(windowCovers,0,mid,zBack),aperture);
  finishWall(at(frontWalls[1],0,mid,3.15,Math.PI),-1.39,1.39,2.525,frontOpenings('landing'),hallPaper,hallBase,trim,.67,undefined,true);
  for(const side of [-1,1])wallLamp(base,side*.86,1.81,-2.92,'#ffdcaf');
  const ceiling=coat('#8b8599',.075);
  const atmosphere={fill:['#cab8e4',.22],sources:[[.71,1.85,-2.49,'#ffd1a8',2.5,4.4]]};
  roomLight(entry,atmosphere);
  const [,,,x0,x1,z0,z1]=stairClear[0];
  for(const space of [entry,base]){
    const spans=[[-1.21,x0,-3.02,3.13],[x1,1.21,-3.02,3.13],[x0,x1,-3.02,z0],[x0,x1,z1,3.13]];
    for(const [left,right,back,front] of spans)plane(space,ceiling,(left+right)/2,2.524,(back+front)/2,right-left,front-back,Math.PI/2,0,6);
    for(const side of [-1,1]){
      const inner=at(space,side*(partition.x-partition.thickness/2-.003),0,0,-side*Math.PI/2);
      finishPartition(inner,hallPaper,hallBase,trim,.67);
    }
  }
  for(const level of [entry,base])buildSpiral(level,trim,iron);
  const closet=at(p,0,up,0);closet.name='Wardrobe and attic access';
  roomLight(closet,{fill:['#ffab68',.4],sources:[[.72,2.12,-2.60,'#ffb574',10.6,4.3],[-.16,2.02,.8,'#ffc78a',4.2,4.25]]});
  const deep=timber('#664539'),oak=timber('#a5744c');
  const wardrobePaper=wallM('#947153','stripe'),rearCloset=localWindows('rear','closet',up);
  finishWall(at(closet,0,0,zBack),-1.24,1.24,2.60,rearCloset,wardrobePaper,deep,oak,.67);
  for(const aperture of rearCloset)windowBackdrop(at(windowCovers,0,up,zBack),aperture);
  finishWall(at(frontWalls[2],0,up,3.15,Math.PI),-1.39,1.39,2.60,[],wardrobePaper,deep,oak,.67,undefined,true);
  const [,,,ax0,ax1,az0,az1]=stairClear[1];
  for(const [left,right,back,front] of [[-1.22,ax0,-3.02,3.13],[ax1,1.22,-3.02,3.13],[ax0,ax1,-3.02,az0],[ax0,ax1,az1,3.13]]){
    plane(closet,oak,(left+right)/2,2.501,(back+front)/2,right-left,front-back,Math.PI/2,0,5);
  }
  box(closet,deep,0,.31,-2.52,2.22,.62,.76);
  box(closet,oak,0,.655,-2.52,2.24,.095,.79);
  for(const x of [-.817,-.273,.273,.817]){
    box(closet,oak,x,.39,-2.116,.49,.29,.038);
    box(closet,M.gold,x,.415,-2.084,.118,.03,.022);
  }
  box(closet,oak,0,1.97,-2.63,2.31,.073,.67);
  rod(closet,M.gold,[-1.05,1.75,-2.43],[1.05,1.75,-2.43],.022);
  const wear=['#d6a65b','#966c42','#edbd73','#9b5c47','#a88971'].map(x=>coat(x,.21,{side:T.DoubleSide}));
  for(let j=0;j<13;j++){
    const x=(j-6)*.152,h=.60+(j%4)*.091;
    const g=at(closet,x,0,-2.43,.24+(j%3)*.12);
    outline(g,M.bronze,[[0,1.744,0],[-.1,1.61,-.10],[.1,1.61,-.1]],.01);
    pleats(g,0,1.61-h,-.086,.175,h,wear[j%5]);
  }
  for(const side of [-1,1]){
    const face=at(closet,side*(partition.x-partition.thickness/2-.003),0,0,-side*Math.PI/2);
    finishPartition(face,wallM('#796263','stripe'),deep,oak,.67);
  }
  for(const i of [-1,1])rod(closet,oak,[-.26+i*.284,.014,1.41],[.227+i*.284,2.75,-.885],.043);
  for(let j=1;j<=10;j++){
    const q=j/11,x=-.26+.487*q,z=1.41-q*2.295;
    rod(closet,oak,[x-.28,q*2.75,z],[x+.28,q*2.75,z],.032);
  }
  wallLamp(closet,.76,2.13,-2.95,'#ffd0a1');
  wash(closet,'#ffb36f',0,1.44,-2.95,2.45,2.45,.36);
}
function buildSpiral(base,trim,iron){
  const [,cz]=stairClear[0];
  cyl(base,trim,0,1.41,cz,.071,.071,2.82,15);
  const rail=[];
  const risers=18;
  for(let j=0;j<=risers;j++){
    const progress=j/risers, y=progress*2.70;
    const [x,z]=spiralPoint(progress,1.051);
    if(j>0){
      const tread=at(base,0,y-.044,cz,-Math.PI/2+progress*Math.PI*2);
      round(tread,iron,.59,0,0,.95,.085,.38,.025);
      box(tread,trim,.59,.048,0,.94,.014,.36);
      rod(tread,trim,[1.051,.024,0],[1.051,.70,0],.019);
    }
    rail.push([x,y+.66,z]);
  }
  curve(base,trim,rail,.027,78);
  box(base,iron,0,2.665,.985,.70,.07,.46);
}

function buildAttic(p,frontWalls){
  const g=at(p,0,ah,0);g.name='Attic screening room';
  roomLight(g,{fill:['#ad8fe8',.22],sources:[[-2.66,1.27,-.93,'#ffb770',7.2,3.75],[0,1.26,-1.91,'#a694ff',6.8,4.25],[2.8,.92,-.55,'#77cea7',4.2,3.3]],furniture:[[-2.1,-.48,.68,.65,.33],[2.40,-1.26,.82,.56,.38]]});
  const wall=timber('#4f3633'),wood=timber('#8c684f'),slat=timber('#604339'),warm=coat('#a67e64',.08);
  const eh=roofY(A)-ah;
  const outline=[[-A,0],[A,0],[A,eh],[0,H.ridge-ah-.035],[-A,eh]];
  const rear=new T.Shape();
  outline.forEach(([x,y],i)=>i?rear.lineTo(x,y):rear.moveTo(x,y));
  rear.closePath();
  const {radius,y:windowY}=atticWindow;
  const roundHole=new T.Path();
  roundHole.absarc(0,windowY-ah,radius,0,Math.PI*2,true);rear.holes.push(roundHole);
  mesh(g,new T.ExtrudeGeometry(rear,{depth:.044,bevelEnabled:false,curveSegments:14}),wall,0,0,-3.048);
  tor(g,wood,0,windowY-ah,-2.995,radius,.039);
  poly(at(frontWalls,0,ah,0),wall,outline,3.026,.18);
  for(let i=0;i<19;i++){
    const y=.094+i*.15;if(y>=H.ridge-ah)break;
    const dy=Math.max(0,Math.abs(y-(windowY-ah))-.016);
    const gap=Math.sqrt(Math.max(0,radius**2-dy**2));
    const x=Math.min(A,(H.ridge-ah-y)*(H.halfWidth/(H.ridge-H.eave)));
    if(gap===0)box(g,slat,0,y,-2.982,2*x,.027,.028);
    else if(x>gap)for(const sign of [-1,1])box(g,slat,sign*(x+gap)/2,y,-2.982,x-gap,.027,.028);
    box(frontWalls,slat,0,ah+y,3.016,2*x,.027,.028);
  }
  for(const k of [-1,1]){
    box(g,wall,k*(A-.057),eh*.5,-.012,.115,eh,6.16);
    for(let x=0;x<3;x++)box(g,slat,k*(A-.119),.18+x*.42,-.014,.038,.039,6.18);
    rod(g,wood,[0,H.ridge-ah-.09,-2.875],[k*A,eh-.08,-2.875],.068,.068,4);
    rod(g,wood,[k*(A-.12),.01,-1.32],[k*(A-.12),eh,-1.32],.072,.072,4);
  }
  const sf=floorM('#79503f',true), hole=stairClear[1].slice(3);
  const rect=(x0,x1,z0,z1)=>plane(g,sf,(x0+x1)/2,.003,(z0+z1)/2,x1-x0,z1-z0,-Math.PI/2,0,10);
  rect(-A+.1,hole[0],-3.008,3.09);rect(hole[1],A-.1,-3.008,3.09);
  rect(hole[0],hole[1],-3.008,hole[2]);rect(hole[0],hole[1],hole[3],3.09);
  for(const x of [-2.17,2.17])rod(g,M.wood,[x,.02,2.85],[x,.05,2.89],.035);
  rod(g,M.wood,[-1.095,.21,-2.19],[-1.095,2.13,-2.19],.028);
  rod(g,M.wood,[1.095,.21,-2.19],[1.095,2.13,-2.19],.028);
  rod(g,M.wood,[-1.11,2.08,-2.19],[1.11,2.08,-2.19],.022);
  // A drawn projection pattern, on a pleated physical screen.
  const proj=texture((c,W,D)=>{
    const a=c.createRadialGradient(W*.56,D*.49,D*.12,W*.53,D*.5,W*.56);
    a.addColorStop(0,'#9590dd');a.addColorStop(.35,'#7e6fc3');a.addColorStop(.69,'#554c93');a.addColorStop(1,'#302742');
    c.fillStyle=a;c.fillRect(0,0,W,D);
    const r=rand(33);
    for(let i=0;i<460;i++){
      const x=r()*W,y=r()*D;
      c.fillStyle=i%2?'rgba(220,216,250,.10)':'rgba(36,28,70,.11)';
      c.fillRect(x,y,1+r()*2.4,.7+r()*2.0);
    }
    // Soft shapes in the projected image show through the folds of the cloth.
    const light=c.createRadialGradient(W*.64,D*.34,1,W*.65,D*.34,D*.34);
    light.addColorStop(0,'rgba(235,224,255,.54)');light.addColorStop(.47,'rgba(205,194,247,.38)');light.addColorStop(1,'rgba(190,172,237,0)');
    c.fillStyle=light;c.fillRect(0,0,W,D);
    c.fillStyle='rgba(41,33,84,.39)';
    c.beginPath();c.moveTo(0,D*.81);
    c.bezierCurveTo(W*.16,D*.47,W*.26,D*.78,W*.42,D*.73);
    c.bezierCurveTo(W*.66,D*.53,W*.77,D*.92,W,D*.61);
    c.lineTo(W,D);c.lineTo(0,D);c.closePath();c.fill();
  },240,144);
  const projM=coat('#d6c6eb',.66,{map:proj,emissiveMap:proj,side:T.DoubleSide,roughness:1});
  pleats(g,0,.76,-2.143,2.16,1.37,projM,'screen');
  wash(g,'#a993f9',0,1.47,-2.041,2.62,1.65,.19);
  const safeZ=1.17;
  for(const x of [-.59,.59]){
    for(const z of [-1.22,.56])rod(g,wood,[x,.01,z],[x,.54,z],.031);
    rod(g,wood,[x,.53,-1.22],[x,.53,.56],.035);
  }
  rod(g,wood,[-.59,.53,.56],[.59,.53,.56],.033);
  sofa(g,-2.10,.01,-.48,.97,[slat,warm,coat('#b9948b',.2)],-.36);
  lamp(g,-2.85,0,-1.04,1.38,'#eab980');
  table(g,-.74,.014,safeZ,.88,.49,.48,wood,M.wood,-.08);
  const pj=at(g,-.74,.508,safeZ,-.2);
  round(pj,M.dark,0,.095,0,.37,.18,.26,.035);
  const lens=cyl(pj,M.iron,0,.083,-.15,.066,.065,.052);lens.rotation.x=Math.PI/2;
  sphere(pj,M.iceBulb,0,.083,-.179,.041,.041,.012,13);
  const beamStart=new T.Vector3(-.704,.591,safeZ-.176);
  const beamEnd=new T.Vector3(0,1.46,-2.01);
  const beamDirection=beamEnd.clone().sub(beamStart);
  const beam=mesh(g,new T.CylinderGeometry(.74,.034,beamDirection.length(),18,1,true),
    new T.MeshBasicMaterial({color:'#a999f1',transparent:true,opacity:.045,depthWrite:false,side:T.FrontSide}));
  beam.position.copy(beamStart).lerp(beamEnd,.5);
  beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),beamDirection.normalize());
  for(const [x,y,z,s] of [[2.63,0,-1.28,.69],[2.65,.45,-1.29,.52],[1.84,0,-.91,.44],[-2.58,0,.73,.47]]){
    box(g,wood,x,y+s*.33,z,s,s*.66,s*.82);
    for(const zf of [-1,1])for(const xi of [-1,1])box(g,slat,x+s*.32*xi,y+s*.33,z+zf*s*.421,.045,s*.66,.024);
    box(g,M.bronze,x,y+s*.41,z+s*.423,s*.26,.045,.016);
  }
  for(let j=0;j<5;j++)book(g,-1.15+j*.2,.017,2.18,.16,.072,.25,coat(['#87364b','#c99860','#6b6f79'][j%3],.19),j*.18);
  chair(g,2.14,.01,.42,-2.39,slat,wood,{s:.89});
  plant(g,2.94,.01,.62,.62,'snow');

}
