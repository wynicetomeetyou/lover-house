import {T,at,mat,coat,emit,M,mesh,box,round,sphere,cyl,rod,tor,curve,outline,plane,texture,contact,glow,wash,rand} from './kit.mjs';
import { fabric } from './surfaces.mjs';
export {M};
export function sofa(p,x,y,z,w,colors,a=0){
  const g=at(p,x,y,z,a),[c,c2,c3]=colors.map(fabric), d=.87;
  round(g,c,0,.245,0,w,.28,d,.095);
  for(const i of [-1,1])for(const j of [-1,1])rod(g,M.wood,[i*(w/2-.17),.147,j*.31],[i*(w/2-.135),.017,j*.34],.036,.031);
  const n=w>1.8?3:w>1.2?2:1;
  for(let i=0;i<n;i++){
    const cw=(w-.35)/n,cx=(i-(n-1)/2)*cw;
    round(g,c2,cx,.441,.068,cw-.028,.17,.68,.071);
    round(g,c2,cx,.684,-.31,cw-.025,.53,.24,.075).rotation.x=-.12;
    for(const j of [-1,1])sphere(g,c,cx+j*cw*.19,.718,-.186,.016,.017,.009,8);
    curve(g,c,[[cx-cw*.43,.434,.385],[cx-cw*.33,.432,.408],[cx,.430,.415],[cx+cw*.33,.432,.408],[cx+cw*.43,.434,.385]],.009,10);
    curve(g,c,[[cx-cw*.42,.849,-.201],[cx-cw*.28,.884,-.190],[cx,.887,-.188],[cx+cw*.28,.884,-.190],[cx+cw*.42,.849,-.201]],.008,10);
  }
  round(g,c,0,.689,-.397,w,.55,.137,.068);
  for(const s of [-1,1])round(g,c,s*(w/2-.095),.512,.025,.186,.302,.76,.083);
  if(c3)for(const s of [-1,1]){
    const o=round(g,c3,s*(w/2-.36),.636,-.068,.32,.32,.126,.058);
    o.rotation.set(-.32,0,s*.19);
  }
  contact(g,0,.012,0,w*1.55,1.6);
  return g;
}
export function table(p,x,y,z,w,d,h,top,legs=M.wood,a=0,oval=false){
  const g=at(p,x,y,z,a);
  if(oval){const o=cyl(g,top,0,h-.045,0,1,1,.09,44);o.scale.set(w/2,.09,d/2);}
  else round(g,top,0,h-.047,0,w,.094,d,.045);
  for(const i of [-1,1])for(const j of [-1,1])rod(g,legs,[i*w*.31,.019,j*d*.30],[i*w*.355,h-.087,j*d*.32],.028,.035);
  contact(g,0,.01,0,w*1.45,d*1.6);
  return g;
}
export function chair(p,x,y,z,a,cloth,wood=M.wood,opt={}){
  const g=at(p,x,y,z,a), s=opt.s||1;
  g.scale.setScalar(s);
  cloth=fabric(cloth);
  round(g,cloth,0,.43,0,.52,.105,.515,.046);
  for(const i of [-1,1])for(const j of [-1,1])rod(g,wood,[i*.221,.012,j*.211],[i*.185,.42,j*.182],.026,.033);
  for(const i of [-1,1])rod(g,wood,[i*.183,.42,-.19],[i*.206,.88,-.286],.028);
  round(g,cloth,0,.779,-.245,.52,.321,.109,.05).rotation.x=-.15;
  contact(g,0,.009,0,.86,.93);
  return g;
}
export function rug(p,x,y,z,w,d,colors,oval=false,style='classic'){
  const tx=texture((c,W,D)=>{
    c.fillStyle=colors[0];c.fillRect(0,0,W,D);
    const r=rand(89);
    for(let i=0;i<24500;i++){c.fillStyle=i%2?'rgba(255,255,255,.14)':'rgba(0,0,0,.17)';c.fillRect(r()*W,r()*D,1+r()*3,1);}
    c.strokeStyle=colors[1];c.lineWidth=2.2;
    if(oval){for(let j=0;j<14;j++){c.beginPath();c.ellipse(W/2,D/2,W*(.477-j*.021),D*(.477-j*.021),0,0,Math.PI*2);c.stroke();c.strokeStyle=j%2?colors[1]:colors[2];}}
    else {
      for(const q of [12,17,26,31])c.strokeRect(q,q,W-2*q,D-2*q);
      c.strokeStyle=colors[2];
      for(let yy=49;yy<D-31;yy+=30)for(let xx=47;xx<W-30;xx+=42){
        c.beginPath();c.moveTo(xx-7,yy);c.quadraticCurveTo(xx,yy-17,xx+7,yy);c.quadraticCurveTo(xx,yy+17,xx-7,yy);c.stroke();
        if(style==='classic'){c.beginPath();c.ellipse(xx,yy,14,6,yy%2?.3:-.3,0,Math.PI*2);c.stroke();}
      }
    }
  },400,256);
  const m=coat('#ffffff',.016,{map:tx,roughness:.92});
  if(oval){const o=mesh(p,new T.CircleGeometry(1,64),m,x,y,z);o.scale.set(w/2,d/2,1);o.rotation.x=-Math.PI/2;}
  else {
    plane(p,m,x,y,z,w,d,-Math.PI/2,0,14);
    const f=coat(colors[1],.1);
    for(const i of [-1,1])for(let j=0;j<35;j++)rod(p,f,[x+(j-17)*w/35,y,z+i*d/2],[x+(j-17)*w/35,y,z+i*(d/2+.062)],.007);
  }
}
export function lamp(p,x,y,z,h=1.4,shade='#edc688',style='cone'){
  const g=at(p,x,y,z);
  cyl(g,M.bronze,0,.033,0,.147,.18,.066);
  rod(g,M.bronze,[0,.055,0],[0,h-.1,0],.025);
  if(h>=1){sphere(g,M.gold,0,.22,0,.058,.11,.058);sphere(g,M.bronze,0,h-.42,0,.05,.09,.05);}
  const s=fabric(coat(shade,.61,{side:T.DoubleSide}));
  if(style==='bowl'){
    sphere(g,s,0,h-.095,0,.25,.095,.25);
    cyl(g,M.bulb,0,h-.056,0,.235,.18,.027);
  } else {
    cyl(g,s,0,h-.15,0,.137,.239,.275);
    tor(g,M.gold,0,h-.29,0,.235,.009,'xz');
    tor(g,M.gold,0,h-.011,0,.137,.008,'xz');
  }
  sphere(g,M.bulb,0,h-.255,.02,.067,.044,.067);
  glow(g,'#ffd494',0,h-.13,.18,1.24,.12);
}
export function wallLamp(p,x,y,z,col='#ffe1ae',side=1){
  const g=at(p,x,y,z,side>0?0:Math.PI);
  wash(g,col,0,0,.023,1.4,1.85,.19);
  cyl(g,M.bronze,0,0,.044,.084,.084,.035).rotation.x=Math.PI/2;
  curve(g,M.gold,[[0,-.04,.04],[0,-.12,.16],[0,-.06,.24],[0,.07,.25]],.023,12);
  cyl(g,coat(col,.64),0,.174,.25,.1,.146,.18);
  glow(g,col,0,.13,.29,.91,.21);
}
export function chandelier(p,x,y,z,hang=.48,type='crystal'){
  const g=at(p,x,y,z);
  cyl(g,M.bronze,0,0,0,.12,.11,.04);
  rod(g,M.gold,[0,0,0],[0,-hang-.29,0],.017);
  const end=-hang;
  const mm=type==='blue'?M.iceBulb:M.bulb;
  if(type==='crystal'){
    for(const d of [0,-.23])tor(g,M.gold,0,end+d,0,.34,.026,'xz');
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,x=Math.cos(a)*.33,z=Math.sin(a)*.33;
      rod(g,M.gold,[x,end+.013,z],[x,end-.27,z],.013);
      sphere(g,mm,x,end-.16,z,.038,.111,.039,8);
      sphere(g,coat('#d4cfed',.41),x*.9,end-.33,z*.9,.032,.071,.029,8);
    }
  } else{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3, dx=Math.sin(a),dz=Math.cos(a);
      curve(g,M.gold,[[0,end-.27,0],[dx*.26,end-.27,dz*.26],[dx*.47,end-.08,dz*.47],[dx*.48,end+.05,dz*.48]],.022,16);
      cyl(g,M.white,dx*.48,end+.095,dz*.48,.024,.028,.14,10);
      sphere(g,mm,dx*.48,end+.195,dz*.48,.032,.064,.032,9);
    }
    sphere(g,M.gold,0,end-.34,0,.062,.105,.062);
  }
  glow(g,type==='blue'?'#b9dcff':'#ffd9bd',0,end-.13,.1,1.85,.29);
}
export function print(p,x,y,z,w,h,kind='botanic'){
  const g=at(p,x,y,z), m=coat(kind==='night'?'#849ab6':'#f2cfac',.14);
  box(g,M.wood,0,0,.013,w+.1,h+.1,.07);box(g,M.gold,0,0,.054,w+.018,h+.018,.014);
  const t=texture((c,W,H)=>{
    c.fillStyle=(kind==='night'||kind==='moonlit')?'#23335f':kind==='roses'?'#55234d':'#e5d0a6';c.fillRect(0,0,W,H);
    const r=rand(w*1000+h*100|0);
    if(kind==='night'||kind==='moonlit'){
      const gr=c.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#27294e');gr.addColorStop(1,'#7394b4');c.fillStyle=gr;c.fillRect(0,0,W,H);
      c.fillStyle='#f7d9b0';c.beginPath();c.arc(W*.7,H*.23,13,0,6.283);c.fill();
      for(let i=0;i<20;i++){const x=r()*W,y=H*(.59+r()*.39),ht=15+r()*56;c.fillStyle=i%2?'#445576':'#293c55';c.beginPath();c.moveTo(x-ht*.26,y);c.lineTo(x,y-ht);c.lineTo(x+ht*.26,y);c.fill();}
    } else{
      const palette=kind==='roses'?['#e9869d','#d7a369','#9ca47a']:['#53725d','#386968','#bb7155'];
      for(let i=0;i<16;i++){
        const x=W*(.15+r()*.7),y=H*(.11+r()*.69);
        c.strokeStyle=palette[i%3];c.lineWidth=1.4;c.beginPath();c.moveTo(W*.52,H*.86);c.quadraticCurveTo(W*.57,y+28,x,y);c.stroke();
        c.fillStyle=palette[i%3];c.beginPath();c.ellipse(x,y,3+r()*9,2+r()*4,r()*6,0,6.283);c.fill();
      }
    }
  },128,160);
  const art=kind==='moonlit'
    ? new T.MeshBasicMaterial({map:t,color:'#6cb2ff'})
    : coat('#ffffff',.12,{map:t});
  plane(g,art,0,0,.066,w,h);return g;
}
export function pleats(p,x,y,z,w,h,c,mode='plain'){
  const g=new T.BufferGeometry(), pos=[],idx=[],uv=[],N=40,D=10;
  for(let j=0;j<=D;j++){
    const t=j/D;
    for(let i=0;i<=N;i++){
      const u=i/N-.5;
      uv.push(i/N,j/D);
      const fade=mode==='tie'?1-.54*Math.exp(-((t-.61)**2)/.02):1;
      if(mode==='screen'){
        const stretch=1-.03*Math.sin(Math.PI*t);
        const sag=.065*Math.cos(u*Math.PI) + .023*Math.cos(u*16)*t**2;
        pos.push(x+u*w*stretch,y+h*(1-t)-sag,z+.068*Math.cos(u*22+1.4*t)*Math.sin(t*Math.PI*.82)+.024*Math.cos(u*48));
      }else{
        pos.push(x+u*w*fade,y+h*(1-t)-.025*Math.cos(u*49)*t*t,z+(.045+.016*t)*Math.cos(u*(mode==='sheer'?78:60)+t*.7)+.035*t);
      }
      const k=j*(N+1)+i;
      if(j&&i)idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  return mesh(p,g,c);
}
export function curtains(p,x,y,z,w,h,color,sheers=true){
  const g=at(p,x,y,z), c=fabric(coat(color,.042,{side:T.DoubleSide}));
  rod(g,M.gold,[-w/2-.1,h+.048,.061],[w/2+.1,h+.048,.061],.025);
  for(const k of [-1,1])sphere(g,M.gold,k*(w/2+.11),h+.048,.061,.042);
  if(sheers)pleats(g,0,0,-.02,w*.79,h,fabric(M.sheer),'sheer');
  for(const k of [-1,1]){
    const xx=k*(w*.37);
    pleats(g,xx,0,.115,w*.33,h,c,'tie');
    for(let i=0;i<5;i++)tor(g,M.bronze,xx+(i-2)*w*.049,h+.016,.076,.021,.007,'yz');
    box(g,M.gold,xx,h*.39,.138,w*.167,.03,.063);
  }
}
export function plant(p,x,y,z,h=.78,style='leaves',seed=36){
  const g=at(p,x,y,z), gen=rand(seed), size=h*.19;
  const leaf=[coat('#3d7653',.14),coat('#569476',.13),coat('#245c4c',.16)],pot=coat(style==='snow'?'#397b8a':'#a57161',.15);
  cyl(g,pot,0,size*.71,0,size,size*.75,size*1.42,13);
  tor(g,M.gold,0,size*1.43,0,size,.014,'xz');
  cyl(g,M.wood,0,size*1.4,0,size*.9,size*.9,.022,12);
  for(let i=0;i<11;i++){
    const a=gen()*6.284,t=h*(.49+gen()*.55),dx=Math.cos(a)*h*(.15+gen()*.31),dz=Math.sin(a)*h*(.15+gen()*.34);
    rod(g,leaf[2],[0,size*1.37,0],[dx,t,dz],.009);
    const s=sphere(g,leaf[i%3],dx,t,dz,h*.051,h*.16,h*.048,9);
    s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,t-size*1.55,dz).normalize());
  }
}
export function book(p,x,y,z,w,h,d,c,a=0){
  const g=at(p,x,y,z,a);box(g,M.white,0,h*.5,0,w*.84,h*.88,d*.84);box(g,c,-w*.48,h*.5,0,w*.085,h,d);
  for(const j of [-1,1])box(g,c,0,h*.5,j*d*.46,w,h,.084*d);
}
export function vase(p,x,y,z,h=.25,flowers=true){
  const g=at(p,x,y,z);const m=coat('#ab9bb7',.23,{roughness:.24});
  sphere(g,m,0,h*.39,0,h*.28,h*.45,h*.28);cyl(g,m,0,h*.815,0,h*.15,h*.12,h*.31);
  if(flowers){
    const green=coat('#46806c',.16),bloom=[coat('#ffc1ba',.29),coat('#c56b80',.29),coat('#ebcfa1',.29)];
    for(let i=0;i<7;i++){
      const a=i*2.4,r=h*(.19+(i%3)*.14),y=h*(1.57+i%3*.16),x=Math.cos(a)*r,z=Math.sin(a)*r;
      rod(g,green,[0,h*.87,0],[x,y,z],.008);
      for(let j=0;j<5;j++)sphere(g,bloom[i%3],x+Math.cos(j*1.256)*.033,y+.01,z+Math.sin(j*1.256)*.033,.028,.025,.028,8);
      sphere(g,M.gold,x,y+.026,z,.021,.014,.021,8);
    }
  }
}
