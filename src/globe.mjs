import { T, at, mat, mesh, sphere, tor, contact, bake } from './kit.mjs';
import { studioColor,globeBackdrop,brassEnvironment } from './globe-studio.mjs';
import { globeFloorRadius,globeModelScale } from './globe-yard-layout.mjs';

export const globeSize={radius:12.4, centerY:7.62, floorRadius:globeFloorRadius, modelScale:globeModelScale};
const rimY=.08;
const {radius,centerY,floorRadius}=globeSize;

function crystal(side,uniforms){
  return new T.ShaderMaterial({
    side, transparent:true, depthWrite:false, uniforms,
    defines:side===T.BackSide?{REFRACTED_BACKDROP:1}:{},
    vertexShader:`
      varying vec3 viewNormal;
      varying vec2 screen;
      void main(){
        viewNormal=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        screen=gl_Position.xy/gl_Position.w*.5+.5;
      }`,
    fragmentShader:`
      varying vec3 viewNormal;
      varying vec2 screen;
      uniform float daylight, shellFade;
      uniform vec2 lensExtent;

      ${studioColor}

      float softOval(vec2 n,vec2 center,vec2 radius){
        vec2 v=(n-center)/radius;
        return exp(-dot(v,v)*2.);
      }

      float square(float v){ return v*v; }

      void main(){
        vec3 n=normalize(viewNormal);
        float grazing=max(0.,1.-abs(n.z));
        #ifdef REFRACTED_BACKDROP
          vec2 lens=abs(n.xy);
          vec2 incoming=screen-n.xy*lensExtent*(.90+1.68*grazing);
          vec3 ambientGlass=studioColor(incoming,daylight);
          // Shape the internal reflections independently of the plain backdrop.
          // The softer left bevel and darker right shoulder follow the same
          // spherical normals as the outer highlights.
          float upperFade=smoothstep(.94,.999,lens.y);
          float rightLimit=.75-.27*n.y+.40*n.y*n.y;
          float rightWedge=smoothstep(rightLimit-.052,rightLimit+.044,n.x)*(1.-upperFade);
          float darkBand=rightWedge*(.61+.33*smoothstep(-.34,.44,n.y));
          float rimBand=exp(-square((n.z+.29)/.21));
          float leftLip=smoothstep(.58,.91,-n.x)*(1.-smoothstep(.71,.95,lens.y));
          float neckReflection=smoothstep(.22,.62,-n.y)*smoothstep(.52,.86,lens.x);
          vec3 centerTint=mix(vec3(.62,.66,.75),vec3(1.025,.978,.926),daylight);
          vec3 absorb=mix(vec3(.038,.055,.077),vec3(.235,.213,.162),daylight);
          vec3 lightThrough=mix(vec3(.36,.44,.55),vec3(.98,.868,.638),daylight);
          vec3 backdrop=mix(ambientGlass*centerTint,absorb,darkBand*.91);
          backdrop=mix(backdrop,lightThrough,leftLip*(.26+.27*rimBand)+neckReflection*.12);
          float thickness=.11+.40*pow(grazing,1.6)+.40*rightWedge+.16*leftLip;
          gl_FragColor=vec4(backdrop,clamp(thickness,0.,1.)*shellFade);
        #else
          float edge=pow(grazing,3.7);
          float fineRim=exp(-square((abs(n.z)-.080)/.085));
          float topEdge=smoothstep(.01,.79,n.y);
          float glassRim=exp(-square((abs(n.z)-.195)/.119));
          float warmShoulder=softOval(n.xy,vec2(-.42,.855),vec2(.60,.139));
          float left=softOval(vec2(n.x+.19*n.y,n.y),vec2(-.78,.56),vec2(.117,.48));
          float opal=softOval(n.xy,vec2(-.63,.682),vec2(.090,.144));
          float tall=softOval(vec2(n.x+.14*n.y,n.y),vec2(.942,.02),vec2(.105,.63));
          float upperArc=n.y-.395+.56*n.x*n.x;
          float arc=exp(-square(upperArc/.032))*exp(-pow(abs(n.x)/.62,6.));
          float arcHalo=exp(-square(upperArc/.079))*exp(-pow(abs(n.x)/.65,4.));
          float baseArc=exp(-square((n.y+.42+.29*n.x*n.x)/.058))*exp(-pow(abs(n.x)/.80,6.));
          float lip=softOval(n.xy,vec2(-.65,-.54),vec2(.23,.34))+
                    .47*softOval(n.xy,vec2(.66,-.54),vec2(.21,.21));
          float shoulder=glassRim*(smoothstep(.53,.98,-n.x)*.088+
                                    smoothstep(.12,.94,n.y)*.122+smoothstep(.49,.95,n.x)*.047);
          float specular=warmShoulder*.15+left*.18+opal*.26+tall*.125+arc*.215+arcHalo*.060+baseArc*.095+lip*.13+shoulder;
          float alpha=.004+edge*.18+fineRim*(.07+.098*topEdge)+specular;
          vec3 shadow=mix(vec3(.43,.58,.73),vec3(.39,.40,.38),daylight);
          vec3 paleGold=mix(vec3(.83,.93,1.),vec3(1.,.962,.75),daylight);
          vec3 rgb=mix(shadow,paleGold,clamp(specular*4.4+topEdge*.22+fineRim*.38,0.,1.));
          gl_FragColor=vec4(rgb,alpha*shellFade);
        #endif
      }`
  });
}

