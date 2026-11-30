import { T, rand } from './kit.mjs';

// A continuous pen path. Each row ends at the next point on the signature.
const strokes=[
  // Looped capital and entry flourish.
  [41,67,105,53,130,19], [151,-9,109,-9,86,22], [65,51,61,102,39,111],
  [14,122,2,96,20,86], [34,77,53,82,71,84], [87,87,100,78,108,68],
  // o
  [120,54,136,58,137,71], [139,82,126,94,115,89],
  [103,86,101,73,111,66], [119,61,128,68,133,74], [141,82,149,78,154,70],
  // v
  [158,63,163,56,167,61], [170,69,157,86,168,92], [179,96,197,69,196,58],
  [195,49,190,54,191,61], [193,71,201,77,211,73],
  // e
  [225,69,233,57,222,56], [214,55,203,65,204,76],
  [205,90,223,94,237,84], [250,75,258,66,263,58],
  // r and outgoing swash.
  [270,48,259,47,255,54], [251,62,261,69,272,66], [288,61,281,68,274,82],
  [263,106,281,100,296,93], [316,84,337,75,360,82], [369,84,374,87,378,89],
];

function sampleStroke(){
  const pen=new T.Path();
  pen.moveTo(9,65);
  for(const segment of strokes)pen.bezierCurveTo(...segment);
  return pen.getSpacedPoints(540);
}

function putOnSnow(x,y,height,lift=0){
  // Extend along the ground so the handwriting reads at the globe's low viewing angle.
  const worldX=(x-193)*.0215;
  const worldZ=5.26+y*.034-.019*Math.max(0,y-82);
  return [worldX,height(worldX,worldZ)+.012+lift,worldZ];
}

function strokeFrame(points,i){
  const prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)];
  const dx=next.x-prev.x,dy=next.y-prev.y,length=Math.hypot(dx,dy)||1;
  const s=i/(points.length-1);
  const taper=.38+.62*T.MathUtils.smoothstep(Math.min(s,1-s),0,.036);
  const halfWidth=(2.60+2.62*Math.abs(dy)/length)*taper;
  return [-dy/length*halfWidth,dx/length*halfWidth];
}

