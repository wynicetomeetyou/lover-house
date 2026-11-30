import { T, texture } from './kit.mjs';

// The plain backdrop is also sampled by the back surface of the glass.
export const studioColor=`
  vec3 studioColor(vec2 uv,float day) {
    vec2 offset=(uv-vec2(.46,.59))*vec2(.98,.88);
    float center=exp(-dot(offset,offset)*4.7);
    vec3 night=mix(vec3(.043,.053,.074),vec3(.165,.182,.227),center);
    vec3 warm=mix(vec3(.79,.756,.708),vec3(.957,.932,.889),center);
    return mix(night,warm,day);
  }
`;

export function globeBackdrop(parent){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{daylight:{value:0},shellFade:{value:1}},
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=uv;
        gl_Position=vec4(position.xy,0.999,1.);
      }`,
    fragmentShader:`
      varying vec2 screen;
      uniform float daylight, shellFade;
      ${studioColor}
      void main(){
        gl_FragColor=vec4(studioColor(screen,daylight),shellFade);
      }`
  });
  const panel=new T.Mesh(new T.PlaneGeometry(2,2),material);
  panel.frustumCulled=false;
  panel.renderOrder=-100;
  panel.name='Photo studio behind the globe';
  parent.add(panel);
  return panel;
}

export function brassEnvironment(){
  const image=texture((ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#c8baac');
    gradient.addColorStop(.29,'#7d6b63');
    gradient.addColorStop(.61,'#3a2b27');
    gradient.addColorStop(.86,'#241c19');
    gradient.addColorStop(1,'#105061');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,w,h);
    for(const [x,y,r,a] of [[.78,.21,.31,.92],[.29,.31,.18,.72],[.64,.52,.12,.48],[.08,.68,.29,.20]]){
      const light=ctx.createRadialGradient(w*x,h*y,0,w*x,h*y,w*r);
      light.addColorStop(0,'rgba(255,244,211,'+a+')');
      light.addColorStop(.35,'rgba(255,245,223,'+(a*.76)+')');
      light.addColorStop(1,'rgba(255,244,211,0)');
      ctx.fillStyle=light;
      ctx.fillRect(0,0,w,h);
    }
  },256,128);
  image.mapping=T.EquirectangularReflectionMapping;
  return image;
}
