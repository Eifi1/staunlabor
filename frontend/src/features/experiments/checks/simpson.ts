import { exhibitChecks } from "../check-types";
import cases from "./simpson.json";

const P = { tex: "p", key: "simpson_p", unit: "%" };
/** So many of so many, in per cent. */
const counted = (succeeded: number, all: number) => ({
  tex: String.raw`p = \frac{${succeeded}}{${all}}`,
  symbols: [P],
});

export const CHECKS = exhibitChecks(cases, {
  open: counted(273, 350),
  keyhole: counted(289, 350),
  berkeley: counted(557, 1835),
  baseball: counted(195, 630),
  level: {
    tex: String.raw`\begin{gathered} s^* = \frac{p_\mathrm{e,B} - p_\mathrm{A}}{p_\mathrm{e,B} - p_\mathrm{h,B}} \\ p_\mathrm{e,B} = \tfrac{234}{270},\ p_\mathrm{h,B} = \tfrac{55}{80} \\ p_\mathrm{A} = \tfrac{273}{350} \end{gathered}`,
    symbols: [
      { tex: "s^*", key: "simpson_level", unit: "%" },
      { tex: String.raw`p_\mathrm{A}`, key: "simpson_pA", unit: "%" },
      { tex: String.raw`p_\mathrm{e,B}`, key: "simpson_peB", unit: "%" },
      { tex: String.raw`p_\mathrm{h,B}`, key: "simpson_phB", unit: "%" },
    ],
  },
  same_mix: {
    tex: String.raw`\begin{gathered} p_\mathrm{same} = \frac{n_1\, p_1 + n_2\, p_2}{n_1 + n_2} \\ p_1 = \tfrac{81}{87},\ p_2 = \tfrac{192}{263} \\ n_1 = 357,\ n_2 = 343 \end{gathered}`,
    symbols: [
      { tex: String.raw`p_\mathrm{same}`, key: "simpson_same", unit: "%" },
      { tex: "p_1, p_2", key: "simpson_rates", unit: "%" },
      { tex: "n_1, n_2", key: "simpson_counts" },
    ],
  },
});
