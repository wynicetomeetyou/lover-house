import { T, rand } from './kit.mjs';
import { H } from './layout.mjs';
import { fractureField, houseDust } from './growth-particles.mjs';
import { growthMagic, orbitShader } from './growth-magic.mjs';

const dissolve = 2.05, pause = 1.55, build = 4.02, release = 1.10;
const rebuild = dissolve+pause, complete = rebuild+build+release;
const fullHeight = H.ridge + 1.42;
const stages = [[0,-.57],[.10,.43],[.31,H.floors[1]],[.52,H.floors[2]],
  [.72,H.attic],[.91,H.ridge-.18],[1,fullHeight]];
const { lerp, smoothstep } = T.MathUtils;

function drawHeight(t){
  const i = stages.findIndex(([at])=>at>=t);
  if(i<=0)return i===0?stages[0][1]:fullHeight;
  const [a, low]=stages[i-1], [b, high]=stages[i];
  const u=(t-a)/(b-a);
  return lerp(low,high,lerp(u,smoothstep(u,0,1),.46));
}

// The original materials can also belong to the forest or the globe. Patch
// only copies owned by the house and keep the baked room lighting hooks.
function growthMaterial(source,unit,effects,sprite){
  const material=source.clone();
  const baseKey=source.customProgramCacheKey();
  material.customProgramCacheKey=()=>baseKey+'|houseGrowth'+(sprite?'Sprite':'Mesh');
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile.call(material,shader,renderer);
    Object.assign(shader.uniforms,{growCut:effects.growthCut,growUnit:unit,growDay:effects.day,
      breakup:effects.breakup,magicTime:effects.time,contactLight:effects.groundStrength});
    const vary='uniform float growCut, breakup;\nvarying float vGrowGap;\nvarying vec3 vSurfacePoint;\n';
    const top=sprite?'gl_Position = projectionMatrix * mvPosition;':'#include <project_vertex>';
    const point=sprite?'modelMatrix[3]':'modelMatrix * vec4(transformed, 1.)';
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>\n${vary}uniform float growUnit;`)
      .replace(top,`${top}
        vGrowGap = 2.0;
        vSurfacePoint = (${point}).xyz / growUnit;
        if (growCut < ${fullHeight}) {
          vec3 original = vSurfacePoint;
          float waviness = .16 * sin(original.x * .57 + original.z * .41)
                         + .095 * sin(original.z * 1.0 - original.x * 1.17);
          vGrowGap = growCut - original.y + waviness;
          float fresh = 1. - smoothstep(.03, 1.45, vGrowGap);
          // Shorten and draw in the newest edge, then let it take its natural shape.
          vec3 shift = vec3(original.x * -.014 * fresh, -.29 * fresh, original.z * -.013 * fresh);
          mvPosition += viewMatrix * vec4(shift * growUnit, 0.);
          gl_Position = projectionMatrix * mvPosition;
        }`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>\n${vary}uniform float growDay,magicTime,contactLight;\n${fractureField}`)
      .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        float particleEdge = 0.;
        if (breakup > 0.) {
          float remaining = fractureAt(vSurfacePoint) - breakup;
          ${sprite?'diffuseColor.a *= smoothstep(-.065,.12,remaining);':`if (remaining < 0.) discard;
          particleEdge = (1. - smoothstep(0.,.095,remaining))*smoothstep(0.,.12,breakup);`}
        }
        if (growCut < ${fullHeight}) {
          ${sprite?'diffuseColor.a *= smoothstep(-.13, .48, vGrowGap);':'if (vGrowGap < 0.) discard;'}
        }`);
    if(!sprite)shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
      vec3 ice=vec3(.12,.48,.92), gold=vec3(.95,.50,.19);
      float sweep=.5+.5*sin(vSurfacePoint.x*.46+vSurfacePoint.z*.58+vSurfacePoint.y*.55-magicTime*3.1);
      vec3 shimmer=mix(ice,gold,smoothstep(.32,.79,sweep));
      if (growCut < ${fullHeight}) {
        float fine=1.-smoothstep(.018,.17,vGrowGap);
        float spread=exp(-vGrowGap*1.06)*.38;
        float grain=.68+.32*sin(vSurfacePoint.x*16.+vSurfacePoint.z*23.-magicTime*5.);
        gl_FragColor.rgb+=(fine*grain*.52+spread)*shimmer*mix(1.,.54,growDay);
      }
      float anticipation=smoothstep(0.,.20,magicTime)*(1.-smoothstep(.27,.72,magicTime));
      float waveOffset=(vSurfacePoint.y+vSurfacePoint.x*.22-magicTime*18.)/1.85;
      float wave=exp(-waveOffset*waveOffset);
      float bounce=contactLight*exp(-max(0.,vSurfacePoint.y)*1.85)*.21;
      gl_FragColor.rgb += (particleEdge*.65+anticipation*wave*.55+bounce)*shimmer*mix(1.,.65,growDay);
      #include <tonemapping_fragment>`);
  };
  return material;
}

