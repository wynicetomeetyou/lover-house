import { T } from './kit.mjs';

export function chimneySmoke(outlet){
  const geometry=new T.PlaneGeometry(2,1,6,22).translate(0,.5,0);
  // Bounds include the wind displacement done by the vertex shader.
  geometry.boundingSphere=new T.Sphere(new T.Vector3(.51,1.04,-.10),2.02);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{time:{value:0},daylight:{value:0},amount:{value:1}},
    vertexShader:`
      uniform float time;
      varying vec2 plume;
      void main(){
        float rise=position.y;
        float travel=time-rise*5.4;
        float bend=rise*rise;
        float wind=.99+.24*sin(travel*.64)+.12*sin(travel*1.61);
        float roll=sin(rise*8.8-travel*1.39);
        float width=.125+.68*pow(rise,.82);
        width*=1.+.16*rise*roll;
        vec3 origin=modelMatrix[3].xyz;
        vec3 cameraRight=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
        float unit=length(modelMatrix[0].xyz);
        vec3 center=vec3(bend*wind+.11*rise*roll,rise*2.02,
          -.23*bend+.16*rise*sin(travel*1.48+rise*5.));
        vec3 world=origin+unit*(center+cameraRight*position.x*width);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        plume=vec2(position.x,rise);
      }`,
    fragmentShader:`
      uniform float time,daylight,amount;
      varying vec2 plume;
      float noise(vec2 p){
        vec2 cell=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 corners=vec4(dot(cell,vec2(127.1,311.7)));
        corners+=vec4(0.,127.1,311.7,438.8);
        vec4 value=fract(sin(corners)*43758.5453);
        return mix(mix(value.x,value.y,f.x),mix(value.z,value.w,f.x),f.y);
      }
      void main(){
        float rise=plume.y;
        float flow=rise*4.25-time*.86;
        float roll=noise(vec2(plume.x*2.0+.47,flow));
        float filament=noise(vec2(plume.x*4.15+roll*.68,flow*1.63+.36));
        float fine=noise(vec2(plume.x*8.7-roll,flow*3.1));
        float curl=(roll-.5)*smoothstep(.02,.64,rise)*.84;
        float crossSection=abs(plume.x+curl);
        float shape=exp(-crossSection*crossSection*4.35)*(1.-smoothstep(.78,1.,abs(plume.x)));
        float eddies=mix(.80,roll*.37+filament*.43+fine*.20,smoothstep(.04,.58,rise));
        float density=shape*eddies*smoothstep(0.,.055,rise)*(1.-smoothstep(.19,1.,rise));
        float reach=.14+amount*.96;
        density*=1.-smoothstep(reach-.15,reach,rise);
        vec3 night=mix(vec3(.44,.53,.65),vec3(.66,.73,.81),roll);
        vec3 day=mix(vec3(.33,.37,.43),vec3(.62,.65,.69),roll);
        gl_FragColor=vec4(mix(night,day,daylight),density*amount*mix(.47,.50,daylight));
      }`,
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Windblown chimney smoke';
  mesh.renderOrder=13;
  outlet.add(mesh);

  const view=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere();
  return {
    update(time,daylight,amount){
      mesh.visible=amount>.005;
      material.uniforms.time.value=time;
      material.uniforms.daylight.value=Number(daylight);
      material.uniforms.amount.value=amount;
    },
    visibleIn(camera){
      if(!mesh.visible)return false;
      bounds.copy(geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      return frustum.intersectsSphere(bounds);
    },
  };
}
