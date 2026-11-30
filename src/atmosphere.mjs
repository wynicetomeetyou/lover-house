import { T,rand } from './kit.mjs';
import { maxSnowAmount,snowCount } from './snow-density.mjs';

export function winterSky(){
  const sky=document.createElement('canvas');
  sky.width=720;sky.height=460;
  const ctx=sky.getContext('2d');
  const image=ctx.createImageData(sky.width,sky.height);
  const r=rand(32181);
  for(let y=0;y<sky.height;y++)for(let x=0;x<sky.width;x++){
    const u=x/sky.width,v=y/sky.height;
    const moonGlow=Math.exp(-((u-.61)**2/.135+(v-.58)**2/.19));
    const cloud=Math.sin(u*7+v*15+Math.cos(v*7)*.8)*Math.sin(v*11-u*13)*2
      +Math.sin(u*22-v*5)*Math.cos(v*34+u*6)*.95;
    const grain=(r()-.5)*4;
    const i=(y*sky.width+x)*4;
    image.data[i]=4+moonGlow*7+v*3.0+cloud+grain;
    image.data[i+1]=9+moonGlow*20+v*7+cloud+grain;
    image.data[i+2]=20+moonGlow*35+v*11+cloud*1.3+grain*1.3;
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  return sky.toDataURL('image/jpeg',.82);
}

function snowSprite(radius,soft){
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=24;
  const ctx=sprite.getContext('2d');
  const glow=ctx.createRadialGradient(12,12,0,12,12,12*radius);
  glow.addColorStop(0,'rgba(234,246,255,1)');
  glow.addColorStop(soft?.30:.48,soft?'rgba(218,236,251,.60)':'rgba(225,239,252,.9)');
  glow.addColorStop(1,'rgba(214,232,248,0)');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,24,24);
  return sprite;
}

const wrap=(value,span)=>((value%span)+span)%span;
const gust=time=>Math.sin(time*.56)+.39*Math.sin(time*1.43+.9);

// Draw drifting snow independently of the still 3D scene.
export function foregroundSnow(container){
  const {canvas,ctx}=makeLayer(container,'foreground-snow');
  const crisp=snowSprite(.94,false),soft=snowSprite(.96,true);
  const r=rand(519);
  const baseCount=304;
  const flakes=Array.from({length:snowCount(baseCount,maxSnowAmount)},()=>{
    const depth=r()**1.75;
    return {
      u:r(),v:r(),depth,phase:r()*Math.PI*2,
      size:.75+depth**1.34*4.45+r()*.43,
      fall:11+depth*39+r()*12,
      drift:2.6+depth*16+r()*5,
      flutter:1.3+depth*4.7+r()*5.0,
      frequency:.87+r()*1.7,opacity:.38+r()*.34-depth*.19,
      sprite:depth>.69?soft:crisp,
    };
  });
  let previous=-Infinity;
  return (time,enabled,daylight,amount)=>{
    if(canvas.hidden===enabled)canvas.hidden=!enabled;
    if(!enabled||time-previous<30)return;
    const width=container.clientWidth,height=container.clientHeight;
    if(!width||!height)return;
    resizeLayer({canvas,ctx},width,height);
    const seconds=time*.001;
    const wind=gust(seconds);
    const count=snowCount(Math.min(baseCount,Math.max(116,Math.round(Math.sqrt(width*height)*.30))),amount);
    const daylightGain=daylight?.83:1;
    for(let i=0;i<count;i++){
      const flake=flakes[i];
      const flutter=Math.sin(seconds*flake.frequency+flake.phase);
      const x=wrap(flake.u*(width+26)+seconds*flake.drift+wind*(3+flake.depth*10)+flutter*flake.flutter,width+26)-13;
      const y=wrap(flake.v*(height+24)+seconds*flake.fall+flutter*(.6+flake.depth*1.6),height+24)-12;
      const size=flake.size*(.94+.09*flutter);
      ctx.globalAlpha=flake.opacity*daylightGain;
      ctx.drawImage(flake.sprite,x-size*.77,y-size,size*1.54,size*2);
    }
    ctx.globalAlpha=1;
    previous=time;
  };
}

