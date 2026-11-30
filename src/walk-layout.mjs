import { H, partition, hallWalls, foyerDoor, floors, spirals, spiralPoint, atticLadder } from './layout.mjs';
import { fence, globeSnowHeight, globeModelScale } from './globe-yard-layout.mjs';

const clearance=.23;
const front=H.z;
const landLimit=9.28;
const minHeadroom=1.72;
const roomsAtFloor=[
  ['green','blue'],['orange','red'],['tank','pink'],
];

// Footprints use room-local coordinates before the 4.15-unit offset.
const furniture={
  green:[[-1.43,1.52,-2.48,-1.53],[-2.22,-.95,-.02,1.26],[-1.20,.34,-.90,-.13],[.76,2.34,.38,1.44],[-2.61,-1.97,1.43,1.87],[-2.66,-2.03,-1.91,-.94],[-2.07,-1.40,-2.54,-1.94],[1.51,2.15,-2.55,-1.93],[-2.64,-1.99,-.86,-.20]],
  blue:[[-1.67,1.67,-.45,.97],[-1.21,-.61,.98,1.85],[-.30,.30,.98,1.85],[.61,1.21,.98,1.85],[-1.21,-.61,-1.34,-.47],[-.30,.30,-1.34,-.47],[.61,1.21,-1.34,-.47],[-2.37,-1.73,-.16,.70],[1.73,2.37,-.16,.70],[-2.58,-2.18,1.51,1.93],[2.17,2.57,1.51,1.93],[1.97,2.67,-2.55,-1.84]],
  orange:[[-2.19,2.19,-2.80,-1.96],[-2.60,-1.56,-1.10,.19],[1.88,2.46,-.01,.58]],
  red:[[-1.23,1.23,-2.45,-1.52],[-2.22,-.84,.23,1.56],[.83,2.20,.23,1.56],[-.93,.93,-.47,.38],[2.22,2.69,-1.20,.10],[-2.40,-1.91,-2.27,-1.76],[1.89,2.39,-2.27,-1.76],[-2.57,-2.06,-.75,-.19]],
  tank:[[-1.68,.64,-.20,1.72],[.52,.96,.20,.66],[-2.53,-1.61,-2.23,-1.54],[1.95,2.60,-2.45,-1.81]],
  pink:[[-.26,2.17,-1.49,.38],[1.68,2.28,-1.93,-1.37],[1.69,2.28,.29,.87],[-2.28,-1.18,.36,1.52],[-1.35,-.64,-.94,-.42]],
  attic:[[-2.71,-1.50,-1.03,.10],[-3.05,-2.62,-1.24,-.82],[-1.21,-.25,.88,1.53],[1.54,2.49,-1.26,-.62],[2.24,3.04,-1.66,-.94],[1.76,2.54,.06,.85],[2.69,3.17,.35,.89],[-2.83,-2.30,.51,.96]],
};

export const roomVisits={
  green:{floor:0,spot:[-3.55,2.58],look:[-4.18,-1.54]},
  blue:{floor:0,spot:[3.36,2.46],look:[4.15,.28]},
  orange:{floor:1,spot:[-3.89,1.77],look:[-4.15,-2.30]},
  red:{floor:1,spot:[4.04,1.88],look:[4.15,-1.55]},
  tank:{floor:2,spot:[-4.30,2.49],look:[-4.68,.76]},
  closet:{floor:2,spot:[.30,2.09],look:[0,-2.37]},
  pink:{floor:2,spot:[4.89,1.85],look:[5.10,-.56]},
  attic:{floor:3,spot:[.67,1.76],look:[0,-2.15]},
};

export const floorVisits=[
  {floor:0,spot:[.08,2.87],look:[0,-1]},
  {floor:1,spot:[0,2.04],look:[-.83,-.77]},
  {floor:2,spot:[.30,2.09],look:[0,-2.37]},
  roomVisits.attic,
];

