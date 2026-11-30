export const H = {halfWidth:7,z:3.2,hall:1.3,floors:[.54,3.24,5.94],attic:8.62,atticHalf:3.48,eave:8.56,ridge:11.71};
export const roofY=x=>H.ridge-(H.ridge-H.eave)*Math.abs(x)/H.halfWidth;
export const stairClear = [[0,-.03,1.06,-1.19,1.19,-1.21,1.14],[0,-.65,.42,-.58,.58,-1.25,.52]];
export function segments(a,b,holes) {
  const out=[];
  for(const [l,r] of [...holes].sort((x,y)=>x[0]-y[0])){
    if(l>a)out.push([a,Math.min(l,b)]);
    a=Math.max(a,r);
  }
  if(a<b)out.push([a,b]);
  return out.filter(([l,r])=>l<r);
}
export const partition = { x:H.hall, thickness:.18, back:-3.04, front:3.15, door:[1.44,2.68], head:2.10 };
export const hallWalls = segments(partition.back,partition.front,[partition.door]);
export const foyerDoor = {halfWidth:.56, z:3.27, head:2.46};
export const floors = [...H.floors,H.attic];
export const floorNames = ['一楼','二楼','三楼','阁楼'];

export const roomOffset=4.15;
const windowAt=(room,floor,x,sill,width,height,theme,style='grid')=>({
  room,floor,x,y:H.floors[floor]+sill,width,height,theme,style,
});
export const facadeWindows={
  // Coordinates follow the exterior elevation from left to right.
  rear:[
    windowAt('green',0,6.09,1.22,1.05,1.05,3),
    ...[-5.67,-4.15,-2.63].map(x=>windowAt('blue',0,x,1.04,1.12,1.36,4)),
    ...[3.13,5.18].map(x=>windowAt('orange',1,x,.75,1.64,1.45,0,'tall')),
    ...[-5.09,-3.21].map(x=>windowAt('red',1,x,1.02,1.04,1.28,2,'tall')),
    windowAt('landing',1,0,.75,.63,1.43,4,'tall'),
    ...[3.59,5.31].map(x=>windowAt('tank',2,x,1.01,1.08,1.27,1)),
    windowAt('pink',2,-5.05,.79,1.63,1.60,2,'tall'),
    windowAt('closet',2,0,2.04,.73,.42,5,'tall'),
  ],
  left:[
    windowAt('green',0,.35,.94,1.33,1.27,3),
    windowAt('orange',1,.35,.84,1.30,1.43,0,'tall'),
    windowAt('tank',2,-.45,.90,1.49,1.34,1),
  ],
  right:[
    windowAt('blue',0,.12,1.04,1.31,1.36,4),
    windowAt('red',1,-1.58,1.02,1.16,1.23,2,'tall'),
    windowAt('pink',2,.62,.84,1.45,1.52,2,'tall'),
  ],
};
export const atticWindow={y:11.00,radius:.35};

// Divide a wall into solid rectangles between the jambs, sills and heads.
export function wallRects(left,right,bottom,top,openings){
  const holes=openings.filter(({y,height})=>y<top&&y+height>bottom);
  const levels=[bottom,...holes.flatMap(({y,height})=>[y,y+height]).filter(y=>y>bottom&&y<top),top];
  levels.sort((a,b)=>a-b);
  return levels.slice(1).flatMap((hi,i)=>{
    const lo=levels[i];
    if(hi-lo<.0001)return [];
    const spans=holes.filter(({y,height})=>y<hi&&y+height>lo)
      .map(({x,width})=>[x-width/2,x+width/2]);
    return segments(left,right,spans).map(([x0,x1])=>[x0,x1,lo,hi]);
  });
}
export const spirals = [
  {from:0,to:1,entry:[0,1.83],exit:[0,1.76]},
  {from:1,to:2,entry:[0,1.83],exit:[0,1.76]},
];
export const atticLadder = {from:2,to:3,entry:[-.26,1.80],exit:[.23,-1.70]};

export function spiralPoint(progress,radius=.67){
  const angle=progress*Math.PI*2;
  return [Math.sin(angle)*radius,stairClear[0][1]+Math.cos(angle)*radius];
}

export const cameras = [
  {key:'front',label:'正面剖视',en:'FRONT CUTAWAY',eye:[0,8.10,27],target:[0,5.18,0.75],height:15.5},
  {key:'left',label:'左前视角',en:'FRONT LEFT',eye:[-10.9,8.6,25],target:[0,5.24,.44],height:16.65},
  {key:'right',label:'右前视角',en:'FRONT RIGHT',eye:[10.9,8.6,25],target:[0,5.24,.44],height:16.65},
  {key:'rear',label:'背面外观',en:'REAR ELEVATION',eye:[4.4,9.29,-25],target:[0,5.19,-.22],height:16.65}
];
export const roomIndex = [
  {id:'attic',name:'阁楼放映间',note:'幕布、木箱与旧扶手椅',level:'阁楼',color:'#b39ad8',aim:[0,9.68,0],scale:4.6},
  {id:'tank',name:'蓝色鱼缸房',note:'圆玻璃缸、水草与梯架',level:'三层',color:'#67d8ec',aim:[-4.1,7.2,0],scale:4},
  {id:'closet',name:'衣帽间',note:'黄铜挂杆与通往阁楼的木梯',level:'三层',color:'#eabe79',aim:[0,7.17,0],scale:4},
  {id:'pink',name:'粉色卧室',note:'粉色布艺、梳妆台与水晶灯',level:'三层',color:'#ef9fc3',aim:[4,7.2,0],scale:4},
  {id:'orange',name:'橙色窗座',note:'连排窗、软垫与编织圆毯',level:'二层',color:'#ffc484',aim:[-4,4.4,0],scale:4},
  {id:'red',name:'红色会客室',note:'丝绒座椅、壁炉与玻璃吊灯',level:'二层',color:'#dd6184',aim:[4,4.45,0],scale:4},
  {id:'green',name:'绿色音乐室',note:'墨绿沙发、黄铜鼓镲与鼓组',level:'一层',color:'#73cdaa',aim:[-4,1.69,0],scale:4},
  {id:'blue',name:'蓝色餐厅',note:'长餐桌、深蓝护墙板与烛灯',level:'一层',color:'#8ca9f5',aim:[4,1.65,0],scale:4},
];
