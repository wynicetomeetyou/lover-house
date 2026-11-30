import { T,texture,rand,coat,mat } from './kit.mjs';

function grain(seed, type) {
  const r=rand(seed);
  return texture((c,w,h)=>{
    const data=c.createImageData(w,h);
    const octave=(x,y,n)=>Math.sin(x*n+y*n*.41)*Math.cos(y*n-x*n*.26);
    const noiseLevels=type==='snow'?[4,9,23,52].map(n=>({
      n, values:Float32Array.from({length:n*n},()=>r()-.5)
    })):[];
    function noise(level,u,v){
      const {n,values}=noiseLevels[level],x=u*n,y=v*n;
      const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
      const tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy);
      const x2=(ix+1)%n,y2=(iy+1)%n;
      const a=values[iy*n+ix]*(1-tx)+values[iy*n+x2]*tx;
      const b=values[y2*n+ix]*(1-tx)+values[y2*n+x2]*tx;
      return a*(1-ty)+b*ty;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x*2*Math.PI/w,v=y*2*Math.PI/h;
      let gray;
      if(type==='fabric'){
        const weave=Math.cos(u*34)*Math.cos(v*35);
        gray=166+weave*17+octave(u,v,2.2)*9+octave(u,v,5.9)*5+(r()-.5)*23;
      } else if(type==='wood'){
        const streak=Math.sin(v*17 + octave(u,v,2.1)*1.3 + .4*Math.sin(u*4));
        gray=167 + streak*13 + Math.sin(v*41+.42*Math.sin(u*7))*6 + (r()-.5)*16;
      } else {
        const px=x/w,py=y/h;
        const drifts=noise(0,px,py)*17+noise(1,px,py)*12+noise(2,px,py)*9+noise(3,px,py)*6;
        const fleck=r()>.977?r()*32:0;
        gray=193+drifts+(r()-.5)*33+fleck;
      }
      const i=(y*w+x)*4;
      data.data[i]=gray;
      data.data[i+1]=gray;
      data.data[i+2]=gray;
      data.data[i+3]=255;
    }
    c.putImageData(data,0,0);
  },256);
}
const textures=new Map();
function surfaceTexture(type){
  if(!textures.has(type)){
    const colors=grain({snow:217,wood:274,fabric:229}[type],type);
    colors.wrapS=colors.wrapT=T.RepeatWrapping;
    const height=colors.clone();height.colorSpace=T.NoColorSpace;height.needsUpdate=true;
    textures.set(type,[colors,height]);
  }
  return textures.get(type);
}
const cloth=new WeakMap();
export function fabric(material){
  if(!material || typeof material.clone!=='function')return material;
  if(!cloth.has(material)){
    const [map,bumpMap]=surfaceTexture('fabric');
    const m=material.clone();
    m.color.multiplyScalar(1.54);
    m.map=map;m.bumpMap=bumpMap;m.bumpScale=.021;m.roughness=.95;
    cloth.set(material,m);
  }
  return cloth.get(material);
}
export function timber(color){
  const [map,bumpMap]=surfaceTexture('wood');
  const material=coat(color,.06,{map,bumpMap,bumpScale:.025,roughness:.69});
  material.color.multiplyScalar(1.72);
  return material;
}
export function snowMaterial(vertexColors=false){
  const [map,bumpMap]=surfaceTexture('snow');
  const m=mat(vertexColors?'#ffffff':'#c6d9f1',{map,bumpMap,bumpScale:.026,vertexColors,roughness:.91,metalness:0,emissive:'#142e54',emissiveIntensity:.08});
  m.color.multiplyScalar(1.64);
  return m;
}
export function projectUV(geometry, horizontalScale, verticalScale=horizontalScale){
  const points=geometry.attributes.position;
  const uv=new Float32Array(points.count*2);
  for(let i=0;i<points.count;i++){
    uv[i*2]=points.getX(i)*horizontalScale;
    uv[i*2+1]=(points.getZ(i)+.48*points.getY(i))*verticalScale;
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  return geometry;
}
