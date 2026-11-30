import { floors } from './layout.mjs';
import { canStand, floorRoute, roomVisits, walkingHeight } from './walk-layout.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const angleMix=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const eyeLevel=1.53;

function aim(position,target){
  const dx=position[0]-target[0],dz=position[2]-target[2];
  return {yaw:Math.atan2(dx,dz),pitch:Math.atan2(target[1]-position[1],Math.hypot(dx,dz))};
}

function pose(floor,spot,target,lift=0,zoom=1){
  const [x,z]=spot;
  const position=[x,walkingHeight(floor,x,z)+eyeLevel+lift,z];
  return {floor,position,zoom,...aim(position,target)};
}

function roomPose(id,subject,{offset=[0,0],lift=0,zoom=1}={}){
  const {floor,spot}=roomVisits[id];
  const proposed=spot.map((n,i)=>n+offset[i]);
  const [x,y,z]=subject;
  return pose(floor,canStand(floor,...proposed)?proposed:spot,[x,floors[floor]+y,z],lift,zoom);
}

function clearSegment(floor,a,b){
  const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.04));
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    if(!canStand(floor,mix(a[0],b[0],t),mix(a[1],b[1],t)))return false;
  }
  return true;
}

function roundedRoute(floor,points){
  const route=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [a,b,c]=points.slice(i-1,i+2);
    const inset=(near)=>Math.min(.40,.30/Math.max(.001,Math.hypot(b[0]-near[0],b[1]-near[1])));
    const p=b.map((n,j)=>mix(n,a[j],inset(a))),q=b.map((n,j)=>mix(n,c[j],inset(c)));
    const corner=Array.from({length:7},(_,k)=>{
      const t=k/6;
      return p.map((n,j)=>mix(mix(n,b[j],t),mix(b[j],q[j],t),t));
    });
    const joined=[route.at(-1),...corner];
    if(joined.slice(1).every((point,k)=>clearSegment(floor,joined[k],point)))route.push(...corner);
    else route.push(b);
  }
  route.push(points.at(-1));
  return route.every((point,i)=>i===0||clearSegment(floor,route[i-1],point))?route:points;
}

function travel(a,b,viaYaw){
  const ends=[a,b].map(({position:[x,,z]})=>[x,z]);
  const {floor}=a;
  const path=floorRoute(floor,...ends);
  if(!path)throw new Error('No safe tour route on floor '+floor);
  const points=roundedRoute(floor,path);
  const lengths=[0];
  for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const length=lengths.at(-1);
  function at(distance){
    let i=1;
    while(i<lengths.length-1&&lengths[i]<distance)i++;
    const u=(distance-lengths[i-1])/Math.max(.00001,lengths[i]-lengths[i-1]);
    return points[i-1].map((v,j)=>mix(v,points[i][j],clamp(u)));
  }
  const lifts=[a,b].map(({position:[x,y,z]})=>y-walkingHeight(floor,x,z)-eyeLevel);
  // Ease the step height on the porch while staying on the verified horizontal track.
  const baseHeight=(distance)=>[-.22,0,.22].reduce((sum,offset)=>{
    const [x,z]=at(Math.max(0,Math.min(length,distance+offset)));
    return sum+walkingHeight(floor,x,z);
  },0)/3;
  return t=>{
    if(t<=0)return a;
    if(t>=1)return b;
    const u=ease(t),distance=length*u;
    const [x,z]=at(distance);
    const position=[x,baseHeight(distance)+eyeLevel+mix(...lifts,u),z];
    const zoom=mix(a.zoom,b.zoom,u);
    if(viaYaw!==undefined){
      const turn=.52;
      const yaw=t<turn?angleMix(a.yaw,viaYaw,ease(t/turn)):angleMix(viaYaw,b.yaw,ease((t-turn)/(1-turn)));
      return {floor,position,zoom,yaw,pitch:mix(a.pitch,b.pitch,u)};
    }
    const ahead=at(Math.min(length,distance+.96)),behind=at(Math.max(0,distance-.35));
    const direction=length<.05?a.yaw:Math.atan2(behind[0]-ahead[0],behind[1]-ahead[1]);
    const forward=ease(t/.34),arrive=ease((t-.59)/.41);
    return {floor,position,zoom,
      yaw:angleMix(angleMix(a.yaw,direction,forward),b.yaw,arrive),
      pitch:mix(mix(a.pitch,-.075,forward),b.pitch,arrive)};
  };
}

function detail(a,b){
  const from=[a.position[0],a.position[2]],to=[b.position[0],b.position[2]];
  const safe=clearSegment(a.floor,from,to);
  return t=>{
    const u=ease(t);
    return {floor:a.floor,position:a.position.map((n,i)=>i===1||safe?mix(n,b.position[i],u):n),
      yaw:angleMix(a.yaw,b.yaw,u),pitch:mix(a.pitch,b.pitch,u),zoom:mix(a.zoom,b.zoom,u)};
  };
}

function orbit(a,b,t){
  return {kind:'orbit',yaw:mix(a[0],b[0],t),tilt:mix(a[1],b[1],t),zoom:mix(a[2],b[2],t),
    panY:mix(a[3],b[3],t),panZ:mix(a[4]??0,b[4]??0,t)};
}

