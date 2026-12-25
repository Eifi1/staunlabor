import { exhibitChecks } from "../check-types";
import cases from "./goldorigin.json";

const DENSITY = { tex: "n", key: "goldorigin_n", unit: "1/cm³" };
const SIGMA = { tex: String.raw`\sigma`, key: "goldorigin_sigma", unit: "cm²" };
const SPEED = { tex: "v", key: "goldorigin_v", unit: "cm/s" };
const HALF_LIFE = { tex: "T", key: "goldorigin_T", unit: "s" };
const NEUTRON = { tex: String.raw`\mathrm{n}`, key: "goldorigin_neutron" };
const BETA = { tex: String.raw`\beta^-`, key: "goldorigin_beta" };

export const CHECKS = exhibitChecks(cases, {
  gold: {
    tex: String.raw`\begin{gathered} {}^{56}\mathrm{Fe} + 141\,\mathrm{n} \to {}^{197}\mathrm{Lu} \\[4pt] {}^{197}\mathrm{Lu} \xrightarrow{8\,\beta^-} {}^{197}\mathrm{Au} \end{gathered}`,
    symbols: [NEUTRON, BETA],
  },
  shadow: {
    tex: String.raw`\begin{gathered} {}^{56}\mathrm{Fe} + 142\,\mathrm{n} \to {}^{198}\mathrm{Hf} \\[4pt] {}^{198}\mathrm{Hf} \xrightarrow{6\,\beta^-} {}^{198}\mathrm{Pt} \end{gathered}`,
    symbols: [NEUTRON, BETA],
  },
  shell: {
    tex: "N = A - Z = 197 - 71",
    symbols: [
      { tex: "N", key: "goldorigin_N" },
      { tex: "A", key: "goldorigin_A" },
      { tex: "Z", key: "goldorigin_Z" },
    ],
  },
  slow_gold: {
    tex: String.raw`s = \frac{\sigma_\mathrm{Hg}\,N_\mathrm{Hg}}{\sigma_\mathrm{Au}\,N_\mathrm{Au}}`,
    symbols: [
      { tex: "s", key: "goldorigin_s" },
      { tex: String.raw`\sigma_\mathrm{Hg},\ \sigma_\mathrm{Au}`, key: "goldorigin_sigmas", unit: "mb" },
      { tex: String.raw`N_\mathrm{Hg},\ N_\mathrm{Au}`, key: "goldorigin_Ns" },
    ],
  },
  wait: {
    tex: String.raw`t = \frac{1}{n\,\sigma\,v}`,
    symbols: [{ tex: "t", key: "goldorigin_t", unit: "s" }, DENSITY, SIGMA, SPEED],
  },
  fork: {
    tex: String.raw`p = \frac{\ln 2/T}{\ln 2/T + n\,\sigma\,v}`,
    symbols: [{ tex: "p", key: "goldorigin_p" }, HALF_LIFE, DENSITY, SIGMA, SPEED],
  },
});
