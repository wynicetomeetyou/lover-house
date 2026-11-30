import { T, box, coat } from './kit.mjs';
import { fence } from './globe-yard-layout.mjs';

export function buildPicketFence(parent,height){
  const enamel=coat('#fff9f0',.18,{roughness:.62});
  const rail=coat('#dce4ee',.14);
  const paintEdge=coat('#eef3f8',.16);
  const board=new T.Shape();
  board.moveTo(-.052,0);board.lineTo(.052,0);board.lineTo(.052,.82);
  board.lineTo(0,.94);board.lineTo(-.052,.82);board.closePath();
  const picket=new T.ExtrudeGeometry(board,{depth:.041,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1});
  for(const sign of [-1,1]){
    const start=sign*fence.inner,end=sign*fence.outer;
    const mid=(start+end)/2, span=fence.outer-fence.inner;
    const base=height(mid,fence.z);
    for(const y of [.31,.64])box(parent,rail,mid,base+y,fence.z-.022,span,.066,.052);
    const count=27;
    for(let j=1;j<count;j++){
      const x=T.MathUtils.lerp(start,end,j/count);
      const p=new T.Mesh(picket,j%5===0?paintEdge:enamel);
      p.position.set(x,base-.022,fence.z+.009);
      parent.add(p);
    }
    for(const x of [start,mid,end]){
      box(parent,enamel,x,base+.461,fence.z,.138,.96,.135);
      box(parent,paintEdge,x,base+.961,fence.z,.172,.049,.166);
    }
  }
}

export function treeLights(parent,bulbs){
  const positions=[],colors=[],sizes=[];
  const palette=['#ffad59','#ff597b','#8edcfb','#d5eb73','#bc8aff','#ffe6a3'];
  for(const [x,y,z,hue,size] of bulbs){
    const color=new T.Color(palette[hue]).convertLinearToSRGB();
    positions.push(x,y,z);colors.push(color.r,color.g,color.b);sizes.push(size);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('bulbColor',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  const uniforms={pixelHeight:{value:1},daylight:{value:0}};
  const lights=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec3 bulbColor;
      attribute float size;
      uniform float pixelHeight;
      varying vec3 tint;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float pixels=size*projectionMatrix[1][1]*pixelHeight*.5/max(1.,abs(gl_Position.w));
        gl_PointSize=clamp(pixels,4.1,21.);
        tint=bulbColor;
      }`,
    fragmentShader:`
      uniform float daylight;
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=length(p*vec2(1.14,.93));
        float bulb=1.-smoothstep(.19,.40,d);
        float halo=exp(-d*d*4.1)*(1.-smoothstep(.72,1.,d));
        float a=bulb*.94+halo*mix(.43,.18,daylight);
        vec3 core=mix(tint,vec3(1.,.97,.88),mix(.42,.18,daylight));
        gl_FragColor=vec4(mix(tint,core,bulb),min(a,1.));
      }`,
  }));
  lights.name='Multicolor pin lights on fir boughs';
  lights.renderOrder=10;
  parent.add(lights);
  return uniforms;
}
