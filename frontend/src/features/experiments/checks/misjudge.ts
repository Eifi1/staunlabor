import { exhibitChecks } from "../check-types";
import cases from "./misjudge.json";

export const CHECKS = exhibitChecks(cases, {
  observer: {
    tex: String.raw`\begin{aligned} F &= \frac{A\,\sigma\,c}{\sqrt{\pi/2}} \\ &\quad\cdot \frac{1 - e^{-w^2(1 + c^2)/2\sigma^2}}{(1 + c^2)\,\operatorname{erf}(w/\sigma\sqrt{2})} \\ c &= \cos\frac{\alpha}{2} \end{aligned}`,
    symbols: [
      { tex: "F", key: "misjudge_F", unit: "%" },
      { tex: "A", key: "misjudge_A" },
      { tex: String.raw`\sigma`, key: "misjudge_sigma", unit: "%" },
      { tex: "c", key: "misjudge_c" },
      { tex: "w", key: "misjudge_w", unit: "%" },
      { tex: String.raw`\alpha`, key: "misjudge_alpha", unit: "°" },
      { tex: String.raw`\operatorname{erf}`, key: "misjudge_erf" },
    ],
  },
  four: {
    tex: String.raw`\begin{aligned} F &= A\,\frac{\int_0^w u\,c\; e^{-(1 + c^2)\,u^2/2\sigma^2}\,du}{\int_0^w e^{-u^2/2\sigma^2}\,du} \\ c &= \cos\frac{\alpha}{2} \end{aligned}`,
    symbols: [
      { tex: "F", key: "misjudge_F", unit: "%" },
      { tex: "A", key: "misjudge_A" },
      { tex: "u", key: "misjudge_u", unit: "%" },
      { tex: "c", key: "misjudge_c" },
      { tex: "w", key: "misjudge_w", unit: "%" },
      { tex: String.raw`\sigma`, key: "misjudge_sigma", unit: "%" },
      { tex: String.raw`\alpha`, key: "misjudge_alpha", unit: "°" },
    ],
  },
  turned: {
    tex: String.raw`\begin{aligned} F(270^\circ) &= -F(90^\circ) \\ \cos 135^\circ &= -\cos 45^\circ \end{aligned}`,
    symbols: [{ tex: "F", key: "misjudge_F", unit: "%" }],
  },
  short: {
    tex: String.raw`F = \frac{A\,w\,c}{2}, \qquad c = \cos\frac{\alpha}{2}`,
    symbols: [
      { tex: "F", key: "misjudge_F", unit: "%" },
      { tex: "A", key: "misjudge_A" },
      { tex: "w", key: "misjudge_w", unit: "%" },
      { tex: "c", key: "misjudge_c" },
      { tex: String.raw`\alpha`, key: "misjudge_alpha", unit: "°" },
    ],
  },
  long: {
    tex: String.raw`F = A\,\sigma\,\sqrt{\frac{2}{\pi}}\;\frac{c}{1 + c^2}`,
    symbols: [
      { tex: "F", key: "misjudge_F", unit: "%" },
      { tex: "A", key: "misjudge_A" },
      { tex: String.raw`\sigma`, key: "misjudge_sigma", unit: "%" },
      { tex: "c", key: "misjudge_c" },
    ],
  },
  repeats: {
    tex: String.raw`\Delta = \frac{t\,s}{\sqrt{n}} = \frac{2.262 \cdot 4\ \%}{\sqrt{10}}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "misjudge_D", unit: "%" },
      { tex: "t", key: "misjudge_t" },
      { tex: "s", key: "misjudge_s", unit: "%" },
      { tex: "n", key: "misjudge_n" },
    ],
  },
});