function spiralSnow(parent,uniforms){
  const geometry=new T.BufferGeometry(), random=rand(6201);
  const seeds=new Float32Array(680*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=random();
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,4));
  // A single depth-tested point cloud, with no positions uploaded per frame.
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(seeds.length/4*3),3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms,
    vertexShader:`
      attribute vec4 seed;
      uniform float growthCut, lift, strength, clock, pixelHeight, day;
      varying vec4 flake;
      varying vec2 streakAxis;
      varying float snowArm;
      const float TAU=6.283185307;
      ${orbitShader}
      void main(){
        // Two bundled helices, each with a bright moving head and a thinning tail.
        float arm = step(.58,seed.x);
        float trail = pow(seed.y,1.3);
        float scatter = smoothstep(.83,1.,lift);
        float angle=orbitAngle(clock,arm,trail)+(seed.z-.5)*(.29+scatter*.49);
        float turn=mix(.951,1.105,seed.w)+.044*sin(angle*3.+seed.y*TAU)+scatter*(.05+seed.z*.09);
        float height=orbitHeight(growthCut,arm,trail,lift);
        height += .25*sin(angle*2.+seed.w*TAU) + (seed.z-.5)*(.67+scatter*.85);
        float ground = smoothstep(.05, .75, height);
        vec3 pos=magicOrbit(angle,max(.04,height),turn,lift);
        vec4 viewPoint = modelViewMatrix * vec4(pos,1.);
        gl_Position = projectionMatrix * viewPoint;
        vec3 tangent=magicOrbit(angle+.038,max(.04,height)+.02+lift*.06,turn,lift)-pos;
        vec2 screenTangent=(modelViewMatrix*vec4(tangent,0.)).xy;
        streakAxis = normalize(screenTangent+vec2(.000001,0.));
        float nearView = 1. / max(1., abs(gl_Position.w));
        float unit = length(modelMatrix[0].xyz);
        float leading = 1.-smoothstep(.20,.85,trail);
        float diameter = (.066 + .157 * pow(seed.w, 2.0) + .051*leading) * unit;
        float glint = step(.73,seed.z)*step(.25,leading);
        gl_PointSize = clamp(diameter*projectionMatrix[1][1]*pixelHeight*.5*nearView*(1.+.66*glint),1.56+day*.40,12.);
        float flicker = .71 + .29*abs(sin(clock*2.+seed.w*TAU));
        flake = vec4(ground * strength * flicker * mix(.41,1.,leading) * mix(.61,1.,seed.z),
          clock*(2.5+seed.w*2.7)+seed.x*TAU, glint, gl_PointSize);
        snowArm=arm;
      }`,
    fragmentShader:`
      uniform float day;
      varying vec4 flake;
      varying vec2 streakAxis;
      varying float snowArm;
      ${orbitShader}
      void main(){
        vec2 uv = gl_PointCoord*2.-1.;
        float streak = flake.z*smoothstep(3.8,6.5,flake.w);
        vec2 axis = streakAxis*vec2(1.,-1.);
        vec2 drift = vec2(dot(uv,axis),dot(uv,vec2(-axis.y,axis.x))*2.7);
        uv = mix(uv,drift,streak);
        float r=length(uv);
        float crystal = max(0.,cos(atan(uv.y,uv.x)*6.+flake.y));
        float tip = smoothstep(.48,.95,crystal)*smoothstep(4.,8.,flake.w)*(1.-streak);
        float core = 1.-smoothstep(.29,.75+tip*.21,r);
        float halo = (1.-smoothstep(.48,1.,r))*.16;
        vec3 color=mix(orbitColor(snowArm,day),vec3(1.,.975,.91),(.88-day*.38)*core);
        float a=(core+halo)*flake.x;
        if(a<.012)discard;
        gl_FragColor=vec4(color,a);
      }`,
  });
  const flakes=new T.Points(geometry,material);
  flakes.visible=false;
  flakes.frustumCulled=false;
  flakes.renderOrder=15; // behind the crystal's reflections
  parent.add(flakes);
  return flakes;
}

