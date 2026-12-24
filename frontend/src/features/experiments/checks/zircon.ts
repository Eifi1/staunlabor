import { exhibitChecks } from "../check-types";
import cases from "./zircon.json";

export const CHECKS = exhibitChecks(cases, {
  jackhills: {
    tex: String.raw`\frac{{}^{207}\mathrm{Pb}}{{}^{206}\mathrm{Pb}} = \frac{1}{k}\cdot\frac{e^{\lambda_5 t} - 1}{e^{\lambda_8 t} - 1}`,
    symbols: [
      { tex: String.raw`{}^{206}\mathrm{Pb},\ {}^{207}\mathrm{Pb}`, key: "zircon_Pb" },
      { tex: "k", key: "zircon_k" },
      { tex: String.raw`\lambda_8,\ \lambda_5`, key: "zircon_lambda", unit: "1/a" },
      { tex: "t", key: "zircon_t", unit: "a" },
    ],
  },
  spot: {
    tex: String.raw`t_8 = \frac{\ln(1 + 0.982581)}{1.55125 \cdot 10^{-10}\,\text{/a}}`,
    symbols: [{ tex: "t_8", key: "zircon_t8", unit: "a" }],
  },
  vermont: {
    tex: String.raw`e^{\lambda_8 t} - 1 = a + b\left(e^{\lambda_5 t} - 1\right)`,
    symbols: [
      { tex: String.raw`a,\ b`, key: "zircon_ab" },
      { tex: String.raw`\lambda_8,\ \lambda_5`, key: "zircon_lambda", unit: "1/a" },
      { tex: "t", key: "zircon_t", unit: "a" },
    ],
  },
  meteorites: {
    tex: String.raw`\frac{\Delta({{}^{207}\mathrm{Pb}}/{}^{204}\mathrm{Pb})}{\Delta({{}^{206}\mathrm{Pb}}/{}^{204}\mathrm{Pb})} = \frac{1}{k}\,\frac{e^{\lambda_5 t} - 1}{e^{\lambda_8 t} - 1}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "zircon_Delta" },
      { tex: String.raw`{}^{204}\mathrm{Pb}`, key: "zircon_Pb204" },
      { tex: String.raw`{}^{206}\mathrm{Pb},\ {}^{207}\mathrm{Pb}`, key: "zircon_Pb" },
      { tex: "k", key: "zircon_k" },
      { tex: String.raw`\lambda_8,\ \lambda_5`, key: "zircon_lambda", unit: "1/a" },
      { tex: "t", key: "zircon_t", unit: "a" },
    ],
  },
  half: {
    tex: String.raw`\frac{N}{N_0} = e^{-\lambda_5 t}`,
    symbols: [
      { tex: "N/N_0", key: "zircon_left" },
      { tex: String.raw`\lambda_8,\ \lambda_5`, key: "zircon_lambda", unit: "1/a" },
      { tex: "t", key: "zircon_t", unit: "a" },
    ],
  },
  damaged: {
    tex: String.raw`\begin{aligned} t_5 = \frac{1}{\lambda_5}\,\ln\!\Big( & \tfrac12\,e^{\lambda_5 \cdot 3 \cdot 10^9\,\text{a}} \\ & + \tfrac12\,e^{\lambda_5 \cdot 10^9\,\text{a}}\Big) \end{aligned}`,
    symbols: [
      { tex: "t_5", key: "zircon_t5", unit: "a" },
      { tex: String.raw`\lambda_8,\ \lambda_5`, key: "zircon_lambda", unit: "1/a" },
    ],
  },
});
