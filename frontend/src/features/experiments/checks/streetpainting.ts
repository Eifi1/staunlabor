import { exhibitChecks } from "../check-types";
import cases from "./streetpainting.json";

export const CHECKS = exhibitChecks(cases, {
  cone: {
    tex: String.raw`\frac{x}{H} = \frac{x + D}{h}`,
    symbols: [
      { tex: "x", key: "streetpainting_x", unit: "m" },
      { tex: "H", key: "streetpainting_H", unit: "m" },
      { tex: "D", key: "streetpainting_D3", unit: "m" },
      { tex: "h", key: "streetpainting_h15", unit: "m" },
    ],
  },
  cylinder: {
    tex: String.raw`k = \frac{h}{h - H}`,
    symbols: [
      { tex: "k", key: "streetpainting_k" },
      { tex: "h", key: "streetpainting_h15", unit: "m" },
      { tex: "H", key: "streetpainting_H05", unit: "m" },
    ],
  },
  lean: {
    tex: String.raw`\tan\beta = \frac{\Delta}{h^*}`,
    symbols: [
      { tex: String.raw`\beta`, key: "streetpainting_beta", unit: "°" },
      { tex: String.raw`\Delta`, key: "streetpainting_Delta", unit: "m" },
      { tex: "h^*", key: "streetpainting_hs16", unit: "m" },
    ],
  },
  child: {
    tex: String.raw`T^* = T\,\frac{h^*}{h}`,
    symbols: [
      { tex: "T^*", key: "streetpainting_Ts", unit: "m" },
      { tex: "T", key: "streetpainting_T", unit: "m" },
      { tex: "h^*", key: "streetpainting_hs12", unit: "m" },
      { tex: "h", key: "streetpainting_h16", unit: "m" },
    ],
  },
  edge: {
    tex: String.raw`b' = b\,\frac{h}{h + T}`,
    symbols: [
      { tex: "b'", key: "streetpainting_bp", unit: "m" },
      { tex: "b", key: "streetpainting_b", unit: "m" },
      { tex: "h", key: "streetpainting_h16", unit: "m" },
      { tex: "T", key: "streetpainting_T", unit: "m" },
    ],
  },
  floor: {
    tex: String.raw`T_0 = \frac{h\,L}{D}`,
    symbols: [
      { tex: "T_0", key: "streetpainting_T0", unit: "m" },
      { tex: "h", key: "streetpainting_h16", unit: "m" },
      { tex: "L", key: "streetpainting_L", unit: "m" },
      { tex: "D", key: "streetpainting_D2", unit: "m" },
    ],
  },
});
