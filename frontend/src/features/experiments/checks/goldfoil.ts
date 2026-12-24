import { exhibitChecks } from "../check-types";
import cases from "./goldfoil.json";

export const CHECKS = exhibitChecks(cases, {
  table: {
    tex: String.raw`\varphi = 2\arctan\frac{b}{2p}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "goldfoil_phi", unit: "rad" },
      { tex: "b", key: "goldfoil_b", unit: "m" },
      { tex: "p", key: "goldfoil_p", unit: "m" },
    ],
  },
  nearest: {
    tex: String.raw`d = \frac{k \cdot 2e \cdot Z e}{\tfrac{1}{2}\,m\,v^2}`,
    symbols: [
      { tex: "d", key: "goldfoil_d", unit: "m" },
      { tex: "k", key: "goldfoil_k", unit: "N·m²/C²" },
      { tex: "Z", key: "goldfoil_Z" },
      { tex: "e", key: "goldfoil_e", unit: "C" },
      { tex: "m", key: "goldfoil_m", unit: "kg" },
      { tex: "v", key: "goldfoil_v", unit: "m/s" },
    ],
  },
  soft: {
    tex: String.raw`\varphi = 2\arctan\frac{k \cdot 2e \cdot Z e}{m\,v^2\,R}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "goldfoil_phi", unit: "rad" },
      { tex: "k", key: "goldfoil_k", unit: "N·m²/C²" },
      { tex: "Z", key: "goldfoil_Z" },
      { tex: "e", key: "goldfoil_e", unit: "C" },
      { tex: "m", key: "goldfoil_m", unit: "kg" },
      { tex: "v", key: "goldfoil_v", unit: "m/s" },
      { tex: "R", key: "goldfoil_R", unit: "m" },
    ],
  },
  counts: {
    tex: String.raw`\frac{N(15^\circ)}{N(150^\circ)} = \frac{\sin^4 75^\circ}{\sin^4 7.5^\circ}`,
    symbols: [{ tex: "N", key: "goldfoil_N" }],
  },
  screen: {
    tex: String.raw`y = \frac{n\,t\,d^2 A}{16\,r^2 \sin^4(\varphi/2)}`,
    symbols: [
      { tex: "y", key: "goldfoil_y" },
      { tex: "n", key: "goldfoil_n", unit: "1/m³" },
      { tex: "t", key: "goldfoil_t", unit: "m" },
      { tex: "d", key: "goldfoil_d", unit: "m" },
      { tex: "A", key: "goldfoil_A", unit: "m²" },
      { tex: "r", key: "goldfoil_r", unit: "m" },
      { tex: String.raw`\varphi`, key: "goldfoil_phi", unit: "rad" },
    ],
  },
  ball: {
    tex: String.raw`S = \frac{3 Z\,k\,e^2}{E}`,
    symbols: [
      { tex: "S", key: "goldfoil_S", unit: "m" },
      { tex: "Z", key: "goldfoil_Z" },
      { tex: "k", key: "goldfoil_k", unit: "N·m²/C²" },
      { tex: "e", key: "goldfoil_e", unit: "C" },
      { tex: "E", key: "goldfoil_E", unit: "J" },
    ],
  },
});
