// World coordinates on the globe's base, before conversion to walking space.
export const globeModelScale=.744;
export const globeFloorRadius=9.84;
export const fence = {inner:1.34,outer:5.55,z:4.07,depth:.16};

function ease(min,max,x){
  const t=Math.max(0,Math.min(1,(x-min)/(max-min)));
  return t*t*(3-2*t);
}

export function landHeight(x,z){
  const awayFromFoundation=1-Math.exp(-((x/6.4)**6+(z/3.72)**6));
  const drifts=.10*Math.sin(x*.52+z*.58)+.083*Math.cos(x*.87-z*.49)+.03*Math.sin(x*1.83+z*1.27);
  const pathOpening=1-Math.exp(-((x/1.90)**6));
  const bankCenter=1.57+.091*Math.sin(z*1.15+x*.41);
  const banks=(z>4.3&&z<10.55)
    ? (.27+.074*Math.sin(z*2.8+x*.6))*Math.exp(-((Math.abs(x)-bankCenter)**2)/.55)*Math.sin((z-4.3)/6.25*Math.PI)**.52
    : 0;
  return -.033 + awayFromFoundation*drifts*(z>3.1?pathOpening:1)+banks;
}

export function frontYardWeight(x,z){
  return ease(2.95,4.02,z)*(1-ease(4.15,6.25,Math.abs(x)));
}

export function globeSnowHeight(x,z){
  const yard=frontYardWeight(x,z);
  const rim=ease(.96,1,Math.hypot(x,z)/globeFloorRadius);
  const packed=.011+.008*Math.sin(x*.94+z*.76)*Math.cos(z*.97);
  const surface=Math.max(-.087,landHeight(x,z))*(1-yard)+packed*yard;
  return surface*(1-rim)+.035*rim;
}
