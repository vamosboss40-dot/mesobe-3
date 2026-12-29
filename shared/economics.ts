export const MESOBE_PER_AD = 40;
export const ETB_PER_AD = 0.75;
export const ETB_PER_MESOBE = ETB_PER_AD / MESOBE_PER_AD;

export function mesobeForEtb(etb: number) {
  return Math.floor((etb * MESOBE_PER_AD) / ETB_PER_AD);
}
