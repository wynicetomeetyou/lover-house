import { T, rand } from './kit.mjs';

// The ribbon and its snow share one path, including the curve around the eaves.
export const orbitShader = `
  vec3 magicOrbit(float angle,float height,float spread,float lift){
    vec2 circle=vec2(cos(angle),sin(angle));
    vec2 orbit=sign(circle)*pow(abs(circle),vec2(.69));
    float crown=smoothstep(10.35,13.5,height)*smoothstep(.68,1.,lift);
    return vec3(8.73*orbit.x*spread*(1.-crown*.31),
      height,5.81*orbit.y*spread*(1.-crown*.24)+.22);
  }
  float orbitHeight(float cut,float arm,float trail,float lift) {
    float head=clamp(cut+1.07,1.15,12.8);
    return head+.46-arm*.83-trail*(1.35+5.9*lift);
  }
  float orbitAngle(float clock,float arm,float trail) {
    return clock*2.47+arm*3.05-(.105+trail)*4.08;
  }
  vec3 orbitColor(float arm,float day){
    vec3 ice=mix(vec3(.31,.76,1.),vec3(.21,.53,.80),day);
    vec3 amber=mix(vec3(1.,.70,.48),vec3(.84,.42,.24),day);
    return mix(ice,amber,arm);
  }`;

const shaderOptions={transparent:true,depthWrite:false,toneMapped:false};