export const gardenVisit={floor:0,spot:[0,7.30],look:[0,2]};
const {inner,outer,z,depth}=fence;
const fenceBoxes=[[-outer-.08,-inner+.08],[inner-.08,outer+.08]].map(([left,right])=>
  [left,right,z-depth/2,z+depth/2].map(value=>value/globeModelScale));
const snowGardenObjects=[
  ...fenceBoxes,
  [-8.56,-8.22,6.03,6.46],[8.22,8.56,6.03,6.46],
  [-7.13,-6.77,3.73,4.37],[-4.89,-4.51,5.28,6.07],
];
const half=partition.thickness/2;
const wallBoxes=[-1,1].flatMap(side=>hallWalls.map(([z0,z1])=>[side*partition.x-half,side*partition.x+half,z0,z1]));
const outerBoxes=[
  [-7,-6.84,-3.18,3.25],[6.84,7,-3.18,3.25],[-7,7,-3.20,-2.99],
];
const frontGuard=[[-7,-foyerDoor.halfWidth,front-.01,foyerDoor.z+.15],[foyerDoor.halfWidth,7,front-.01,foyerDoor.z+.15]];
const porchPosts=[-1.06,1.06].map(x=>[x-.11,x+.11,4.35,4.56]);
const openDoor=[-.63,-.46,3.37,4.49];
const hallFurniture=[[[-.59,.59,-2.98,-2.45]],[],[[-1.15,1.15,-2.99,-2.08],[-.61,.09,1.16,1.45]]];

const obstacles=roomsAtFloor.map((ids,floor)=>[
  ...wallBoxes,...outerBoxes,...hallFurniture[floor],
  ...(floor===0?[...frontGuard,...porchPosts,openDoor,...snowGardenObjects]:[]),
  ...ids.flatMap((id,index)=>furniture[id].map(([x0,x1,z0,z1])=>{
    const offset=index===0?-4.15:4.15;
    return [x0+offset,x1+offset,z0,z1];
  })),
  // Spiral treads and the cut in the landing are accessed via the stair control.
  [-1.12,1.12,-1.20,1.13],
]);
obstacles.push([...furniture.attic,[-.58,.58,-1.25,.56]]);

function hits(x,z,[x0,x1,z0,z1]){
  const dx=x-Math.max(x0,Math.min(x1,x));
  const dz=z-Math.max(z0,Math.min(z1,z));
  return dx*dx+dz*dz<clearance*clearance;
}

export function canStand(floor,x,z){
  if(floor===0){
    if(x*x+z*z>landLimit*landLimit)return false;
  }else{
    const outerLimit=floor===3?H.atticHalf:6.88;
    if(Math.abs(x)>outerLimit-clearance || z< -2.96+clearance || z>front-clearance)return false;
    if(floor===3 && H.ridge-Math.abs(x)*.45-floors[3]<minHeadroom)return false;
  }
  return !obstacles[floor].some(rect=>hits(x,z,rect));
}

export function walkStep(collision,x,z,dx,dz){
  // Short collision steps prevent crossing even after a long render frame.
  const increments=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09));
  for(let i=0;i<increments;i++){
    const nextX=x+dx/increments, nextZ=z+dz/increments;
    if(collision(nextX,nextZ)){
      x=nextX;
      z=nextZ;
    }else{
      if(collision(nextX,z))x=nextX;
      if(collision(x,nextZ))z=nextZ;
    }
  }
  return [x,z];
}

export function walkingHeight(floor,x,z){
  if(floor>0)return floors[floor];
  if(Math.abs(x)<7.10 && z>-3.24 && z<3.28)return floors[0];
  if(Math.abs(x)<=1.14 && z>=3.27 && z<=5.29){
    if(z<=4.50)return .573;
    if(z<=4.94)return .363;
    return .178;
  }
  return globeSnowHeight(x*globeModelScale,z*globeModelScale)/globeModelScale;
}

export function gazeLanding(yaw){
  const angleOffsets=[0,.09,-.09,.18,-.18,.28,-.28,.40,-.40,.54,-.54];
  const radius=Math.abs(Math.sin(yaw))*.99+7.35;
  for(const offset of angleOffsets){
    const x=Math.sin(yaw+offset)*radius,z=Math.cos(yaw+offset)*radius;
    if(canStand(0,x,z))return {floor:0,spot:[x,z]};
  }
  return gardenVisit;
}