// Elevation traced by height from the reference, normalized to the glass diameter.
const porcelainProfile=[
  [0,-16.39],[8.64,-16.39],[9.36,-16.29],[9.89,-16.085],[10.24,-15.82],
  [10.43,-15.53],[10.51,-15.20],[10.56,-14.79],[10.56,-14.45],[10.47,-14.20],
  [10.63,-14.07],[11.13,-13.93],[11.55,-13.68],[11.89,-13.33],[12.18,-12.88],
  [12.36,-12.37],[12.46,-11.79],[12.50,-11.12],[12.45,-10.33],[12.35,-9.53],
  [12.16,-8.74],[11.88,-7.95],[11.57,-7.17],[11.22,-6.43],[10.87,-5.73],
  [10.55,-5.11],[10.28,-4.61],[10.11,-4.15],[10.07,-3.76],[10.14,-3.45],
  [10.35,-3.245],[10.60,-3.10],[10.78,-2.94],[10.85,-2.70],[10.81,-2.49],
  [10.66,-2.29],[10.46,-2.14],[10.38,-1.85],[10.42,-1.50],[10.52,-1.18],
  [10.55,-.96],[10.66,-.73],[10.85,-.50],[10.97,-.28],[10.91,-.085],
  [10.75,.062],[10.47,.132],[9.85,.11],[9.80,-.14],[0,-.14]
];


function lathe(p,material,profile){
  return mesh(p,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),80),material);
}

function lipRadius(y){
  const top=porcelainProfile.findIndex(([,height])=>height>y);
  const [lower,upper]=porcelainProfile.slice(top-1,top+1);
  return T.MathUtils.lerp(lower[0],upper[0],(y-lower[1])/(upper[1]-lower[1]));
}