function makeRibbons(model,uniforms){
  const geometry=new T.BufferGeometry();
  const positions=[],coordinates=[],indices=[],segments=100;
  for(let arm=0;arm<2;arm++){
    const start=positions.length/3;
    for(let j=0;j<=segments;j++){
      positions.push(0,0,0,0,0,0);
      coordinates.push(j/segments,-1,arm,j/segments,1,arm);
      const i=start+j*2;
      if(j)indices.push(i-2,i-1,i,i-1,i+1,i);
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('ribbon',new T.Float32BufferAttribute(coordinates,3));
  geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
    ...shaderOptions,uniforms,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 ribbon;
      uniform float growthCut, lift, clock;
      varying vec4 band;
      ${orbitShader}
      vec3 center(float trail,float arm){
        float angle=orbitAngle(clock,arm,trail);
        float height=orbitHeight(growthCut,arm,trail,lift)+.18*sin(angle*1.8);
        return magicOrbit(angle,max(.08,height),1.+.022*sin(angle*3.+arm),lift);
      }
      void main(){
        float trail=ribbon.x, arm=ribbon.z;
        vec3 pos=center(trail,arm);
        vec4 view=modelViewMatrix*vec4(pos,1.);
        vec2 tangent=(modelViewMatrix*vec4(center(trail+.006,arm)-center(trail-.006,arm),0.)).xy;
        vec2 normal=normalize(vec2(-tangent.y,tangent.x)+vec2(.0001,0.));
        float leading=1.-smoothstep(.08,.91,trail);
        float width=(.15+.21*leading)*length(modelMatrix[0].xyz);
        view.xy+=normal*ribbon.y*width;
        gl_Position=projectionMatrix*view;
        band=vec4(trail,ribbon.y,arm,smoothstep(.08,.60,pos.y));
      }`,
    fragmentShader:`
      uniform float day, strength, clock;
      varying vec4 band;
      ${orbitShader}
      void main(){
        float along=band.x, edge=abs(band.y);
        float trail=smoothstep(0.,.052,along)*(1.-smoothstep(.18,1.,along));
        float shimmer=.79+.21*sin(along*27.+clock*4.+band.z);
        float filament=exp(-edge*edge*72.);
        float halo=exp(-edge*edge*6.)*(1.-smoothstep(.78,1.,edge));
        vec3 color=mix(orbitColor(band.z,day),vec3(1.,.96,.87),filament*mix(.78,.33,day));
        float alpha=(filament*.73+halo*mix(.22,.38,day))*trail*shimmer*strength*band.w;
        if(alpha<.008)discard;
        gl_FragColor=vec4(color,alpha);
      }`,
  });
  const ribbons=new T.Mesh(geometry,material);
  ribbons.frustumCulled=false;
  ribbons.renderOrder=17;
  model.add(ribbons);
  return ribbons;
}

function makeStars(model,uniforms){
  const random=rand(31415), points=30;
  const geometry=new T.BufferGeometry();
  const seeds=new Float32Array(points*4);
  for(let i=0;i<points;i++){
    seeds.set([i,random(),random(),random()],i*4);
  }
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(points*3),3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,4));
  const material=new T.ShaderMaterial({
    ...shaderOptions,uniforms,
    vertexShader:`
      attribute vec4 seed;
      uniform float time, clock, day, growthCut, lift, strength, focusHeight, focusDepth, focusStrength, pixelHeight;
      varying vec4 glow;
      varying float rays;
      ${orbitShader}
      void main(){
        vec3 pos=vec3(0.,focusHeight,focusDepth);
        vec3 color=vec3(.53,.72,1.);
        float opacity=focusStrength;
        float size=.26, spokes=.32;
        if(seed.x<.5){
          size=2.30*(.96+.06*sin(time*8.));
          color=mix(vec3(.44,.67,1.),vec3(1.,.76,.45),smoothstep(3.0,3.75,time));
          spokes=1.;
        }else if(seed.x<2.5){
          float arm=seed.x-1.;
          float angle=orbitAngle(clock,arm,.042);
          float height=orbitHeight(growthCut,arm,.042,lift)+.18*sin(angle*1.8);
          pos=magicOrbit(angle,max(.08,height),1.+.022*sin(angle*3.+arm),lift);
          size=.87;
          opacity=strength*smoothstep(.07,.52,height);
          color=orbitColor(arm,day);
          spokes=.85;
        }else{
          float angle=time*(1.7+seed.w*1.75)+seed.y*6.28319;
          float radius=(.56+seed.z*1.21)*(.85+.15*sin(time*4.+seed.y*8.));
          float tilt=mix(-.56,.63,step(.55,seed.z));
          pos+=vec3(cos(angle)*radius,sin(angle)*radius*tilt+(seed.w-.5)*.48,sin(angle)*radius);
          size=.12+seed.w*.31;
          opacity*=.37+.56*pow(.5+.5*sin(time*5.3+seed.y*48.),2.);
          color=mix(vec3(.64,.76,1.),vec3(1.,.77,.43),seed.z);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        gl_PointSize=clamp(size*length(modelMatrix[0].xyz)*projectionMatrix[1][1]*pixelHeight*.5/max(1.,abs(gl_Position.w)),2.,96.);
        glow=vec4(color,opacity);
        rays=spokes;
      }`,
    fragmentShader:`
      uniform float day;
      varying vec4 glow;
      varying float rays;
      void main(){
        vec2 point=gl_PointCoord*2.-1.;
        vec2 p=abs(point);
        float radius=length(p);
        float aura=exp(-radius*radius*8.5)*.53;
        float core=exp(-radius*radius*53.);
        float vertical=exp(-p.x*p.x*420.)*exp(-p.y*3.7);
        float horizontal=exp(-p.y*p.y*570.)*exp(-p.x*5.1);
        vec2 diagonal=abs(vec2(point.x+point.y,point.y-point.x)*.7071);
        float glint=(exp(-diagonal.x*diagonal.x*580.)+exp(-diagonal.y*diagonal.y*580.))*exp(-radius*10.5);
        float light=core+aura+(vertical+horizontal+glint*.44)*rays*.97;
        float alpha=light*glow.a*(1.-smoothstep(.76,1.,radius));
        if(alpha<.009)discard;
        vec3 contrast=mix(glow.rgb,glow.rgb*vec3(.52,.59,.77),day*.57);
        vec3 color=mix(contrast,vec3(1.,.97,.86),clamp(core+.26*light,0.,1.));
        gl_FragColor=vec4(color,clamp(alpha,0.,1.));
      }`,
  });
  const stars=new T.Points(geometry,material);
  stars.frustumCulled=false;
  stars.renderOrder=19;
  model.add(stars);
  return stars;
}

function makeGroundLight(model,uniforms){
  const material=new T.ShaderMaterial({
    ...shaderOptions,uniforms,
    vertexShader:`
      varying vec2 floorPoint;
      void main(){
        floorPoint=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float day,pulse,groundStrength;
      varying vec2 floorPoint;
      void main(){
        vec2 p=floorPoint;
        float r=length(p);
        float distance=r-mix(.38,7.6,pulse);
        float ring=exp(-distance*distance*4.6)*(1.-smoothstep(.18,1.,pulse));
        float bank=exp(-dot(p*vec2(.22,.34),p*vec2(.22,.34)))*.43;
        float alpha=(bank+ring*.62)*groundStrength*mix(.96,.55,day);
        if(alpha<.009)discard;
        vec3 color=mix(vec3(1.,.74,.48),vec3(.53,.77,1.),smoothstep(.1,6.4,r));
        gl_FragColor=vec4(color,alpha);
      }`,
  });
  const light=new T.Mesh(new T.PlaneGeometry(16,16),material);
  light.rotation.x=-Math.PI/2;
  light.position.set(0,.19,.43);
  light.renderOrder=14;
  model.add(light);
  return light;
}

export function growthMagic(model,uniforms){
  const ribbons=makeRibbons(model,uniforms);
  const stars=makeStars(model,uniforms);
  const ground=makeGroundLight(model,uniforms);
  return {
    update(){
      ribbons.visible=uniforms.strength.value>.002;
      stars.visible=ribbons.visible||uniforms.focusStrength.value>.002;
      ground.visible=uniforms.groundStrength.value>.002;
    },
  };
}