export function interiorFloors(x,y,z){
  if(Math.abs(x)>H.halfWidth||z< -H.z||z>=H.z)return [];
  const level=floors.findLastIndex(base=>base<=y+.04);
  if(level<0)return [];
  // Leave the adjacent cut edge closed while a visitor is using the stairwell.
  if(level<3&&Math.abs(x)<1.19&&z<1.45&&y>floors[level+1]-.85)return [level,level+1];
  if(level===3&&Math.abs(x)>H.atticHalf)return [];
  return [level];
}

function clearLine(floor,a,b){
  const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.075));
  for(let i=1;i<=count;i++){
    const t=i/count;
    if(!canStand(floor,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;
  }
  return true;
}

export function floorRoute(floor,from,to){
  if(clearLine(floor,from,to))return [from,to];
  const spacing=.24;
  const nodes=[[0,0,-1]];
  const visited=new Set(['0,0']);
  const motions=[[1,0],[-1,0],[0,1],[0,-1]];
  const point=node=>[from[0]+node[0]*spacing,from[1]+node[1]*spacing];
  for(let i=0;i<nodes.length;i++){
    const [x,z]=nodes[i];
    const current=point(nodes[i]);
    if(Math.hypot(current[0]-to[0],current[1]-to[1])<.44 && clearLine(floor,current,to)){
      const route=[to];
      for(let parent=i;parent>=0;parent=nodes[parent][2])route.push(point(nodes[parent]));
      route.reverse();
      const simplified=[route[0]];
      for(let index=1;index<route.length;index++){
        while(index+1<route.length&&clearLine(floor,simplified.at(-1),route[index+1]))index++;
        simplified.push(route[index]);
      }
      return simplified;
    }
    for(const [dx,dz] of motions){
      const next=[x+dx,z+dz,i], key=next[0]+','+next[1];
      if(visited.has(key))continue;
      visited.add(key);
      if(clearLine(floor,current,point(next)))nodes.push(next);
    }
  }
  return null;
}

export function routeToGlobeEdge(pose,landing){
  let {floor,x,z}=pose;
  const points=[];
  function addFloorRoute(to){
    const route=floorRoute(floor,[x,z],to);
    if(!route)return false;
    for(const [px,pz] of route)points.push([px,walkingHeight(floor,px,pz),pz]);
    [x,z]=to;
    return true;
  }
  while(floor>0){
    const link=floor===3?atticLadder:spirals[floor-1];
    if(!addFloorRoute(link.exit))return null;
    points.push(...stairRoute(link,-1));
    floor=link.from;
    [x,z]=link.entry;
  }
  return addFloorRoute(landing.spot)?points:null;
}

export function stairsNear(floor,x,z,direction){
  const matches=[...spirals,atticLadder].filter(link=>direction>0?link.from===floor:link.to===floor);
  return matches.find(link=>{
    const [sx,sz]=direction>0?link.entry:link.exit;
    return Math.hypot(x-sx,z-sz)<(link===atticLadder?.62:.74);
  });
}

export function stairRoute(link,direction){
  const [ix,iz]=link.entry,[ox,oz]=link.exit;
  const start=floors[link.from],end=floors[link.to];
  const nodes=[[ix,start,iz]];
  if(link===atticLadder){
    nodes.push([-.26,start,1.41]);
    // Follow the modeled ladder until the feet reach the loft opening.
    for(let j=1;j<=12;j++){
      const t=j/12;
      nodes.push([-.26+.49*t,start+(end-start)*t,1.41-2.27*t]);
    }
    nodes.push([ox,end,oz]);
  }else{
    for(let j=0;j<=36;j++){
      const t=j/36,[x,z]=spiralPoint(t);
      nodes.push([x,start+(end-start)*t,z]);
    }
    nodes.push([ox,end,oz]);
  }
  return direction>0?nodes:nodes.reverse();
}
