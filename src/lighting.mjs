import { Matrix4, Vector3, Color, MeshStandardMaterial } from 'three';

const lightMaterial = new WeakMap();
export const roomLampGain = {value:1};

export function roomMaterial(material) {
  if (!(material instanceof MeshStandardMaterial)) return material;
  if (lightMaterial.has(material)) return lightMaterial.get(material);

  const lit = material.clone();
  lit.onBeforeCompile = shader => {
    shader.uniforms.roomLampGain = roomLampGain;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 roomLight;\nattribute float roomShade;\nvarying vec3 vRoomLight;\nvarying float vRoomShade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoomLight = roomLight;\nvRoomShade = roomShade;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float roomLampGain;\nvarying vec3 vRoomLight;\nvarying float vRoomShade;')
      .replace('#include <aomap_fragment>', [
        '#include <aomap_fragment>',
        'reflectedLight.directDiffuse *= vRoomShade;',
        'reflectedLight.indirectDiffuse *= vRoomShade;',
        'reflectedLight.indirectDiffuse += diffuseColor.rgb * vRoomLight * roomLampGain * (1.0 - metalnessFactor);',
        'reflectedLight.directSpecular += mix(vec3(0.013), diffuseColor.rgb, metalnessFactor) * vRoomLight * roomLampGain * (1.0 - roughnessFactor);'
      ].join('\n'));
  };
  lightMaterial.set(material, lit);
  return lit;
}

// Lights and furniture footprints are local to the room. Blur the contact
// shadows into their surroundings so the scene needs no per-frame shadow pass.
export function roomLight(room, {fill, sources, furniture=[]}) {
  room.updateWorldMatrix(true, false);
  const inverse = new Matrix4().copy(room.matrixWorld).invert();
  const fillColor = new Color(fill[0]).multiplyScalar(fill[1]);
  const lamps = sources.map(([x,y,z,c,power,reach]) => ({
    position:new Vector3(x,y,z), color:new Color(c).multiplyScalar(power), reach
  }));
  const toLocalNormal = new Matrix4().extractRotation(inverse);
  const point=new Vector3(), normal=new Vector3(), ray=new Vector3(), rgb=new Color();
  room.userData.roomLight=(positions,normals,colors,shades)=>{
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(inverse);
      normal.fromBufferAttribute(normals,i).transformDirection(toLocalNormal);
      let ao = 1;
      if(point.y<.29)ao-=.23*Math.max(0,1-Math.min(2.75-Math.abs(point.x),point.z+3.0)/.37);
      if(point.z < -2.79)ao-=.20*Math.exp(-Math.max(0,point.y)/.43);
      if(point.y < .17 && normal.y > .25){
        for(const [x,z,rx,rz,weight] of furniture) {
          const q=((point.x-x)/rx)**2+((point.z-z)/rz)**2;
          if(q<3.15)ao-=weight*Math.exp(-q*1.71)*Math.max(0,1-point.y/.29);
        }
      }
      ao=Math.max(.37,ao);
      rgb.copy(fillColor);
      for(const lamp of lamps){
        ray.copy(lamp.position).sub(point);
        const d2=ray.lengthSq();
        const reach2=lamp.reach**2;
        if(d2>reach2)continue;
        const falloff=1-d2/reach2;
        const cos=normal.dot(ray)/Math.sqrt(Math.max(d2,.001));
        const amount=(.195+.805*Math.max(0,cos))*falloff**2/(.56+d2);
        rgb.r+=lamp.color.r*amount;
        rgb.g+=lamp.color.g*amount;
        rgb.b+=lamp.color.b*amount;
      }
      colors.setXYZ(i,rgb.r*ao,rgb.g*ao,rgb.b*ao);
      shades.setX(i,ao);
    }
  };
}
