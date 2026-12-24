import { exhibitChecks, type CheckFormula } from "../check-types";
import cases from "./jump.json";
import { G } from "./symbols";

/** The jump in the sink's ring by Bush and Aristoff's eq. (2.11), with the
 *  curvature force in Bo and without it (Watson's, Bo → ∞). */
const JUMP_RADIUS: CheckFormula = {
  tex: String.raw`\frac{R_j g H^2 a^2}{Q^2}\left(1 + \frac{2}{Bo}\right) + \frac{a^2}{2\pi^2 R_j H} = 0.01676\left[\left(\frac{R_j}{a}\right)^3 Re^{-1} + 0.1826\right]^{-1},\quad Re = \frac{Q}{a\,\nu},\quad Bo = \frac{\rho g R_j H}{\sigma}`,
  symbols: [
    { tex: "R_j", key: "jump_Rj", unit: "m" },
    { tex: "H", key: "jump_H", unit: "m" },
    { tex: "a", key: "jump_Rjet", unit: "m" },
    { tex: "Q", key: "jump_Q", unit: "m³/s" },
    { tex: "Re", key: "jump_Re" },
    { tex: "Bo", key: "jump_Bo" },
    { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
    { tex: String.raw`\rho`, key: "jump_rho", unit: "kg/m³" },
    { tex: String.raw`\sigma`, key: "jump_sigma", unit: "N/m" },
    G,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  jet: {
    tex: String.raw`\frac{U}{U_0} = \left[1 + \frac{2gZ}{U_0^2} + \frac{2\sigma}{\rho U_0^2}\left(\frac{1}{R_N} - \frac{1}{a}\right)\right]^{1/2},\quad \frac{a}{R_N} = \left[\,\cdots\right]^{-1/4},\quad Q = \pi R_N^2 U_0 = \pi a^2 U`,
    symbols: [
      { tex: "U, U_0", key: "jump_U", unit: "m/s" },
      { tex: "a, R_N", key: "jump_a", unit: "m" },
      { tex: "Z", key: "jump_Z", unit: "m" },
      { tex: String.raw`\sigma`, key: "jump_sigma", unit: "N/m" },
      { tex: String.raw`\rho`, key: "jump_rho", unit: "kg/m³" },
      { tex: "Q", key: "jump_Q", unit: "m³/s" },
      G,
    ],
  },
  boundary: {
    tex: String.raw`r_0 = 0.3155\,\sqrt[3]{\frac{Q R^2}{\nu}},\qquad r_v = 0.315\,a\,Re^{1/3},\quad Re = \frac{Q}{a\,\nu}`,
    symbols: [
      { tex: "r_0, r_v", key: "jump_r0", unit: "m" },
      { tex: "R, a", key: "jump_Rjet", unit: "m" },
      { tex: "Q", key: "jump_Q", unit: "m³/s" },
      { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
      { tex: "Re", key: "jump_Re" },
    ],
  },
  watson: JUMP_RADIUS,
  curvature: JUMP_RADIUS,
  belanger: {
    tex: String.raw`\frac{h_2}{h_1} = \frac{\sqrt{1 + 8\,Fr_1^2} - 1}{2},\quad Fr_1 = \frac{v_1}{\sqrt{g h_1}},\quad v_1 = \frac{Q}{2\pi R_j h_1},\quad h_1 = \frac{2\pi^2 \nu\,(R_j^3 + l^3)}{3\sqrt{3}\,Q R_j},\quad l = 0.5673\,\sqrt[3]{\frac{Q a^2}{\nu}}`,
    symbols: [
      { tex: "h_1, h_2", key: "jump_h12", unit: "m" },
      { tex: "Fr_1", key: "jump_Fr" },
      { tex: "v_1", key: "jump_v1", unit: "m/s" },
      { tex: "R_j", key: "jump_Rj", unit: "m" },
      { tex: "l", key: "jump_l", unit: "m" },
      { tex: "a", key: "jump_Rjet", unit: "m" },
      { tex: "Q", key: "jump_Q", unit: "m³/s" },
      { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
      G,
    ],
  },
  puddle: {
    tex: String.raw`R = 0.2705\,R_{ST}\left(\sqrt{Q_*^{-2} + 2Q_*^{-1}} - Q_*^{-1}\right)^{1/4},\quad R_{ST} = \frac{Q^{3/4}\rho^{1/4}}{\nu^{1/4}\gamma^{1/4}},\quad Q_* = \frac{Q}{5.78\,Q_c},\quad Q_c = \frac{\gamma^2}{\nu\rho^2 g},\quad H = \sqrt{\frac{2\gamma}{\rho g}}`,
    symbols: [
      { tex: "R", key: "jump_Rbhagat", unit: "m" },
      { tex: "R_{ST}", key: "jump_RST", unit: "m" },
      { tex: "Q_*", key: "jump_Qstar" },
      { tex: "Q, Q_c", key: "jump_Qc", unit: "m³/s" },
      { tex: String.raw`\gamma`, key: "jump_gamma", unit: "N/m" },
      { tex: String.raw`\rho`, key: "jump_rho", unit: "kg/m³" },
      { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
      { tex: "H", key: "jump_H", unit: "m" },
      G,
    ],
  },
});
