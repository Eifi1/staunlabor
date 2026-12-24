import { exhibitChecks } from "../check-types";
import cases from "./depth.json";

export const CHECKS = exhibitChecks(cases, {
  vergence: {
    tex: String.raw`\gamma = 2\arctan\frac{b}{2D} = 2\arctan\frac{3\ \mathrm{m}}{400\ \mathrm{m}}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "depth_gamma", unit: "″" },
      { tex: "b", key: "depth_b", unit: "m" },
      { tex: "D", key: "depth_D", unit: "m" },
    ],
  },
  step: {
    tex: String.raw`d\gamma = c\,\frac{a\,dz}{z\,(z - dz)} \;\Rightarrow\; dz = \frac{(d\gamma/c)\,z^2}{a + (d\gamma/c)\,z}`,
    symbols: [
      { tex: String.raw`d\gamma`, key: "depth_dgamma", unit: "′" },
      { tex: "c", key: "depth_c", unit: "′/rad" },
      { tex: "a", key: "depth_a", unit: "m" },
      { tex: "z", key: "depth_z", unit: "m" },
      { tex: "dz", key: "depth_dz", unit: "m" },
    ],
  },
  farthest: {
    tex: String.raw`D_{\max} = \frac{b}{\eta}, \qquad b = 0.065\ \mathrm{m}`,
    symbols: [
      { tex: String.raw`D_{\max}`, key: "depth_Dmax", unit: "m" },
      { tex: "b", key: "depth_b", unit: "m" },
      { tex: String.raw`\eta`, key: "depth_eta", unit: "rad" },
    ],
  },
  reach: {
    tex: String.raw`D_{\max} = \frac{b}{\eta}, \qquad b = 3\ \mathrm{m}`,
    symbols: [
      { tex: String.raw`D_{\max}`, key: "depth_Dmax", unit: "m" },
      { tex: "b", key: "depth_b", unit: "m" },
      { tex: String.raw`\eta`, key: "depth_eta", unit: "rad" },
    ],
  },
  house: {
    tex: String.raw`h_s = h\,\frac{e}{b}`,
    symbols: [
      { tex: "h_s", key: "depth_hs", unit: "m" },
      { tex: "h", key: "depth_h", unit: "m" },
      { tex: "e", key: "depth_e", unit: "m" },
      { tex: "b", key: "depth_b", unit: "m" },
    ],
  },
  disparity: {
    tex: String.raw`d = \frac{k}{z} \;\Rightarrow\; \frac{\delta_b}{\delta_e} = \frac{b}{e}`,
    symbols: [
      { tex: "d", key: "depth_d", unit: "m" },
      { tex: "k", key: "depth_k", unit: "m²" },
      { tex: "z", key: "depth_z", unit: "m" },
      { tex: String.raw`\delta_b, \delta_e`, key: "depth_delta", unit: "″" },
      { tex: "b", key: "depth_b", unit: "m" },
      { tex: "e", key: "depth_e", unit: "m" },
    ],
  },
});
