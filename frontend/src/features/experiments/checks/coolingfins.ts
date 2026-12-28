import { exhibitChecks } from "../check-types";
import cases from "./coolingfins.json";

const DT = { tex: String.raw`\Delta T`, key: "coolingfins_dT", unit: "K" };
const P = { tex: "P", key: "coolingfins_P", unit: "W" };
const H = { tex: "h", key: "coolingfins_h", unit: "W/(m²·K)" };
const WARMING = {
  tex: String.raw`\Delta T = \frac{P}{h\,(\eta\,A_R + A_G)} + \frac{P\,d}{\lambda\,A}`,
  symbols: [
    DT,
    P,
    H,
    { tex: String.raw`\eta`, key: "coolingfins_eta" },
    { tex: "A_R", key: "coolingfins_AR", unit: "m²" },
    { tex: "A_G", key: "coolingfins_AG", unit: "m²" },
    { tex: "d", key: "coolingfins_d", unit: "m" },
    { tex: String.raw`\lambda`, key: "coolingfins_lambda", unit: "W/(m·K)" },
    { tex: "A", key: "coolingfins_A", unit: "m²" },
  ],
};
const FLOW = [
  { tex: "p_V", key: "coolingfins_pV", unit: "Pa" },
  { tex: "Q", key: "coolingfins_Q", unit: "m³/s" },
];

export const CHECKS = exhibitChecks(cases, {
  ten_fins: WARMING,
  fan_warm: WARMING,
  pressure: {
    tex: String.raw`p_V(Q) = \frac{\varrho\,v^2}{2}\left(f\,\frac{A_W}{F} + K\right)`,
    symbols: [
      ...FLOW,
      { tex: String.raw`\varrho`, key: "coolingfins_rho", unit: "kg/m³" },
      { tex: "v", key: "coolingfins_v", unit: "m/s" },
      { tex: "f", key: "coolingfins_f" },
      { tex: "A_W", key: "coolingfins_AW", unit: "m²" },
      { tex: "F", key: "coolingfins_F", unit: "m²" },
      { tex: "K", key: "coolingfins_K" },
    ],
  },
  fan_flow: {
    tex: String.raw`p_L(Q) = p_V(Q)`,
    symbols: [{ tex: "p_L", key: "coolingfins_pL", unit: "Pa" }, ...FLOW],
  },
  tip: {
    tex: String.raw`\frac{\mathrm{d}^2\Theta}{\mathrm{d}y^2} = m^2\,\Theta`,
    symbols: [
      { tex: String.raw`\Theta`, key: "coolingfins_Theta", unit: "K" },
      { tex: "y", key: "coolingfins_y", unit: "m" },
      { tex: "m", key: "coolingfins_m", unit: "1/m" },
    ],
  },
  bare: {
    tex: String.raw`\begin{gathered} P_0 = h_0\,A\,\Delta T \\ h_0 = 0.664\,\frac{\lambda_L}{L}\sqrt{\frac{V L}{\nu}}\;\mathrm{Pr}^{1/3} \end{gathered}`,
    symbols: [
      { tex: "P_0", key: "coolingfins_P0", unit: "W" },
      { tex: "h_0", key: "coolingfins_h0", unit: "W/(m²·K)" },
      { tex: "A", key: "coolingfins_A", unit: "m²" },
      DT,
      { tex: String.raw`\lambda_L`, key: "coolingfins_lambdaL", unit: "W/(m·K)" },
      { tex: "L", key: "coolingfins_L", unit: "m" },
      { tex: "V", key: "coolingfins_V", unit: "m/s" },
      { tex: String.raw`\nu`, key: "coolingfins_nu", unit: "m²/s" },
      { tex: String.raw`\mathrm{Pr}`, key: "coolingfins_Pr" },
    ],
  },
});
