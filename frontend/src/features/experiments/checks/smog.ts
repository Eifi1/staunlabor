import { exhibitChecks } from "../check-types";
import cases from "./smog.json";

const O3 = { tex: String.raw`[\mathrm{O_3}]`, key: "smog_O3", unit: "ppb" };
const NO2 = { tex: String.raw`[\mathrm{NO_2}]`, key: "smog_NO2", unit: "ppb" };
const NO = { tex: String.raw`[\mathrm{NO}]`, key: "smog_NO", unit: "ppb" };
const SPLITS = { tex: "j", key: "smog_j", unit: "1/s" };
const MEETS = { tex: "k", key: "smog_k", unit: "1/(ppb·s)" };
const NOX = { tex: "N", key: "smog_N", unit: "ppb" };
const OXIDANT = { tex: "S", key: "smog_S", unit: "ppb" };
const REGION = { tex: "R", key: "smog_R", unit: "ppb" };

const BALANCE = {
  tex: String.raw`\begin{gathered} \frac{[\mathrm{NO}]\,[\mathrm{O_3}]}{[\mathrm{NO_2}]} = \frac{j}{k} \\ [\mathrm{O_3}] + [\mathrm{NO_2}] = R + \tfrac{N}{10} \\ [\mathrm{NO}] + [\mathrm{NO_2}] = N \end{gathered}`,
  symbols: [NO, O3, NO2, SPLITS, MEETS, REGION, NOX],
};

export const CHECKS = exhibitChecks(cases, {
  forty: BALANCE,
  level: BALANCE,
  halves: BALANCE,
  splits: {
    tex: String.raw`\begin{gathered} \sin h = \cos(\varphi - \delta) \\ G = G_0 \sin h\; e^{-0.059/\sin h} \\ j = B_1 G - B_2 G^2 \end{gathered}`,
    symbols: [
      { tex: "h", key: "smog_h", unit: "°" },
      { tex: String.raw`\varphi`, key: "smog_phi", unit: "°" },
      { tex: String.raw`\delta`, key: "smog_delta", unit: "°" },
      { tex: "G", key: "smog_G", unit: "W/m²" },
      { tex: "G_0", key: "smog_G0", unit: "W/m²" },
      SPLITS,
      { tex: "B_1", key: "smog_B1", unit: "m²/(W·s)" },
      { tex: "B_2", key: "smog_B2", unit: "m⁴/(W²·s)" },
    ],
  },
  exhaust: {
    tex: String.raw`\begin{aligned} \frac{d[\mathrm{O_3}]}{dt} ={}& j\,[\mathrm{NO_2}] \\ & - k\,[\mathrm{NO}]\,[\mathrm{O_3}] \end{aligned}`,
    symbols: [O3, { tex: "t", key: "smog_t", unit: "s" }, SPLITS, NO2, MEETS, NO],
  },
  night: {
    tex: String.raw`\begin{gathered} [\mathrm{O_3}] = S - N \\ S = R + \tfrac{N}{10} \end{gathered}`,
    symbols: [O3, OXIDANT, NOX, REGION],
  },
});
