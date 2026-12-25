import { exhibitChecks } from "../check-types";
import cases from "./goldilocks.json";

const EDGE = {
  tex: String.raw`d_\mathrm{e} = \sqrt{\frac{L}{s_\mathrm{e}}}`,
  symbols: [
    { tex: String.raw`d_\mathrm{e}`, key: "goldilocks_de", unit: "au" },
    { tex: "L", key: "goldilocks_L" },
    { tex: String.raw`s_\mathrm{e}`, key: "goldilocks_se" },
  ],
};

const BALANCE = {
  tex: String.raw`T_\mathrm{eq} = \Bigl[\frac{L\,S\,(1 - \alpha)}{4\,\sigma\,d^2}\Bigr]^{1/4}`,
  symbols: [
    { tex: String.raw`T_\mathrm{eq}`, key: "goldilocks_Teq", unit: "K" },
    { tex: "L", key: "goldilocks_L" },
    { tex: "S", key: "goldilocks_S", unit: "W/m²" },
    { tex: String.raw`\alpha`, key: "goldilocks_alpha" },
    { tex: String.raw`\sigma`, key: "goldilocks_sigma", unit: "W/(m²·K⁴)" },
    { tex: "d", key: "goldilocks_d", unit: "au" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  inner: EDGE,
  outer: EDGE,
  star: EDGE,
  mars: BALANCE,
  proxima: BALANCE,
  thaw: {
    tex: String.raw`g_0 = \frac{4\,\sigma\,T_0^4\,d^2}{L\,S\,(1 - \alpha)}`,
    symbols: [
      { tex: "g_0", key: "goldilocks_g0" },
      { tex: String.raw`\sigma`, key: "goldilocks_sigma", unit: "W/(m²·K⁴)" },
      { tex: "T_0", key: "goldilocks_T0", unit: "K" },
      { tex: "d", key: "goldilocks_d", unit: "au" },
      { tex: "L", key: "goldilocks_L" },
      { tex: "S", key: "goldilocks_S", unit: "W/m²" },
      { tex: String.raw`\alpha`, key: "goldilocks_alpha" },
    ],
  },
});