export function createHouseTour(){
  const shots=[];
  let duration=0;
  const shot=(seconds,title,view)=>{shots.push({start:duration,seconds,title,view});duration+=seconds;};
  const wide=[-.79,.49,.81,.22],revealed=[.14,.16,1.10,-.50];
  const front=[.08,.195,1.40,-.83];
  const doorstep=[0,.085,3.6,-1.85,.10];
  const garden=pose(0,[0,7.30],[0,1.78,3.15]);
  const growthSeconds=6,revealSeconds=3.25;
  // Use one sweep across the growth and reveal so the camera keeps moving as the house settles.
  const openingView=seconds=>orbit(wide,revealed,1-(1-seconds/(growthSeconds+revealSeconds))**2);
  shot(growthSeconds,'小屋生长',t=>openingView(t*growthSeconds));
  shot(revealSeconds,'雪夜水晶球',t=>openingView(growthSeconds+t*revealSeconds));
  shot(3.75,'彩灯与雪地字迹',t=>orbit(revealed,front,ease(t)));
  shot(4.75,'穿过玻璃',t=>orbit(front,doorstep,ease(t)));
  shot(2.75,'走向红门',t=>({kind:'entry',orbit:orbit(doorstep,doorstep,0),destination:garden,progress:ease(t)}));

  let last=garden;
  const walk=(seconds,title,next,viaYaw)=>{
    const path=travel(last,next,viaYaw);
    shot(seconds,title,t=>({kind:'interior',...path(t)}));
    last=next;
  };
  const look=(seconds,title,next)=>{
    const move=detail(last,next);
    shot(seconds,title,t=>({kind:'interior',...move(t)}));
    last=move(1);
  };
  const changeFloor=(seconds,title,next)=>{
    const previous=last;
    shot(seconds,title,t=>({kind:'interior',...(t<.5?previous:next),fade:ease(1-Math.abs(2*t-1))}));
    last=next;
  };

  walk(4.5,'红门与走廊',pose(0,[.07,2.35],[-.68,1.75,1.90]));
  walk(4,'绿色音乐室',roomPose('green',[-4.15,1.03,-1.55]));
  look(7,'绿色音乐室',roomPose('green',[-2.74,.98,.63],{offset:[-.18,-.12],zoom:1.14}));
  walk(6,'蓝色餐厅',roomPose('blue',[3.98,1.03,-.16]));
  look(6,'蓝色餐厅',roomPose('blue',[4.15,1.39,-.51],{offset:[.33,-.12],zoom:1.12}));
  walk(3.8,'一楼螺旋楼梯',pose(0,[.04,1.98],[0,2.85,.16]),.92);
  changeFloor(1.25,'上二楼',pose(1,[.04,1.89],[-.88,4.82,1.81]));

  walk(4.1,'橙色窗座',roomPose('orange',[-4.25,1.11,-2.32]));
  look(6.5,'橙色窗座',roomPose('orange',[-3.70,.92,-2.23],{offset:[-.38,.10],zoom:1.15}));
  walk(5.75,'红色会客室',roomPose('red',[4.22,.98,-1.67]));
  look(6.5,'红色会客室',roomPose('red',[6.34,1.10,-.65],{offset:[-.08,.20],zoom:1.15}));
  walk(3.7,'二楼螺旋楼梯',pose(1,[.04,1.98],[0,5.40,.19]),.84);
  changeFloor(1.25,'上三楼',pose(2,[.30,2.09],[-.94,7.46,1.82]));

  walk(4.7,'蓝色鱼缸房',roomPose('tank',[-4.68,1.26,.79]));
  look(7,'鱼缸近看',roomPose('tank',[-4.73,1.02,.82],{offset:[-.43,-.02],lift:-.13,zoom:1.29}));
  look(5.5,'气泡与水面',roomPose('tank',[-4.66,1.17,.76],{offset:[-.29,.12],lift:-.02,zoom:1.23}));
  walk(5.8,'粉色卧室',roomPose('pink',[5.15,.98,-.57]));
  look(6.3,'粉色卧室',roomPose('pink',[4.65,1.15,-.90],{offset:[-.30,.10],zoom:1.11}));
  walk(4.1,'衣帽间',roomPose('closet',[.02,1.55,-1.78]));
  look(3.4,'通往阁楼的梯子',roomPose('closet',[-.26,2.06,.40],{offset:[-.22,.10]}));
  changeFloor(1.5,'上阁楼',roomPose('attic',[.02,1.51,-2.12]));
  look(7,'阁楼放映间',roomPose('attic',[-1.30,1.18,-1.33],{offset:[.24,.21],zoom:1.04}));
  look(4,'阁楼圆窗',roomPose('attic',[0,2.35,-2.98],{offset:[.37,.24],lift:.34,zoom:1.43}));

  const attic=last,closing=[.08,.15,3.6,0];
  shot(1.5,'回到整栋小屋',t=>t<.5?{kind:'interior',...attic,fade:ease(2*t)}:
    {...orbit(closing,closing,0),fade:ease(2-2*t)});
  const finish=[-.035,.28,.94,0];
  shot(10,'晨光里的水晶球',t=>({...orbit(closing,finish,ease(t)),day:ease((t-.43)/.47)}));
  shot(2.5,'晨光里的水晶球',()=>({...orbit(finish,finish,0),day:1}));

  return {
    duration,
    sample(time){
      const scene=shots.find(({start,seconds})=>time<start+seconds)??shots.at(-1);
      return {title:scene.title,day:0,fade:0,...scene.view(clamp((time-scene.start)/scene.seconds))};
    },
  };
}
