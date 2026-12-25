import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./well.json";
import { G, MASS, V } from "./symbols";

const R_WELL: CheckSymbol = { tex: "r", key: "r_well", unit: "m" };
const K_FUNNEL: CheckSymbol = { tex: "k", key: "k_funnel", unit: "m²" };

export const CHECKS = exhibitChecks(cases, {
  kepler_period: {
    tex: String.raw`T^2 = \frac{4\pi^2}{GM}\,r^3, \qquad GM \;\to\; \tfrac57\,g\,k`,
    symbols: [{ tex: "T", key: "T_lap", unit: "s" }, { tex: "GM", key: "GM", unit: "m³/s²" }, R_WELL, G, K_FUNNEL],
  },
  equal_areas: {
    tex: String.raw`r^2\,\dot\varphi = r_0\,v_0`,
    symbols: [
      R_WELL,
      { tex: String.raw`\dot\varphi`, key: "phidot", unit: "1/s" },
      { tex: "r_0", key: "r0_well", unit: "m" },
      { tex: "v_0", key: "v0_push", unit: "m/s" },
    ],
  },
  energy: {
    tex: String.raw`E = \tfrac12\left(1 + \tfrac25\right)v^2 - \frac{g\,k}{r}`,
    symbols: [{ tex: "E", key: "E", unit: "J/kg" }, V, G, K_FUNNEL, R_WELL],
  },
  brake: {
    tex: String.raw`P = C\,N\,v, \qquad \frac{N}{m} = g\cos\alpha + \frac{v^2}{r}\sin\alpha, \qquad \tan\alpha = \frac{k}{r^2}`,
    symbols: [
      { tex: "P", key: "P_loss", unit: "W" },
      { tex: "C", key: "C_rr" },
      { tex: "N", key: "N", unit: "N" },
      V,
      MASS,
      G,
      { tex: String.raw`\alpha`, key: "alpha_wall", unit: "°" },
      R_WELL,
      K_FUNNEL,
    ],
  },
});
