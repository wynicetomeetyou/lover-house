import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { roomMaterial } from './lighting.mjs';
export { T };
export function rand(seed=1){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
const cache=new Map();
function geo(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key);}
const V=(x,y,z)=>new T.Vector3(x,y,z);
export const at=(p,x=0,y=0,z=0,a=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=a;p.add(g);return g;};
export function mat(c,opts={}){return new T.MeshStandardMaterial({color:c,roughness:.78,...opts});}
export function coat(c,glow=.13,opts={}){return mat(c,{emissive:c,emissiveIntensity:glow,...opts});}
export function emit(c,i=1){return mat(c,{emissive:c,emissiveIntensity:i});}
export function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;}
export function box(p,m,x,y,z,w,h,d){
  const o=mesh(p,geo('box',()=>new T.BoxGeometry(1,1,1)),m,x,y,z);
  o.scale.set(w,h,d);return o;
}
export function round(p,m,x,y,z,w,h,d,r=.05){
  return mesh(p,geo([w,h,d,r].join(','),()=>mergeVertices(new RoundedBoxGeometry(w,h,d,1,r))),m,x,y,z);
}
export function sphere(p,m,x,y,z,w,h=w,d=w,n=16){
  const s=mesh(p,geo('sphere'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.62))),m,x,y,z);s.scale.set(w,h,d);return s;
}
export function cyl(p,m,x,y,z,r,rb,h,n=24){
  if(r===rb){const o=mesh(p,geo('cyl'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,x,y,z);o.scale.set(r,h,r);return o;}
  return mesh(p,geo('cyl'+[r,rb,h,n].join(','),()=> new T.CylinderGeometry(r,rb,h,n)),m,x,y,z);
}
export function rod(p,m,a,b,r=.035,r2=r,n=8){
  const v=V(...a),w=V(...b),d=w.clone().sub(v),ct=v.clone().lerp(w,.5);
  const o=cyl(p,m,ct.x,ct.y,ct.z,r2,r,d.length(),n);
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;
}
export function tor(p,m,x,y,z,r,t=0.018,plane='xy',arc=Math.PI*2){
  const o=mesh(p,geo('tor'+[r,t,arc].join(','),()=>new T.TorusGeometry(r,t,6,32,arc)),m,x,y,z);
  if(plane==='xz')o.rotation.x=Math.PI/2;
  if(plane==='yz')o.rotation.y=Math.PI/2;
  return o;
}
export function curve(p,m,pts,r=.016,n=32){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(s=>V(...s))),n,r,6,false),m);
}
export function outline(p,m,pts,r=.022,close=true){
  for(let i=1;i<pts.length;i++)rod(p,m,pts[i-1],pts[i],r);
  if(close)rod(p,m,pts.at(-1),pts[0],r);
}
export function poly(p,m,pts,z=0,depth=.12){
  const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return mesh(p,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1}),m,0,0,z);
}
export function plane(p,m,x,y,z,w,h,rx=0,ry=0,detail=1){
  const o=mesh(p,geo('plane'+detail,()=>new T.PlaneGeometry(1,1,detail,detail)),m,x,y,z);o.scale.set(w,h,1);o.rotation.set(rx,ry,0);return o;
}
export function texture(fn,w=256,h=w){
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const contactM=()=>geo('contact',()=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.49,map:texture((c,w,h)=>{
  const a=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);a.addColorStop(0,'rgba(10,9,20,.75)');a.addColorStop(.38,'rgba(16,13,24,.47)');a.addColorStop(1,'rgba(25,21,46,0)');c.fillStyle=a;c.fillRect(0,0,w,h);
},128)}));
export function contact(p,x,y,z,w,d){ const o=plane(p,contactM(),x,y,z,w,d,-Math.PI/2);o.renderOrder=3;return o;}
const glowTex=()=>geo('glow',()=>texture((c,w,h)=>{
  const a=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  [[0,1],[.11,.87],[.28,.38],[.58,.096],[1,0]].forEach(([pos,aVal])=>a.addColorStop(pos,'rgba(255,255,255,'+aVal+')'));
  c.fillStyle=a;c.fillRect(0,0,w,h);
},128));
const glowM=new Map();
export function glow(p,c,x,y,z,s,opacity=.7,sy=s){
  const key=c+':'+opacity;
  if(!glowM.has(key))glowM.set(key,new T.SpriteMaterial({map:glowTex(),color:c,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const a=new T.Sprite(glowM.get(key));a.userData.lampGlow=true;a.position.set(x,y,z);a.scale.set(s,sy,1);a.renderOrder=12;p.add(a);return a;
}
export function wash(p,c,x,y,z,w,h,alpha=.45,rx=0,ry=0){
  const m=new T.MeshBasicMaterial({map:glowTex(),color:c,transparent:true,depthWrite:false,opacity:alpha,blending:T.AdditiveBlending,toneMapped:false});
  return plane(p,m,x,y,z,w,h,rx,ry);
}
export const M={
  dark:mat('#141924'), iron:mat('#282c37',{metalness:.36}), bronze:mat('#ad7640',{metalness:.55,roughness:.4}),
  gold:mat('#d5a05a',{metalness:.48,roughness:.36}), wood:coat('#654638',.12),
  white:coat('#f2daca',.18), sheer:coat('#ffdfce',.21,{side:T.DoubleSide}),
  bulb:emit('#ffdfac',2.9), iceBulb:emit('#c5ecff',2),
  glass:new T.MeshPhysicalMaterial({color:'#adf1ff',metalness:.08,roughness:.08,clearcoat:1,opacity:.14,transparent:true,depthWrite:false,side:T.FrontSide}),
};
function materialSignature(m) {
  if (m.type !== 'MeshStandardMaterial') return m.uuid;
  return [m.type,m.color?.getHexString(T.LinearSRGBColorSpace),m.emissive?.getHexString(T.LinearSRGBColorSpace),
    m.emissiveIntensity,m.map?.uuid,m.emissiveMap?.uuid,m.bumpMap?.uuid,m.bumpScale,m.vertexColors,m.roughness,
    m.metalness,m.envMap?.uuid,m.envMapIntensity,m.side,m.depthWrite,m.toneMapped].join(':');
}
export function bake(root){
  root.updateWorldMatrix(true,true);
  const groups=new Map();
  const inverse=root.matrixWorld.clone().invert();
  const local=new T.Matrix4();
  function visit(object, lightAt){
    if(object.userData.keepTransform)return;
    lightAt=object.userData.roomLight??lightAt;
    if (object.isMesh && !Array.isArray(object.material) && !object.material.transparent && object.visible) {
      const lit=lightAt && object.material.isMeshStandardMaterial;
      const geometry=object.geometry.clone();
      if(lit) {
        geometry.applyMatrix4(object.matrixWorld);
        const vertices=geometry.attributes.position;
        const light=new T.BufferAttribute(new Float32Array(vertices.count*3),3);
        const shade=new T.BufferAttribute(new Float32Array(vertices.count),1);
        lightAt(vertices,geometry.attributes.normal,light,shade);
        geometry.setAttribute('roomLight',light);
        geometry.setAttribute('roomShade',shade);
        geometry.applyMatrix4(inverse);
      }else{
        geometry.applyMatrix4(local.multiplyMatrices(inverse,object.matrixWorld));
      }
      const key=[materialSignature(object.material),!!lit,!!geometry.index,Object.keys(geometry.attributes).sort().join(',')].join('|');
      if(!groups.has(key))groups.set(key,{m:lit?roomMaterial(object.material):object.material,g:[],objs:[]});
      groups.get(key).g.push(geometry);groups.get(key).objs.push(object);
    }
    for(const child of object.children)visit(child,lightAt);
  }
  visit(root,null);
  for(const {m,g,objs} of groups.values()){
    const merged=g.length===1?g[0]:mergeGeometries(g);
    if(g.length>1)g.forEach(geometry=>geometry.dispose());
    if(!merged)continue;
    for(const object of objs)object.removeFromParent();
    mesh(root,merged,m);
  }
}
