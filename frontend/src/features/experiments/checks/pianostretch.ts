import { exhibitChecks } from "../check-types";
import cases from "./pianostretch.json";

export const CHECKS = exhibitChecks(cases, {
  textbook: {
    tex: String.raw`\begin{aligned} s &= 600 \log_2 \frac{1 + 4B}{1 + B} \\ &\approx 2600\,B \\ B &= 5 \cdot 10^{-4} \end{aligned}`,
    symbols: [
      { tex: "s", key: "pianostretch_s", unit: "ct" },
      { tex: "B", key: "pianostretch_B" },
    ],
  },
  fork: {
    tex: String.raw`b = 442\ \text{Hz} - 2 \cdot 220\ \text{Hz}`,
    symbols: [{ tex: "b", key: "pianostretch_b", unit: "Hz" }],
  },
  bass: {
    tex: String.raw`d(\mathrm{A0}) \approx -30\ \text{ct}`,
    symbols: [{ tex: "d", key: "pianostretch_d", unit: "ct" }],
  },
  numbers: {
    tex: String.raw`\begin{aligned} b &= 2 f_1 \left( \sqrt{\frac{1 + 4B}{1 + B}} - 1 \right) \\ f_1 &= 440\ \text{Hz}, \quad B = 7.1 \cdot 10^{-4} \end{aligned}`,
    symbols: [
      { tex: "b", key: "pianostretch_b", unit: "Hz" },
      { tex: "f_1", key: "pianostretch_f1", unit: "Hz" },
      { tex: "B", key: "pianostretch_B" },
    ],
  },
  four_two: {
    tex: String.raw`\begin{aligned} s &= 600 \\ &\ \cdot \log_2 \frac{(1 + 16B)(1 + B')}{(1 + 4B')(1 + B)} \\ B &= 7.1 \cdot 10^{-4} \\ B' &= 2.16 \cdot 10^{-3} \end{aligned}`,
    symbols: [
      { tex: "s", key: "pianostretch_s", unit: "ct" },
      { tex: "B", key: "pianostretch_B" },
      { tex: "B'", key: "pianostretch_B2" },
    ],
  },
});
