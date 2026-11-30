import { T, rand } from './kit.mjs';

// Shared by the surface and its dust so flakes leave where the holes open.
export const fractureField = `
  float fractureHash(vec3 cell) {
    vec3 p=fract(cell*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
  }
  float fractureNoise(vec3 p) {
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    float a=mix(fractureHash(i),fractureHash(i+vec3(1,0,0)),f.x);
    float b=mix(fractureHash(i+vec3(0,1,0)),fractureHash(i+vec3(1,1,0)),f.x);
    float c=mix(fractureHash(i+vec3(0,0,1)),fractureHash(i+vec3(1,0,1)),f.x);
    float d=mix(fractureHash(i+vec3(0,1,1)),fractureHash(i+vec3(1,1,1)),f.x);
    return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
  }
  float fractureAt(vec3 p) {
    float wave=.18+.54*clamp((p.y+p.x*.24+p.z*.13)/12.,0.,1.);
    float ribbon=.082*sin(p.x*.63+p.y*.47+p.z*.72)
      +.060*sin(p.y*.81-p.x*.22+p.z*.45);
    vec3 grain=vec3(p.x+p.y*.43,p.y-p.z*.38,p.z-p.x*.31);
    return clamp(wave+ribbon+.28*(fractureNoise(grain*7.4)-.5),.04,.94);
  }`;

// Sample the actual visible shell and furnishings in house space. A bounded
// set of area-weighted triangles avoids dressing up a proxy box as the house.
function sampleHouse(model,surfaces){
  const random=rand(82173), count=6800;
  const positions=new Float32Array(count*3), colors=new Float32Array(count*3), seeds=new Float32Array(count*4);
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3();
  const ab=new T.Vector3(), ac=new T.Vector3();
  const inverse=new T.Matrix4().copy(model.matrixWorld).invert();
  const triangles=[];
  let area=0;
  for(const [mesh,material] of surfaces){
    if(!mesh.isMesh||!material.visible||material.transparent||!material.color)continue;
    let shown=true;
    for(let p=mesh;p&&p!==model;p=p.parent)if(!p.visible){shown=false;break;}
    if(!shown)continue;
    const {position,roomLight}=mesh.geometry.attributes, index=mesh.geometry.index;
    if(!position)continue;
    const n=Math.floor((index?.count??position.count)/3);
    const stride=Math.max(1,Math.ceil(n/1000));
    const transform=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    const materialColor=material.color.clone().convertLinearToSRGB();
    const vertex=i=>index?index.getX(i):i;
    for(let f=0;f<n;f+=stride){
      const i=3*(f+Math.floor(random()*Math.min(stride,n-f)));
      const ids=[vertex(i),vertex(i+1),vertex(i+2)];
      a.fromBufferAttribute(position,ids[0]).applyMatrix4(transform);
      b.fromBufferAttribute(position,ids[1]).applyMatrix4(transform);
      c.fromBufferAttribute(position,ids[2]).applyMatrix4(transform);
      const weight=ab.subVectors(b,a).cross(ac.subVectors(c,a)).length()*stride;
      if(weight<1e-6)continue;
      area+=weight;
      const light=roomLight?[roomLight.getX(ids[0]),roomLight.getY(ids[0]),roomLight.getZ(ids[0])]:[.11,.13,.17];
      triangles.push({i:ids,transform,position,end:area,color:[materialColor.r,materialColor.g,materialColor.b],light});
    }
  }
  const tint=(color,light)=>Math.min(.98,.29+color*.56+Math.min(.23,Math.sqrt(Math.max(0,light))*.17));
  for(let j=0;j<count;j++){
    if(!triangles.length)break;
    const target=random()*area;
    let lo=0,hi=triangles.length-1;
    while(lo<hi){const m=(lo+hi)>>1;if(triangles[m].end<target)lo=m+1;else hi=m;}
    const {i,transform,position,color,light}=triangles[lo];
    let s=random(),t=random();
    if(s+t>1){s=1-s;t=1-t;}
    a.fromBufferAttribute(position,i[0]).multiplyScalar(1-s-t)
      .addScaledVector(b.fromBufferAttribute(position,i[1]),s)
      .addScaledVector(c.fromBufferAttribute(position,i[2]),t).applyMatrix4(transform);
    a.toArray(positions,j*3);
    for(let k=0;k<3;k++)colors[j*3+k]=tint(color[k],light[k]);
    for(let k=0;k<4;k++)seeds[j*4+k]=random();
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('dustColor',new T.BufferAttribute(colors,3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,4));
  return geometry;
}

export function houseDust(model,surfaces,uniforms){
  model.updateWorldMatrix(true,true);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,uniforms,
    vertexShader:`
      attribute vec3 dustColor;
      attribute vec4 seed;
      uniform float time, dustProgress, day, focusHeight, dustFade, pixelHeight;
      varying vec4 dust;
      varying vec2 grain;
      ${fractureField}
      void main(){
        float released = dustProgress-fractureAt(position)+.018;
        float age=clamp(released/mix(.57,1.34,seed.y),0.,1.);
        float gather=smoothstep(.02,1.,age);
        float angle=atan(position.z,position.x+.00001)+age*(3.02+seed.z*1.52)+time*.45*gather;
        float radius=length(position.xz);
        radius=mix(radius+sin(age*3.14159)*(1.02+seed.w*.98),.18+seed.x*.55,gather);
        vec3 p=vec3(cos(angle)*radius,mix(position.y+sin(age*3.14159)*(1.38+seed.z),focusHeight,gather),sin(angle)*radius);
        p.y+=(seed.x-.5)*.93*gather;
        p.z+=.56*gather;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
        float glint=step(.954,seed.w);
        float size=mix(.029,.129,pow(seed.w,2.7))*(1.+glint*.93)*length(modelMatrix[0].xyz);
        gl_PointSize=clamp(size*projectionMatrix[1][1]*pixelHeight*.5/max(1.,abs(gl_Position.w)),1.22+day*.23,13.);
        float opacity=smoothstep(-.024,.037,released)*dustFade*(1.-smoothstep(.53,1.,age)*.998);
        vec3 tint=mix(vec3(.57,.77,1.),vec3(1.,.72,.44),smoothstep(.3,.79,seed.z));
        vec3 color=mix(dustColor,tint,.23+.68*gather)*mix(1.,.78,day);
        dust=vec4(color,opacity*mix(.50,1.,seed.w));
        grain=vec2(seed.z*6.28+age*3.1,glint);
      }`,
    fragmentShader:`
      varying vec4 dust;
      varying vec2 grain;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float c=cos(grain.x),s=sin(grain.x);
        q=mat2(c,s,-s,c)*q;
        float r=length(q);
        float core=1.-smoothstep(.20,.79,r);
        float rays=exp(-abs(q.x)*12.-abs(q.y)*2.5)+exp(-abs(q.y)*12.-abs(q.x)*2.5);
        float alpha=(core+grain.y*rays*.40)*(1.-smoothstep(.8,1.,r))*dust.a;
        if(alpha<.018)discard;
        gl_FragColor=vec4(mix(dust.rgb,vec3(1.,.95,.87),grain.y*core*.55),min(1.,alpha));
      }`,
  });
  const points=new T.Points(sampleHouse(model,surfaces),material);
  points.frustumCulled=false;
  points.renderOrder=16;
  model.add(points);
  return points;
}
