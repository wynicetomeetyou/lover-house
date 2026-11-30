export const defaultSnowAmount=120;
export const maxSnowAmount=160;

export function snowCount(base,amount){
  return Math.round(base*Math.max(0,Math.min(maxSnowAmount,amount))/100);
}