// Project a small 3D particle volume into two 2D layers. The rear layer
// sits below the model, so the house and trees cover snow behind them.
export function enclosedSnow(container, {radius,centerY,modelScale}){
  const rear=makeLayer(container,'back-snow');
  const front=makeLayer(container,'globe-snow');
  const crisp=snowSprite(.95,false),soft=snowSprite(.96,true);
  const r=rand(6291);
  const baseCount=396;
  const particles=Array.from({length:snowCount(baseCount,maxSnowAmount)},()=>{
    const a=r()*Math.PI*2,range=Math.sqrt(r())*(radius-1.28);
    const x=Math.cos(a)*range,z=Math.sin(a)*range;
    const vertical=Math.sqrt((radius-1.05)**2-range**2);
    const mass=r();
    return {
      x,z,top:centerY+vertical,bottom:Math.max(.19,centerY-vertical),
      delay:r(),phase:r()*Math.PI*2,speed:.52+mass*.97+r()*.32,
      wobble:.08+r()*.24,drift:.50+r()*1.52,frequency:.84+r()*1.03,
      size:.52+mass**2*1.80,opacity:.34+r()*.42,
    };
  });
  const projected=new T.Vector3(),eye=new T.Vector3();
  const positions=new Float32Array(particles.length*4);
  let previous=-Infinity;
  let showing=false;
  return (time,enabled,camera,inside,daylight,gridCameras,amount)=>{
    if(showing!==enabled){
      rear.canvas.hidden=front.canvas.hidden=!enabled;
      showing=enabled;
    }
    if(!enabled||time-previous<30)return;
    previous=time;
    const width=container.clientWidth,height=container.clientHeight;
    if(!width||!height)return;
    resizeLayer(rear,width,height);
    resizeLayer(front,width,height);
    const seconds=time*.001,wind=gust(seconds);
    const count=snowCount(baseCount,amount);
    for(let i=0;i<count;i++){
      const flake=particles[i],base=i*4;
      const span=flake.top-flake.bottom;
      const progress=(flake.delay+seconds*flake.speed/span)%1;
      const sway=seconds*flake.frequency+flake.phase;
      const x=flake.x+(progress-.5)*flake.drift+Math.sin(sway)*flake.wobble+wind*.27;
      const y=flake.top-span*progress+Math.sin(sway*.77)*.045;
      const z=flake.z+Math.cos(sway*.78)*flake.wobble+wind*.16;
      positions[base]=x;positions[base+1]=y;positions[base+2]=z;
      const edge=Math.hypot(x,y-centerY,z);
      const fade=Math.min(progress*16,(1-progress)*13,1)*T.MathUtils.clamp((radius-.36-edge)/.6,0,1);
      const inHouse=Math.abs(x)<7.12*modelScale&&Math.abs(z)<3.20*modelScale
        &&y<11.88*modelScale-.45*Math.abs(x);
      positions[base+3]=inHouse?0:fade*flake.opacity;
    }
    if(gridCameras){
      const splitX=Math.floor(width/2),splitY=Math.ceil(height/2);
      for(let i=0;i<gridCameras.length;i++){
        const right=i%2!==0,bottom=i>=2;
        paint(gridCameras[i],right?splitX:0,bottom?splitY:0,right?width-splitX:splitX,bottom?height-splitY:splitY);
      }
    }else paint(camera,0,0,width,height);

    function paint(camera,left,top,width,height){
      eye.setFromMatrixColumn(camera.matrixWorld,2);
      const scale=Math.sqrt(camera.zoom*height/(camera.top-camera.bottom)/24);
      const opacityGain=inside?.81:daylight?.86:1;
      for(const layer of [rear,front]){
        layer.ctx.save();
        layer.ctx.beginPath();
        layer.ctx.rect(left,top,width,height);
        layer.ctx.clip();
      }
      for(let i=0;i<count;i++){
        const base=i*4;
        const opacity=positions[base+3]*opacityGain;
        if(opacity<.018)continue;
        const x=positions[base],y=positions[base+1],z=positions[base+2];
        const depth=(eye.x*x+eye.y*(y-centerY)+eye.z*z)/radius;
        const behind=depth<-.06;
        projected.set(x,y,z).project(camera);
        if(projected.z<-1||projected.z>1||Math.abs(projected.x)>1.01||Math.abs(projected.y)>1.01)continue;
        const px=left+(projected.x+1)*width/2,py=top+(1-projected.y)*height/2;
        const size=particles[i].size*scale*(.96+depth*.37);
        const ctx=behind?rear.ctx:front.ctx;
        ctx.globalAlpha=opacity*(behind?.73:1);
        ctx.drawImage(depth>.57&&size>1.1?soft:crisp,px-size*.77,py-size,size*1.54,size*2);
      }
      rear.ctx.restore();
      front.ctx.restore();
    }
  };
}

function makeLayer(container,className){
  const canvas=document.createElement('canvas');
  canvas.className=className;
  canvas.hidden=true;
  canvas.setAttribute('aria-hidden','true');
  container.append(canvas);
  return {canvas,ctx:canvas.getContext('2d')};
}

function resizeLayer({canvas,ctx},width,height){
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;
    canvas.height=height;
  }
  ctx.clearRect(0,0,width,height);
}