export function houseGrowth(model){
  const cut={value:fullHeight},unit={value:1},day={value:0};
  const lettering={reveal:1.10,scatter:0};
  const breakup={value:0},pixelHeight={value:1};
  const uniforms={growthCut:cut,day,breakup,pixelHeight,time:{value:0},lift:{value:0},
    strength:{value:0},clock:{value:0},focusHeight:{value:6},focusDepth:{value:.56},focusStrength:{value:0},
    dustProgress:{value:0},dustFade:{value:0},pulse:{value:0},groundStrength:{value:0}};
  const materials=new Map();
  const surfaces=[];
  model.traverse(object=>{
    if(!object.material)return;
    const source=object.material;
    if(!materials.has(source))materials.set(source,growthMaterial(source,unit,uniforms,object.isSprite));
    surfaces.push([object,source,materials.get(source)]);
  });
  const flakes=spiralSnow(model,uniforms);
  const magic=growthMagic(model,uniforms);
  magic.update();
  let dust, started=null, elapsed=0, firstFrame=false, houseHidden=false, opening=false;
  const openingOffset=rebuild-.28;
  function mirrorLight(){
    for(const [source,animated] of materials){
      if(source.emissive)animated.emissiveIntensity=source.emissiveIntensity;
      animated.opacity=source.opacity;
      animated.visible=source.visible&&!houseHidden;
    }
  }
  function finish(){
    if(started===null)return;
    cut.value=fullHeight;
    lettering.reveal=1.10;
    lettering.scatter=0;
    flakes.visible=false;
    if(dust)dust.visible=false;
    uniforms.strength.value=uniforms.focusStrength.value=uniforms.groundStrength.value=0;
    magic.update();
    for(const [object,source] of surfaces)object.material=source;
    started=null;
  }
  return {
    play(now,{fromSeed=false}={}){
      opening=fromSeed;
      if(!opening)dust??=houseDust(model,surfaces,uniforms);
      houseHidden=false;
      mirrorLight();
      for(const [object,,animated] of surfaces)object.material=animated;
      started=now;elapsed=opening?openingOffset:0;firstFrame=!opening;
    },
    finish,
    get running(){ return started!==null; },
    lettering,
    get phase(){ return started===null?'idle':elapsed<dissolve?'dissolving':elapsed<rebuild?'waiting':elapsed<rebuild+build?'growing':'settling'; },
    get smokeAmount(){
      return started===null?1:1.-smoothstep(elapsed,0,.45)+smoothstep(elapsed,rebuild+build,complete-.12);
    },
    step(now){
      if(started===null)return false;
      elapsed=Math.max(0,now-started)/1000+(opening?openingOffset:0);
      lettering.scatter=elapsed<rebuild ? 1.27*smoothstep(elapsed,.19,2.03) : 0;
      // Let glitter gather before the first stroke and settle after the last one.
      const writing=T.MathUtils.clamp((elapsed-rebuild-.10)/(build-.10),0,1);
      const pen=lerp(writing,smoothstep(writing,0,1),.64);
      lettering.reveal=elapsed<rebuild ? 1.10 : lerp(-.14,1.10,pen);
      unit.value=model.scale.y;
      const snowStarts = rebuild-.36;
      const growthTime=Math.max(0,(elapsed-rebuild)/build);
      uniforms.time.value=elapsed;
      const breaking=Math.max(0,elapsed-.20)*.67;
      const hiding=elapsed>=1.89&&elapsed<rebuild;
      if(houseHidden!==hiding){houseHidden=hiding;mirrorLight();}
      breakup.value=!opening&&elapsed<rebuild?breaking:0;
      uniforms.dustProgress.value=breaking;
      const fall=smoothstep(elapsed,rebuild-.63,rebuild+.03);
      const riseFinish=smoothstep(elapsed,rebuild+build-.57,rebuild+build+.62);
      const crown=smoothstep(elapsed,rebuild+build-.48,rebuild+build+.12)*(1.-smoothstep(elapsed,rebuild+build+.18,complete));
      uniforms.focusHeight.value=crown>0 ? H.ridge+.35+riseFinish*.70
        : lerp(6.4+.23*Math.sin(elapsed*3.8),.29,fall);
      uniforms.focusDepth.value=crown>0 ? 4.10 : .56;
      const starAppears=smoothstep(elapsed,.95,2.24);
      const starFades=1.-smoothstep(elapsed,rebuild,rebuild+.50);
      uniforms.focusStrength.value=Math.max(starAppears*starFades,crown*.91);
      uniforms.dustFade.value=1.-smoothstep(elapsed,rebuild-.82,rebuild+.18);
      if(dust)dust.visible=!opening&&elapsed<=rebuild+.18;
      cut.value=elapsed<dissolve?fullHeight:drawHeight(Math.min(1,growthTime));
      uniforms.clock.value=Math.max(0,elapsed-snowStarts);
      uniforms.lift.value=Math.min(1,growthTime);
      uniforms.strength.value=smoothstep(elapsed,snowStarts,rebuild+.10)*(1.-smoothstep(elapsed,rebuild+build-.1,complete));
      uniforms.pulse.value=T.MathUtils.clamp((elapsed-rebuild+.015)/.94,0,1);
      uniforms.groundStrength.value=smoothstep(elapsed,rebuild-.33,rebuild+.06)*(1.-smoothstep(elapsed,rebuild+.20,rebuild+1.25));
      flakes.visible=uniforms.strength.value>.002;
      magic.update();
      if(elapsed>=complete)finish();
      return true;
    },
    resizeView(px){ pixelHeight.value=px; },
    presented(){
      // Don't spend the opening beat on first-use shader compilation.
      if(firstFrame){ started=performance.now();firstFrame=false; }
    },
    setDaylight(value){ day.value=Number(value);if(started!==null)mirrorLight(); },
  };
}
