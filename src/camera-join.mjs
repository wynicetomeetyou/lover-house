import { T } from './kit.mjs';

const clamp=T.MathUtils.clamp;
const lerp=T.MathUtils.lerp;

export function joinCameras(){
  const camera=new T.Camera();
  const rotation=new T.Euler(0,0,0,'YXZ');
  const perspective=new T.PerspectiveCamera();
  const orthographic=new T.OrthographicCamera();
  const projectedHeight=6.2;

  function aim(x,y,z,heading,tilt){
    camera.position.set(x,y,z);
    camera.quaternion.setFromEuler(rotation.set(tilt,heading,0,'YXZ'));
    return camera;
  }

  function lens(orthoSpan,walkFov,aspect,perspectiveWeight,walkZoom=1){
    orthographic.left=-orthoSpan*aspect/2;
    orthographic.right=orthoSpan*aspect/2;
    orthographic.top=orthoSpan/2;
    orthographic.bottom=-orthoSpan/2;
    orthographic.near=.04;
    orthographic.far=130;
    orthographic.updateProjectionMatrix();
    perspective.aspect=aspect;
    perspective.fov=walkFov;
    perspective.near=.035;
    perspective.far=130;
    perspective.zoom=walkZoom;
    perspective.updateProjectionMatrix();

    // Normalize the perspective matrix at the equivalent framing distance before
    // blending it with the orthographic projection. Every step has a valid
    // inverse, including both end points.
    const framingDepth=projectedHeight/(2*Math.tan(T.MathUtils.degToRad(walkFov)/2));
    const mixed=camera.projectionMatrix.elements;
    const flat=orthographic.projectionMatrix.elements;
    const depth=perspective.projectionMatrix.elements;
    for(let i=0;i<16;i++)mixed[i]=lerp(flat[i],depth[i]/framingDepth,perspectiveWeight);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  return {camera,aim,lens};
}

export function cameraAngle(camera){
  const view=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');
  return {yaw:view.y,pitch:view.x};
}

export function safeWalkPitch(pitch){
  return clamp(pitch,-1.32,1.32);
}