function inkMesh(points,height,uniforms){
  const geometry=new T.BufferGeometry(),positions=[],coords=[],indices=[];
  const across=[-1,-.55,0,.55,1];
  for(const [i,point] of points.entries()){
    const s=i/(points.length-1);
    const [nx,ny]=strokeFrame(points,i);
    for(const [j,edge] of across.entries()){
      positions.push(...putOnSnow(point.x+nx*edge,point.y+ny*edge,height,(1-edge*edge)*.005));
      coords.push(s,edge);
      const k=i*across.length+j;
      if(i&&j)indices.push(k-6,k-5,k,k-6,k,k-1);
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('pen',new T.Float32BufferAttribute(coords,2));
  geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec2 pen;
      varying vec2 ink;
      varying vec3 viewRay;
      void main(){
        ink=pen;
        viewRay=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)
          :cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float reveal,scatter,daylight;
      varying vec2 ink;
      varying vec3 viewRay;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        float s=ink.x;
        vec2 grid=vec2(s*294.,(ink.y+1.)*2.45);
        grid.x+=mod(floor(grid.y),2.)*.5;
        vec2 cell=floor(grid);
        float seed=hash(cell), second=hash(cell+vec2(38.,61.));
        vec2 grain=fract(grid)-.5-(vec2(seed,second)-.5)*.24;
        grain=abs(vec2(grain.x+grain.y*.39,grain.y-grain.x*.59));
        float footprint=max(fwidth(grid.x),fwidth(ink.y)*2.45);
        float polygon=max(grain.x*.87+grain.y*.35,grain.y);
        float faceted=1.-smoothstep(.245,.325+min(.1,footprint*.13),polygon);
        // Let individual flecks fill the stroke just behind the moving pen tip.
        float landedFor=reveal-s-mix(.004,.023,seed);
        if(landedFor<0. || scatter>.18+.64*s+.17*seed || abs(ink.y)>1.-.105*second)discard;

        // Short, irregular facets with separate normals make this read as glitter sand.
        vec3 facetNormal=normalize(vec3((seed-.5)*1.25,1.,(second-.5)*1.48));
        vec3 halfRay=normalize(normalize(viewRay)+normalize(mix(vec3(-.5,1.,-.28),vec3(-.52,1.,.48),daylight)));
        float facet=pow(max(dot(facetNormal,halfRay),0.),21.);
        vec3 rose=mix(vec3(.73,.033,.31),vec3(.56,.022,.25),daylight);
        vec3 petal=mix(vec3(1.,.31,.63),vec3(.97,.21,.51),daylight);
        vec3 mica=mix(vec3(.98,.66,.86),vec3(1.,.89,.92),step(.86,second));
        vec3 color=mix(rose,petal,.19+faceted*(.30+.44*seed));
        color=mix(color,mica,faceted*clamp(facet*1.03+.62*smoothstep(.86,.98,second),0.,1.));
        color=mix(color,mix(rose,petal,.59),.70*smoothstep(.64,2.6,footprint));
        float fresh=(1.-smoothstep(.012,.058,landedFor))*(1.-smoothstep(.0,.18,scatter));
        gl_FragColor=vec4(mix(color,vec3(1.,.64,.82),fresh*.45),1.);
      }`,
  });
  return new T.Mesh(geometry,material);
}

function glitterPoints(points,height,uniforms){
  const random=rand(67018),positions=[],seeds=[],directions=[];
  const ground=points.map(point=>putOnSnow(point.x,point.y,height));
  for(let i=0;i<384;i++){
    const s=(i+random())/384,index=Math.round(s*(points.length-1));
    const point=points[index], [nx,ny]=strokeFrame(points,index);
    const grain=(random()-.5)*1.68;
    positions.push(...putOnSnow(point.x+nx*grain,point.y+ny*grain,height,.017));
    seeds.push(s,random(),random(),random());
    const before=ground[Math.max(0,index-1)],after=ground[Math.min(points.length-1,index+1)];
    const dx=after[0]-before[0],dz=after[2]-before[2];
    const length=Math.hypot(dx,dz)||1;
    directions.push(dx/length,dz/length);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
  geometry.setAttribute('strokeDirection',new T.Float32BufferAttribute(directions,2));
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius+=1.6; // Allow for the outward flight during the dissolve.
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec4 seed;
      attribute vec2 strokeDirection;
      uniform float reveal,scatter,time,pixelHeight,daylight;
      varying vec4 glint;

      float reflectionAt(vec3 p){
        vec3 viewRay=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)
          :normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
        // Each grain has a fixed tilt. Only grains aligned with the view and light flare.
        vec3 facet=normalize(vec3((seed.y-.5)*2.04,1.,seed.z*1.92-.28));
        vec3 key=normalize(mix(vec3(-.58,1.,-.24),vec3(-.48,1.,.19),daylight));
        vec3 fill=normalize(vec3(.66,1.,-.51));
        float primary=smoothstep(.977,.9994,dot(facet,normalize(viewRay+key)));
        float secondary=smoothstep(.985,.9996,dot(facet,normalize(viewRay+fill)));
        return max(primary,secondary*.86);
      }

      float restingGlint(){
        // Separate phase, period, and brightness keep the grains from pulsing together.
        float period=mix(2.3,5.7,seed.z);
        float clock=time/period+seed.y*7.;
        float beat=floor(clock);
        float seconds=fract(clock)*period;
        float chance=fract(sin(beat*12.9898+seed.w*78.233)*43758.54);
        float strength=smoothstep(.17,.95,chance);
        float pulse=smoothstep(0.,.14,seconds)*(1.-smoothstep(.15,mix(.38,.66,seed.w),seconds));
        float settled=smoothstep(1.01,1.085,reveal)*(1.-smoothstep(0.,.18,scatter));
        return pulse*strength*settled;
      }

      void main(){
        float s=seed.x;
        float birth=.18+.64*s+.17*seed.w;
        float released=smoothstep(birth,birth+.25,scatter);
        vec3 p=position+released*vec3((seed.y-.42)*1.31,.34+seed.w*.73,-.26-seed.z*.45);

        // Approach the stroke in a low curl and finish at the exact resting position.
        float age=reveal-s-mix(.002,.012,seed.w);
        float lead=mix(.057,.132,seed.z);
        float arrival=clamp(1.+age/lead,0.,1.);
        float remaining=pow(1.-arrival,1.30);
        vec2 normalAcross=vec2(-strokeDirection.y,strokeDirection.x);
        float side=seed.y<.5?-1.:1.;
        float curl=.19*sin(arrival*3.14+seed.z*2.8);
        vec2 sweep=(strokeDirection*mix(-.38,.48,seed.z)
          +normalAcross*(side*mix(.26,.81,seed.w)+curl))*remaining;
        p+=vec3(sweep.x,remaining*mix(.21,.52,seed.y)+.12*sin(arrival*3.14),sweep.y);

        float writing=1.-smoothstep(.0,.18,scatter);
        float landed=smoothstep(.86,1.,arrival);
        float gathering=smoothstep(.03,.39,arrival)*(1.-landed)*writing;
        float fresh=landed*(1.-smoothstep(.004,.060,age))*writing;
        float reflected=reflectionAt(p);
        float shimmer=.94+.06*sin(time*(1.2+seed.w)+seed.y*41.);
        float angleGleam=mix(pow(reflected,.68),reflected,daylight)*shimmer;
        float gleam=mix(angleGleam,1.,restingGlint()*.76);
        float star=smoothstep(.64,.91,gleam)*step(.74,seed.w);
        float still=(.07+.19*seed.w+1.30*gleam)*landed;
        float gatheringLight=gathering*mix(.53,.94,seed.w);
        float tipLight=fresh*mix(.39,.91,seed.z);
        float fading=1.-smoothstep(birth+.04,birth+.38,scatter);
        float opacity=(max(still,tipLight)+gatheringLight)*fading;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        float size=.066+seed.w*.065+gleam*.079+star*.070+tipLight*.103+gathering*.087+released*.06;
        float px=size*projectionMatrix[1][1]*pixelHeight*.5/max(1.,abs(gl_Position.w));
        // Keep the brightest facets pixel-resolvable in the full-globe view.
        float brightness=max(gleam,max(tipLight,gathering*.67));
        gl_PointSize=clamp(px,mix(1.5,4.85,brightness)+star*1.6,14.);
        glint=vec4(opacity,max(star,tipLight*.58),seed.y,brightness);
      }`,
    fragmentShader:`
      varying vec4 glint;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        vec2 p=abs(vec2(v.x+v.y*(glint.z-.5)*.64,v.y));
        float r=length(p);
        float core=1.-smoothstep(.20,.67,(p.x+p.y)*.82);
        float wings=exp(-p.x*16.-p.y*2.8)+exp(-p.y*16.-p.x*2.8);
        float a=(core+wings*glint.y*.71)*glint.x*(1.-smoothstep(.73,1.,r));
        if(a<.009)discard;
        vec3 pink=vec3(1.,.40,.66);
        vec3 highlight=mix(vec3(1.,.91,.98),vec3(1.,.985,.93),glint.z);
        vec3 tint=mix(pink,highlight,smoothstep(.13,.58,glint.w));
        gl_FragColor=vec4(tint,min(a,1.));
      }`,
  });
  const stars=new T.Points(geometry,material);
  stars.renderOrder=12;
  return stars;
}

export function snowLettering(parent,height){
  const uniforms={reveal:{value:1.10},scatter:{value:0},time:{value:0},pixelHeight:{value:1},daylight:{value:0}};
  const points=sampleStroke();
  const ink=inkMesh(points,height,uniforms),stars=glitterPoints(points,height,uniforms);
  ink.name='Handwritten Lover on the snow';
  let onScreen=false;
  stars.onBeforeRender=()=>{onScreen=true;};
  parent.add(ink,stars);
  return {
    uniforms,
    isOnScreen:()=>onScreen,
    update({reveal,scatter},time,daylight){
      onScreen=false;
      uniforms.reveal.value=reveal;
      uniforms.scatter.value=scatter;
      uniforms.time.value=time;
      uniforms.daylight.value=Number(daylight);
      ink.visible=reveal>0&&scatter<1;
      stars.visible=reveal>-.14&&scatter<1.25;
    },
  };
}
