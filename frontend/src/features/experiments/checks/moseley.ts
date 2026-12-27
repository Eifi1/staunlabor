import { exhibitChecks } from "../check-types";
import cases from "./moseley.json";

const K_STEPS = { tex: String.raw`Q_\mathrm{K}`, key: "moseley_QK" };
const L_STEPS = { tex: String.raw`Q_\mathrm{L}`, key: "moseley_QL" };
const WAVE = { tex: String.raw`\lambda`, key: "moseley_lambda", unit: "m" };
const RYDBERG = { tex: "R", key: "moseley_R", unit: "1/m" };
const NUMBER = { tex: "N", key: "moseley_N" };
const pair = (a: string, b: string) => ({
  tex: String.raw`Q_\mathrm{${a}},\ Q_\mathrm{${b}}`,
  key: "moseley_pair",
});

export const CHECKS = exhibitChecks(cases, {
  iron: {
    tex: String.raw`Q_\mathrm{K} = \sqrt{\frac{1}{\tfrac{3}{4}\,R\,\lambda}}`,
    symbols: [K_STEPS, RYDBERG, WAVE],
  },
  cobalt: {
    tex: String.raw`Q_\mathrm{Ni} - Q_\mathrm{Co} = 1.04`,
    symbols: [pair("Co", "Ni")],
  },
  copper: {
    tex: String.raw`\lambda = \frac{1}{\tfrac{3}{4}\,R\,(N - 1)^2}, \quad N = 29`,
    symbols: [WAVE, RYDBERG, NUMBER],
  },
  samarium: {
    tex: String.raw`Q_\mathrm{Sm} - Q_\mathrm{Nd} = 2.0`,
    symbols: [pair("Nd", "Sm")],
  },
  promethium: {
    tex: String.raw`\begin{gathered} Q_\mathrm{L} = \frac{Q_\mathrm{Nd} + Q_\mathrm{Sm}}{2} \\[4pt] \lambda = \frac{1}{\tfrac{5}{36}\,R\,Q_\mathrm{L}^2} \end{gathered}`,
    symbols: [L_STEPS, pair("Nd", "Sm"), WAVE, RYDBERG],
  },
  hafnium: {
    tex: String.raw`\begin{gathered} Q_\mathrm{L} = Q_\mathrm{Er} + \tfrac{4}{5}\,(Q_\mathrm{Ta} - Q_\mathrm{Er}) \\[4pt] \lambda = \frac{1}{\tfrac{5}{36}\,R\,Q_\mathrm{L}^2} \end{gathered}`,
    symbols: [L_STEPS, pair("Er", "Ta"), WAVE, RYDBERG],
  },
});
