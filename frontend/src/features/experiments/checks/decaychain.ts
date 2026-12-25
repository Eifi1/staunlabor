import { exhibitChecks } from "../check-types";
import cases from "./decaychain.json";

const HALF_LIFE = (tex: string) => ({ tex, key: "decaychain_T" });
const TICKS = { tex: "A_i", key: "decaychain_A" };

export const CHECKS = exhibitChecks(cases, {
  fourteen: {
    tex: String.raw`\frac{A_1 + A_2 + \dots + A_{14}}{A_1(0)} = 8 + 6`,
    symbols: [TICKS, { tex: "A_1(0)", key: "decaychain_A0" }],
  },
  three: {
    tex: String.raw`\frac{A_1 + A_2 + A_3}{A_1} = 3`,
    symbols: [TICKS],
  },
  radium: {
    tex: String.raw`\frac{m_\mathrm{Ra}}{m_\mathrm{U}} = \frac{226}{238}\cdot\frac{T_\mathrm{Ra}}{T_\mathrm{U}}`,
    symbols: [
      { tex: String.raw`m_\mathrm{Ra},\ m_\mathrm{U}`, key: "decaychain_m" },
      HALF_LIFE(String.raw`T_\mathrm{Ra},\ T_\mathrm{U}`),
    ],
  },
  natural: {
    tex: String.raw`\frac{N_{234}}{N_{238}} = \frac{T_{234}}{T_{238}}`,
    symbols: [{ tex: String.raw`N_{234},\ N_{238}`, key: "decaychain_N" }, HALF_LIFE(String.raw`T_{234},\ T_{238}`)],
  },
  progeny: {
    tex: String.raw`\frac{A_\mathrm{Bi}(4.5\,\mathrm{h})}{A_\mathrm{Rn}(0)}`,
    symbols: [
      { tex: String.raw`A_\mathrm{Bi}`, key: "decaychain_ABi" },
      { tex: String.raw`A_\mathrm{Rn}(0)`, key: "decaychain_ARn" },
    ],
  },
  month: {
    tex: String.raw`\begin{gathered} \frac{A_\mathrm{Rn}}{A_\mathrm{Ra}} = q\,\bigl(1 - e^{-(\lambda_\mathrm{Rn} - \lambda_\mathrm{Ra})t}\bigr) \\[4pt] q = \frac{\lambda_\mathrm{Rn}}{\lambda_\mathrm{Rn} - \lambda_\mathrm{Ra}} \end{gathered}`,
    symbols: [
      { tex: String.raw`A_\mathrm{Rn},\ A_\mathrm{Ra}`, key: "decaychain_Apair" },
      { tex: String.raw`\lambda_\mathrm{Rn},\ \lambda_\mathrm{Ra}`, key: "decaychain_lambda", unit: "1/s" },
      { tex: "t", key: "decaychain_t", unit: "s" },
      { tex: "q", key: "decaychain_q" },
    ],
  },
});