// Both sides of each casting are modeled. Its oval section keeps the raised
// edge and thinner ends readable when the globe is turned.
function raised(parent,material,coords,width,depth,steps=20,sides=8){
  const path=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
  const positions=[],indices=[];
  for(let k=0;k<=steps;k++){
    const u=k/steps;
    const spine=path.getPoint(u);
    const tangent=path.getTangent(u);
    const normal=new T.Vector2(-tangent.y,tangent.x).normalize();
    const swell=.125+.875*Math.sin(Math.PI*u)**.56;
    for(let j=0;j<sides;j++){
      const a=j*Math.PI*2/sides;
      const across=Math.cos(a)*width*swell;
      positions.push(spine.x+normal.x*across,spine.y+normal.y*across,spine.z+Math.sin(a)*depth*swell);
      if(k){
        const p=k*sides+j,q=k*sides+(j+1)%sides;
        indices.push(p-sides,q,p,p-sides,q-sides,q);
      }
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return mesh(parent,shape,material);
}

function crown(root,angle,gold,patina,edge,scale=1){
  const group=at(root,0,-9.43,0,angle);
  const fit=(x,y,depth=0)=>{
    const lateral=x*scale, vertical=y*scale*1.20;
    return [lateral,vertical,Math.sqrt(lipRadius(group.position.y+vertical)**2-lateral**2)+depth];
  };
  const ribbon=(coords,width,depth,material=gold,lift=.10)=>raised(
    group,material,coords.map(([x,y,z=0])=>fit(x,y,(lift+z)*scale)),
    width*scale,depth*scale
  );
  for(const side of [-1,1]){
    const mirrored=coords=>coords.map(([x,y,z])=>[x*side,y,z]);
    const cScroll=[[.56,-1.68,.12],[1.43,-1.96,.15],[2.45,-1.82,.12],[3.08,-1.26,.14],[3.07,-.52,.12],[2.63,-.02,.15],[2.04,.05,.16],[1.66,-.33,.19],[1.70,-.72,.15],[2.07,-.92,.10],[2.42,-.72,.065],[2.38,-.43,.04]];
    ribbon(mirrored(cScroll),.26,.29,patina,.02);
    ribbon(mirrored(cScroll),.145,.19,gold,.23);
    const rootScroll=[[.28,-1.40,.09],[.80,-.84,.23],[1.18,.11,.24],[1.74,.82,.18],[2.39,.68,.12],[2.89,.14,.16],[3.30,-.48,.17],[3.73,-1.34,.13],[4.27,-1.82,.09],[4.80,-1.89,.06],[5.14,-1.56,.03],[4.90,-1.40,.016]];
    ribbon(mirrored(rootScroll),.24,.23,patina,0);
    ribbon(mirrored(rootScroll),.168,.227,gold,.18);
    const crest=[[.31,-.37,.13],[.69,.19,.19],[.78,.91,.17],[1.22,1.26,.08],[1.60,1.02,.045],[1.60,.76,.02]];
    ribbon(mirrored(crest),.21,.22,gold,.11);
    for(let i=0;i<5;i++){
      const u=i/4;
      const x=2.93+u*1.45,y=-1.12-u*.61;
      ribbon(mirrored([[x-.34,y-.24,.15],[x,y+.11,.22],[x+.20,y+.58-u*.34,.12]]),.137,.146,i%3===0?edge:gold,.085);
    }
    ribbon(mirrored([[2.93,-1.91],[3.45,-2.08],[4.07,-2.06],[4.45,-1.94]]),.085,.078,edge,.15);
  }
  for(let k=-5;k<=5;k++){
    const u=k/5;
    const stem=k*.093;
    const tip=[u*1.54,2.92-Math.abs(u)**1.4*1.28,.009];
    const frond=[[stem,.26,.056],[u*.56,1.12,.28],[u*1.03,tip[1]-.56,.25],tip];
    const width=.23-Math.abs(u)*.061;
    ribbon(frond,width,.20,patina,.056);
    ribbon(frond,width*.72,.163,gold,.19);
    ribbon(frond,.039,.049,edge,.30);
  }
  const gem=fit(0,-.52,.34);
  sphere(group,patina,...gem,.72*scale,1.03*scale,.36*scale,18);
  sphere(group,gold,...fit(0,-.48,.58),.51*scale,.79*scale,.43*scale,20);
  const oval=Array.from({length:25},(_,i)=>{
    const a=i/24*Math.PI*2;
    return [Math.sin(a)*.70,-.48+Math.cos(a)*.95,.23];
  });
  ribbon(oval,.106,.14,edge,.245);
  ribbon([[0,-1.52,.11],[-.33,-1.94,.24],[0,-2.27,.40],[.33,-1.94,.24],[0,-1.52,.11]],.16,.21,gold,.21);
  sphere(group,edge,...fit(0,-2.03,.44),.20*scale,.30*scale,.14*scale,12);
  for(const side of [-1,1]){
    const plume=[[.37,-1.10,.17],[.80,-1.49,.24],[1.44,-1.70,.27],[2.01,-1.62,.21],[2.37,-1.32,.14]];
    ribbon(plume.map(([x,y,z])=>[side*x,y,z]),.13,.12,edge,.21);
  }
}

function gildedApron(root,angle,gold,patina,edge){
  const group=at(root,0,-15.08,0,angle);
  const forward=10.86;
  const fit=([x,y,z=0])=>{
    const lateral=x*1.43;
    return [lateral,y*1.39,forward-.047*lateral*lateral+z];
  };
  const ribbon=(coords,w,d,material=gold)=>raised(group,material,coords.map(fit),w*1.19,d*1.14);
  for(const side of [-1,1]){
    const mirrored=coords=>coords.map(([x,y,z])=>[x*side,y,z]);
    const flourish=[[.25,-1.48,.13],[1.16,-1.39,.28],[2.05,-1.11,.33],[3.10,-.58,.18],[4.13,.08,.065],[4.38,.39,-.31],[4.03,.43,-.18],[3.53,.11,.25],[3.12,-.16,.37],[2.75,-.14,.42],[2.62,.05,.45]];
    const sweep=[[.41,-.10,.25],[1.17,.19,.23],[1.98,.41,.22],[2.82,.28,.12],[3.66,.36,.075],[4.16,.47,-.02]];
    ribbon(mirrored(sweep),.118,.12,edge);
    ribbon(mirrored(flourish),.33,.33,patina);
    ribbon(mirrored(flourish.map(([x,y,z])=>[x,y,z+.20])),.205,.20,gold);
    const curl=[[.38,-1.18,.33],[1.12,-.91,.38],[1.47,-.23,.39],[1.84,.12,.35],[2.30,.07,.32],[2.40,-.26,.38],[2.14,-.58,.40],[1.90,-.45,.43],[1.99,-.27,.49]];
    ribbon(mirrored(curl),.17,.18,gold);
    ribbon(mirrored([[.26,-1.95,.16],[.53,-2.27,.25],[.90,-2.34,.29],[1.11,-2.21,.22]]),.26,.20,gold);
    for(let j=0;j<5;j++){
      const x=.71+j*.49,y=-1.51+j*.205;
      ribbon(mirrored([[x-.16,y-.16,.37],[x+.12,y+.06,.45],[x+.33,y+.40,.35]]),.102,.115,edge);
    }
  }
  sphere(group,patina,...fit([0,-.88,.34]),.98,1.53,.40,17);
  sphere(group,gold,...fit([0,-.85,.61]),.74,1.12,.52,21);
  const oval=Array.from({length:23},(_,i)=>{
    const a=i/22*Math.PI*2;
    return [.70*Math.sin(a),-.88+.89*Math.cos(a),.51];
  });
  ribbon(oval,.095,.115,edge);
  for(let k=-3;k<=3;k++){
    const length=3.19-Math.abs(k)*.31;
    ribbon([[k*.09,-1.63,.22],[k*.185,-2.32,.46],[k*.21,-length+.28,.54],[k*.126,-length,.31]],.148,.19,gold);
  }
}

function feet(root,gold,patina,edge){
  const angles=[-1.23,1.23,Math.PI-1.23,Math.PI+1.23];
  for(const angle of angles){
    const foot=at(root,Math.sin(angle)*10.28,-14.38,Math.cos(angle)*10.28,angle);
    foot.scale.y=1.12;
    const leg=[[0,.34,-.20],[0,-.02,.43],[0,-.58,.76],[0,-1.29,.71],[0,-2.06,.67],[0,-2.94,1.13],[0,-3.53,1.63]];
    raised(foot,patina,leg,.71,.54,18);
    raised(foot,gold,leg.map(([x,y,z])=>[x,y,z+.34]),.47,.42,18);
    for(let i=0;i<4;i++){
      const y=-.32-i*.58,z=.68+(i%2)*.17;
      raised(foot,patina,[[-.54,y+.12,z],[0,y-.13,z+.53],[.54,y+.12,z]],.156,.13,12);
      raised(foot,gold,[[-.50,y+.15,z+.09],[0,y-.06,z+.64],[.50,y+.15,z+.09]],.122,.15,12);
    }
    for(const sign of [-1,1]){
      const claw=sphere(foot,gold,sign*.31,-3.57,1.65,.32,.23,.49,12);
      claw.rotation.y=sign*.34;
      raised(foot,edge,[[sign*.62,-.47,.87],[sign*.37,-.70,1.27],[sign*.30,-1.69,1.20],[sign*.20,-2.63,1.30]],.105,.13,13);
      raised(foot,gold,[[sign*.42,-.81,1.17],[sign*.62,-.89,1.10],[sign*.71,-.58,1.04],[sign*.55,-.36,.86]],.15,.21,12);
    }
  }
}

export function buildGlobe(parent) {
  const exhibit=at(parent);
  exhibit.name='Crystal globe on a gilded porcelain pedestal';
  const studio=globeBackdrop(exhibit);
  const root=at(exhibit);
  const environment=brassEnvironment();
  const ivory=new T.MeshPhysicalMaterial({
    color:'#fff1d3',roughness:.32,clearcoat:.50,clearcoatRoughness:.35,
    emissive:'#91724f',emissiveIntensity:.41,envMap:environment,envMapIntensity:.28
  });
  const trim=mat('#e9d9b9',{roughness:.38,emissive:'#a28258',emissiveIntensity:.31});
  const gold=mat('#e8aa36',{metalness:.76,roughness:.245,emissive:'#a45214',emissiveIntensity:.24,envMap:environment,envMapIntensity:1.05});
  const edgeGold=mat('#ffd96e',{metalness:.72,roughness:.22,emissive:'#a97524',emissiveIntensity:.27,envMap:environment,envMapIntensity:1.23});
  const patina=mat('#6c3c11',{metalness:.76,roughness:.31,emissive:'#4b2311',emissiveIntensity:.25,envMap:environment,envMapIntensity:.80});
  lathe(root,ivory,porcelainProfile);
  const groundShadow=contact(root,0,-19.86,.74,33,26);
  groundShadow.material=groundShadow.material.clone();
  const shadowOpacity=groundShadow.material.opacity;
  for(const [r,y,w,material] of [
    [10.96,-.30,.074,trim],[10.77,-2.94,.066,trim],
    [10.60,-14.13,.085,trim],[10.57,-14.78,.065,trim],
    [10.46,-15.49,.064,trim],[10.12,-15.91,.073,gold],
    [9.85,-16.11,.067,patina],[9.59,-16.21,.059,gold]
  ])tor(root,material,0,y,0,r,w,'xz');
  lathe(root,trim,[[0,-.21],[9.76,-.21],[9.84,-.15],[9.80,-.12],[0,-.12]]);
  for(const a of [0,Math.PI]){
    crown(root,a,gold,patina,edgeGold,1.29);
    gildedApron(root,a,gold,patina,edgeGold);
  }
  for(const a of [Math.PI/2,3*Math.PI/2])crown(root,a,gold,patina,edgeGold,.77);
  feet(root,gold,patina,edgeGold);

  const uniforms={
    daylight:studio.material.uniforms.daylight,
    shellFade:studio.material.uniforms.shellFade,
    lensExtent:{value:new T.Vector2()},
  };
  const angle=Math.acos((rimY-centerY)/radius);
  const sphereGeometry=new T.SphereGeometry(radius,64,42,0,2*Math.PI,0,angle);
  const rear=mesh(exhibit,sphereGeometry,crystal(T.BackSide,uniforms),0,centerY,0);
  rear.renderOrder=-10;
  const glass=crystal(T.FrontSide,uniforms);
  const front=mesh(exhibit,sphereGeometry,glass,0,centerY,0);
  front.renderOrder=90;
  const seam=mat('#f3dfad',{metalness:.14,roughness:.32,emissive:'#ab9051',emissiveIntensity:.32});
  tor(root,seam,0,.085,0,floorRadius,.050,'xz');
  bake(root);
  const pedestalMaterials=new Set();
  root.traverse(object=>{
    if(object.isMesh&&object!==groundShadow){
      object.material.alphaHash=true;
      pedestalMaterials.add(object.material);
    }
  });
  function entrance(fade,pedestalFade){
    studio.visible=rear.visible=front.visible=fade>0;
    uniforms.shellFade.value=fade;
    root.visible=pedestalFade>0;
    groundShadow.material.opacity=shadowOpacity*pedestalFade;
    for(const material of pedestalMaterials)material.opacity=pedestalFade;
  }
  return {root:exhibit,glass,entrance};
}
