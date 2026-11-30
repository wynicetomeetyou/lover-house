import { T,at,mat,coat,emit,M,mesh,box,round,sphere,cyl,rod,tor,curve,plane,texture,contact,glow,wash,rand } from './kit.mjs';
import { snowM } from './architecture.mjs';
import { snowMaterial, projectUV } from './surfaces.mjs';
import { globeSize } from './globe.mjs';
import { H } from './layout.mjs';
import { frontYardWeight,globeSnowHeight,landHeight } from './globe-yard-layout.mjs';
import { buildPicketFence,treeLights } from './globe-garden.mjs';
import { maxSnowAmount,snowCount } from './snow-density.mjs';
const under=coat('#071021',.025);
const snowTerrain=snowMaterial(true);
function terrain(p,compact){
  const r=rand(169),nx=compact?77:100,nz=compact?69:75;
  const extentX=compact?globeSize.floorRadius:14.8;
  const extentZ=compact?globeSize.floorRadius:10.45;
  const center=compact?0:.91;
  const pos=[],cols=[],idx=[];
  const base=new T.Color(compact?'#d9dbc1':'#a3b7d4');
  const c1=new T.Color(compact?'#b4ba96':'#718bb7'), c2=new T.Color(compact?'#f0eed4':'#dae4f2');
  const green=new T.Color('#509b98'),blue=new T.Color('#717ac9'),warm=new T.Color('#e2b48a');
  const driftSnow=new T.Color('#f0f3f7');
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=i/nx*2-1,v=j/nz*2-1;
    const x=extentX*u*Math.sqrt(1-v*v/2),z=center+extentZ*v*Math.sqrt(1-u*u/2);
    const distance=Math.hypot(x/extentX,(z-center)/extentZ);
    const y=compact?globeSnowHeight(x,z):landHeight(x,z);
    pos.push(x,y,z);
    const t=.29+.11*Math.sin(x*.4+z*.41)+.12*Math.cos(z*.3-x*.36)+.08*r();
    const c=base.clone().lerp(c1,t).lerp(c2,.22+.16*Math.sin(x*.81+z*.45));
    const front=Math.exp(-((z-3.4)**2)/16);
    c.lerp(green,.44*front*Math.exp(-((x+3.9)**2)/6.8));
    c.lerp(blue,.52*front*Math.exp(-((x-4.15)**2)/7.1));
    c.lerp(warm,.66*Math.exp(-((Math.abs(x)-8.96)**2+(z-5.0)**2)/2.8));
    if(compact)c.lerp(driftSnow,.33*frontYardWeight(x,z));
    c.multiplyScalar(1-(compact?.24:.56)*Math.max(0,(distance-.7)/.30));
    cols.push(c.r,c.g,c.b);
    const k=j*(nx+1)+i;
    if(i&&j)idx.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();
  mesh(p,projectUV(g,.43),snowTerrain);
  if(compact)return;
  // A shallow, rounded display base under the snow.
  const pos2=[],ii=[],colors=[];
  const levels=[[1,-.036],[1.003,-.107],[.995,-.23],[.985,-.27]];
  const N=156;
  for(let j=0;j<levels.length;j++){
    for(let i=0;i<=N;i++){
      const a=Math.PI*2*i/N,[s,y]=levels[j],x=Math.cos(a)*14.8*s,z=.91+Math.sin(a)*10.45*s;
      // First ring follows the square-to-disc mapping used for the terrain.
      const yy=j===0?landHeight(x,z)-.012:y;
      pos2.push(x,yy,z);
      const cc=new T.Color(['#425981','#233659','#132540','#081326'][j]);
      colors.push(cc.r,cc.g,cc.b);
      const k=j*(N+1)+i;if(j&&i)ii.push(k-N-2,k-N-1,k,k-N-2,k,k-1);
    }
  }
  const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(pos2,3));g2.setAttribute('color',new T.Float32BufferAttribute(colors,3));g2.setIndex(ii);g2.computeVertexNormals();
  mesh(p,g2,coat('#ffffff',.025,{vertexColors:true,side:T.DoubleSide}));
  const baseDisk=cyl(p,under,0,-.252,.91,1,1,.032,96);baseDisk.scale.set(14.57,.032,10.29);
}
function path(p,compact){
  const gen=rand(73);
  const stones=['#536482','#62728d','#5b6b92','#5c708e','#71809c'].map(x=>coat(x,.035,{roughness:.80}));

  for(let j=0;j<(compact?4:10);j++){
    const z=(compact?4.19:5.26)+j*.534;
    const x=(gen()-.5)*.074;
    const slab=round(p,stones[j%5],x,.011+(gen()-.5)*.014,z,1.97+gen()*.095,.082,.504,.038);
    slab.rotation.y=(gen()-.5)*.034;
    for(const sign of [-1,1]){
      const edgeX=sign*(.91+gen()*.061);
      const y=landHeight(edgeX,z);
      const w=.19+gen()*.096,h=.083+gen()*.043,d=.24+gen()*.075;
      if(!compact)sphere(p,snowM,edgeX,y-.012,z,w,h,d,10);
    }
  }
  for(const s of [-1,1])for(const z of (compact?[4.67]:[5.27,7.09,8.74])){
    const x=s*1.34,b=at(p,x,compact?globeSnowHeight(x,z)+.016:landHeight(x,z)+.076,z);
    rod(b,M.bronze,[0,0,0],[0,.46,0],.024,.017);
    cyl(b,M.iron,0,.317,0,.11,.092,.038,8);
    cyl(b,M.bulb,0,.417,0,.061,.085,.16,8);
    cyl(b,M.iron,0,.52,0,.022,.112,.061,8);
    sphere(b,snowM,0,.55,0,.064,.026,.064,12);
    glow(b,'#ffcb8b',0,.43,.02,.87,.55);
    wash(b,'#ffc586',0,-.023,0,1.58,1.53,.55,-Math.PI/2);
  }
  for(let j=0;j<5;j++)round(p,stones[(j+1)%5],0,-.029,-4.33-j*.61,1.25-j*.034,.095,.54,.048);
  for(const x of [-7.2,7.2])contact(p,x,.045,0,3.5,8.1);
}
function lampPost(p,x,z){
  const y=landHeight(x,z),g=at(p,x,y,z);
  const bronze=coat('#304253',.12,{metalness:.42}), sil=coat('#927c71',.12,{metalness:.33});
  cyl(g,bronze,0,.081,0,.22,.271,.162,12);
  cyl(g,sil,0,.175,0,.151,.205,.13,12);
  cyl(g,bronze,0,1.18,0,.065,.115,2.04,12);
  for(const yy of [.29,.37,.57,1.77,2.08,2.19])cyl(g,sil,0,yy,0,.111,.111,.043,12);
  for(let j=0;j<3;j++){
    const a=j*2.094+.23,dir=[Math.sin(a),Math.cos(a)],l=j===0?.13:.40,dy=j===0?.26:0;
    curve(g,bronze,[[0,1.91,0],[dir[0]*l*.73,1.90+dy*.18,dir[1]*l*.73],[dir[0]*l,2.05+dy*.51,dir[1]*l],[dir[0]*l,2.24+dy,dir[1]*l]],.042,18);
    const ll=at(g,dir[0]*l,2.29+dy,dir[1]*l,.15);
    cyl(ll,bronze,0,-.045,0,.157,.128,.049,8);
    cyl(ll,emit('#ffc988',2.45),0,.12,0,.181,.136,.291,8);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
      rod(ll,bronze,[dx*.136,-.028,dz*.136],[dx*.182,.266,dz*.182],.011);
    }
    cyl(ll,bronze,0,.301,0,.054,.198,.096,8);
    sphere(ll,snowM,0,.344,0,.17,.062,.16,13);
    sphere(ll,sil,0,.405,0,.027,.044,.027,9);

  }
  glow(g,'#ffba86',0,2.43,.16,4.5,.57,3.6);
  glow(g,'#e5906d',0,2.50,.16,7.2,.17,5.6);
  wash(g,'#d89a75',0,.05,0,4.4,4.4,.16,-Math.PI/2);
  contact(g,0,.018,0,1.1,1.0);
}
const pineM=snowMaterial(true);
const trunk=coat('#36443f',.1);
function pine(p,x,z,h,radius,seed,miniature,distant=false,bulbs=null){
  const gen=rand(seed),y=landHeight(x,z)-.013,g=at(p,x,y,z);
  const sparkle=rand(seed+77);
  cyl(g,trunk,0,h*.488,0,h*.0068,h*.047,h*.988,9);
  const foliage=[],colors=[],inds=[];
  const dark=new T.Color(miniature?'#184a27':'#142b32');
  const bright=new T.Color(miniature?'#548744':'#31524e');
  const snow=new T.Color(miniature?'#c2cd8b':'#aec8e8');
  const lowSnow=new T.Color(miniature?'#547447':'#586f92');
  function bough(a,y,len,spread,drop,amount){
    const n=distant?5:6, steps=!distant&&len>.44?5:4, xx=Math.cos(a),zz=Math.sin(a),start=foliage.length/3;
    for(let j=0;j<steps;j++){
      const t=j/(steps-1), f=Math.sin(Math.PI*(.07+t*.916));
      for(let k=0;k<n;k++){
        const b=Math.PI*2*k/n,rad=Math.cos(b)*spread*f, vert=Math.sin(b)*spread*f*(.34+.15*Math.sin(j));
        const rr=len*t+.041*len*Math.sin(j*.7+k*1.8+a);
        const hx=xx*rr-zz*rad,hz=zz*rr+xx*rad,hy=y-drop*t**1.63+vert+(.035*Math.sin(j*2.5+k*5))*len;
        foliage.push(hx,hy,hz);
        const snowy=Math.sin(b)>amount+.51*(gen()-.15)+.23*t+(miniature?.26:0);
        const col=snowy?snow.clone().lerp(lowSnow,.10+gen()*.65):dark.clone().lerp(bright,.13+gen()*.59);
        colors.push(col.r,col.g,col.b);
        if(j){
          const a=start+j*n+k,b=start+j*n+(k+1)%n;
          inds.push(a-n,b,b-n,a-n,a,b);
        }
      }
    }
  }
  const layers=distant ? (h>6?13:9) : (h>6?17:11);
  for(let j=0;j<layers;j++){
    const t=j/layers, ht=h*((miniature?.107:.185)+t*(miniature?.894:.821)), R=radius*(1-t)**.95*(.86+gen()*.27);
    const branches=h>6?(j<4?10:j<11?8:6):(j<5?7:5);
    for(let k=0;k<branches;k++){
      const a=k*Math.PI*2/branches+j*.719+gen()*.39;
      const len=R*(.79+gen()*.39);
      const branchY=ht+(gen()-.5)*h*.048;
      const spread=len*(.23+gen()*.15),drop=h*(.039+gen()*.058)*(1-t*.53);
      bough(a,branchY,len,spread,drop,.02+gen()*.44);
      if(bulbs&&j<layers-1&&j%2===0){
        const count=h>6?2:1;
        for(let i=0;i<count;i++){
          const r=len*(.76+sparkle()*.19),side=(i===0?-.38:.46)*spread;
          bulbs.push([x+Math.cos(a)*r-Math.sin(a)*side,
            y+branchY-drop*(r/len)**1.63+.09+spread*.29,
            z+Math.sin(a)*r+Math.cos(a)*side,(j*2+k+i*3+Math.floor(sparkle()*3))%6,
            .254+sparkle()*.084]);
        }
      }
      if(j<layers*.65){
        bough(a+.18,ht+h*.021,len*.58,len*.16,h*.041,.15+gen()*.31);
        if(!distant&&k%2===0)bough(a-.24,ht-h*.012,len*.79,len*.12,h*.051,.09+gen()*.34);
      }
    }
  }
  for(let j=0;j<5;j++){
    const t=j/4,ht=h*(.91+t*.087),r=radius*(.20-t*.174);
    for(let k=0;k<6;k++)bough(k*Math.PI/3+j*1.24,ht,r,r*.34,h*(.035-t*.028),t*.13);
  }
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(foliage,3));o.setAttribute('color',new T.Float32BufferAttribute(colors,3));o.setIndex(inds);o.computeVertexNormals();
  mesh(g,projectUV(o,1.51,1.05),pineM);
  contact(g,0,.022,0,radius*2.8,radius*1.97);
}
function shrubs(p,x,z,h,seed){
  const gen=rand(seed),y=landHeight(x,z),g=at(p,x,y,z);
  const greens=['#29535d','#3c6470','#517583'].map(x=>coat(x,.14));
  for(let i=0;i<12;i++){
    const a=gen()*Math.PI*2,r=gen()*h*.81,xx=Math.cos(a)*r,zz=Math.sin(a)*r;
    const ht=h*(1.03-r/h*.64)*(.62+gen()*.39),w=h*(.16+gen()*.17);
    const c=sphere(g,greens[i%3],xx,ht*.48,zz,w,ht*.53,w,8);c.rotation.z=(gen()-.5)*.46;
    sphere(g,snowM,xx-w*.11,ht*.78,zz+w*.03,w*.84,ht*.25,w*.9,10);
  }
}
export function buildSnowfield(parent,compact=false){
  const p=at(parent);p.name=compact?'Snow inside globe':'Winter landscape';
  terrain(p,compact);path(p,compact);
  const trees=compact?[[-6.94,-.51,8.16,1.65],[7.02,-.64,8.60,1.68],[-5.62,-4.3,6.2,1.14],[5.75,-4.32,6.32,1.19],[-4.02,-6.61,5.05,.99],[3.78,-6.50,5.23,1.03],[-7.10,2.39,3.91,.91],[7.04,2.60,4.0,.88]]:[[-9.79,-.98,9.11,1.94],[10.10,-1.17,9.58,2.06],[-10.54,-4.91,7.2,1.55],[11.75,-4.86,7.6,1.61],[-12.05,-1.58,5.47,1.13],[12.44,-1.65,5.01,1.18],[-12.02,1.55,3.65,1.05],[11.94,2.17,4.10,1.05],[-8.90,-6.82,3.77,.99],[9.43,-6.38,4.06,.96],[-7.77,6.7,2.75,.74],[7.93,6.31,2.94,.78]];
  const bulbs=compact?[]:null;
  for(const [i,[x,z,h,r]] of trees.entries())pine(p,x,z,h,r,53+i*859,compact,false,bulbs);
  if(compact){
    buildPicketFence(p,globeSnowHeight);
    p.userData.treeLights=treeLights(p,bulbs);
  }
  const bushes=compact?[[-6.43,3.87,.60],[6.43,3.83,.62],[-7.55,4.79,.61],[7.55,4.83,.67],[-4.54,-3.72,.48],[4.45,-3.80,.48],[-2.6,-3.96,.41],[2.62,-3.94,.41]]:[[-6.43,3.83,.60],[6.46,3.79,.61],[-7.81,4.20,.57],[7.88,4.18,.59],[-10.86,3.39,.72],[10.78,2.97,.77],[-7.67,-3.75,.61],[7.85,-3.63,.64],[-4.54,-3.72,.48],[4.45,-3.8,.48],[-2.6,-3.96,.41],[2.62,-3.94,.41]];
  for(const [i,[x,z,h]] of bushes.entries())shrubs(p,x,z,h,384*i+43);
  const rng=rand(8317);
  for(let i=0;i<42;i++){
    const x=(rng()-.5)*25.1,z=3.06+rng()*5.56;
    if(Math.abs(x)<2.25||((x/14)**2+((z-.91)/9.5)**2)>.94||(compact&&Math.hypot(x,z)>9.50))continue;
    const y=compact?globeSnowHeight(x,z):landHeight(x,z),s=.14+rng()*.49,h=.04+rng()*.103;
    if(!compact||frontYardWeight(x,z)<.20)sphere(p,snowM,x,y-.02,z,s,h,s*.76,10);
  }
  const lampX=compact?6.25:9.0,lampZ=compact?4.60:5.07;
  lampPost(p,-lampX,lampZ);lampPost(p,lampX,lampZ);
  return p;
}
export function buildWalkPines(parent){
  const p=at(parent);p.name='Snowy garden seen through the windows';
  const trees=[
    [-4.26,6.49,3.15,.93],[-5.95,6.03,3.87,1.14],[-2.46,7.26,3.10,1.00],[-1.70,7.88,2.67,.59],
    [2.65,7.38,5.10,1.04],[4.63,6.66,5.76,1.13],
    [-7.70,-2.80,6.35,1.20],[8.55,1.83,5.47,1.17],
    [-.86,-8.27,10.18,1.48],[1.41,-8.61,6.1,1.12],
  ];
  trees.forEach(([x,z,h,r],i)=>pine(p,x,z,h,r,317+i*491,false,true));
  return p;
}
export function snowfall(parent){
  const r=rand(916),gardenCount=3040,positions=[],motion=[],nearFacade=[],snowRank=[];
  const gardenLimit=snowCount(gardenCount,maxSnowAmount);
  for(let i=0;i<gardenLimit;i++){
    const angle=r()*Math.PI*2,range=Math.sqrt(r())*13.15;
    const mass=r();
    positions.push(Math.cos(angle)*range,r(),Math.sin(angle)*range);
    motion.push(.016+mass**1.42*.059+r()*.009,.44+mass*.88+r()*.30,r()*Math.PI*2,.21+r()*.52);
    nearFacade.push(0);
    snowRank.push((i+1)*100/gardenCount);
  }
  // Concentrate extra snow just outside each elevation instead of throughout
  // the whole globe. The start positions leave room for the wind to sway.
  const windowRandom=rand(7029),scale=globeSize.modelScale;
  const {halfWidth,z,ridge}=H;
  const elevations=[
    {count:320,halfSpan:halfWidth*scale+.37,edge:z*scale,direction:1,alongX:true},
    {count:306,halfSpan:halfWidth*scale+.37,edge:z*scale,direction:-1,alongX:true},
    {count:184,halfSpan:z*scale+.47,edge:halfWidth*scale,direction:1,alongX:false},
    {count:184,halfSpan:z*scale+.47,edge:halfWidth*scale,direction:-1,alongX:false},
  ];
  for(const {count,halfSpan,edge,direction,alongX} of elevations){
    const limit=snowCount(count,maxSnowAmount);
    for(let i=0;i<limit;i++){
      const along=(windowRandom()*2-1)*halfSpan;
      const outside=direction*(edge+.27+windowRandom()**1.46*1.48);
      const mass=windowRandom();
      positions.push(alongX?along:outside,windowRandom(),alongX?outside:along);
      motion.push(.024+mass**1.42*.029,.40+mass*.73+windowRandom()*.22,windowRandom()*Math.PI*2,.60+windowRandom()*.31);
      nearFacade.push(alongX?1:2);
      snowRank.push((i+1)*100/count);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('particle',new T.Float32BufferAttribute(motion,4));
  g.setAttribute('nearFacade',new T.Float32BufferAttribute(nearFacade,1));
  g.setAttribute('snowRank',new T.Float32BufferAttribute(snowRank,1));
  g.setDrawRange(0,gardenCount);
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0},pixelScale:{value:1},perspectiveWeight:{value:0},compact:{value:0},centerY:{value:globeSize.centerY},radius:{value:globeSize.radius},modelScale:{value:scale},daylight:{value:0},snowAmount:{value:100}},
    vertexShader:`
      uniform float time,pixelScale,perspectiveWeight,compact,centerY,radius,modelScale,snowAmount;
      attribute vec4 particle;
      attribute float nearFacade;
      attribute float snowRank;
      varying float vFade;
      varying float vFocus;
      varying float vDefinition;
      void main(){
        if(snowRank>snowAmount+.025){
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          return;
        }
        float top=mix(15.2,12.5,compact);
        if(nearFacade>.5)top=${(ridge*scale+1.55).toFixed(3)};
        float progress=fract(position.y+time*particle.y/top);
        float sway=time*(.91+particle.w)+particle.z;
        float wind=sin(time*.56)+.39*sin(time*1.43+.9);
        float drift=(progress-.5)*(1.07+particle.w*1.5)+wind*.28+sin(sway)*(.05+particle.w*.30);
        float flutter=.14*wind+cos(sway*.81)*particle.w*.18;
        vec2 windOffset=vec2(drift,flutter);
        if(nearFacade>.5)windOffset=nearFacade<1.5?vec2(drift*.80,flutter*.69):vec2(flutter*.69,-drift*.67);
        vec3 p=vec3(position.x+windOffset.x,top*(1.-progress)+.07*sin(sway*.74),position.z+windOffset.y);
        vFade=smoothstep(0.,.11,progress)*(1.-smoothstep(.91,1.,progress))*particle.w;
        if(compact>.5){
          float distanceFromCenter=length(p-vec3(0.,centerY,0.));
          vFade*=1.-smoothstep(radius-1.05,radius-.36,distanceFromCenter);
          vec3 house=p/modelScale;
          float roof=11.75-.45*abs(house.x);
          if(abs(house.x)<7.12 && house.z>-3.25 && house.z<3.18 && house.y<roof) vFade=0.;
          if(abs(house.x)<1.35 && house.z>=3.18 && house.z<4.54 && house.y<2.59) vFade=0.;
        }
        vec4 view=modelViewMatrix*vec4(p,1.);
        float depth=max(.2,-view.z);
        float scaleUp=mix(1.14,1.23,(1.-smoothstep(3.2,9.2,depth))*perspectiveWeight);
        float size=particle.x*scaleUp*pixelScale/mix(1.,depth,perspectiveWeight);
        vDefinition=step(.5,nearFacade)*smoothstep(1.75,3.4,size)*(1.-smoothstep(4.5,8.6,depth));
        gl_PointSize=clamp(size,.9,11.5);
        vFocus=smoothstep(3.1,8.1,size);
        vFade*=smoothstep(.17,1.15,depth)*(1.-.36*vFocus*(1.-.52*vDefinition))*clamp(size+.22,.46,1.);
        gl_Position=vFade<.012?vec4(2.,2.,2.,1.):projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float daylight;
      varying float vFade;
      varying float vFocus;
      varying float vDefinition;
      void main(){
        vec2 delta=gl_PointCoord-.5;
        delta.x-=delta.y*.18;
        float d=length(delta*vec2(2.36,2.0));
        float ordinary=1.-smoothstep(mix(.35,.03,vFocus),.97,d);
        float defined=1.-smoothstep(.70,.98,d);
        float a=mix(ordinary,defined,vDefinition)*vFade;
        if(a<.015)discard;
        vec3 color=mix(vec3(.82,.91,1.),vec3(.98,.99,1.),daylight);
        float rim=smoothstep(.43,.81,d)*vDefinition*daylight;
        color=mix(color,vec3(.48,.61,.75),rim*.65);
        gl_FragColor=vec4(color,a*(1.-daylight*.08)+a*vDefinition*.12);
      }`
  });
  const o=new T.Points(g,m);
  o.frustumCulled=false;
  o.renderOrder=14;
  let windowSnow=false;
  o.userData.setSnowAmount=(amount,withWindows)=>{
    if(amount===m.uniforms.snowAmount.value&&withWindows===windowSnow)return;
    windowSnow=withWindows;
    m.uniforms.snowAmount.value=amount;
    g.setDrawRange(0,withWindows?nearFacade.length:snowCount(gardenCount,amount));
  };
  parent.add(o);
  return o;
}

