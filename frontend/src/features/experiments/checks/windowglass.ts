import { exhibitChecks } from "../check-types";
import cases from "./windowglass.json";

const ETA = { tex: String.raw`\eta`, key: "windowglass_eta", unit: "Pa·s" };
const THETA = { tex: String.raw`\vartheta`, key: "windowglass_theta", unit: "°C" };
const PRESSURE = { tex: "p", key: "windowglass_p", unit: "Pa" };
const MELT = String.raw`\begin{aligned} \log_{10} \eta &= -2.5835 \\ &\quad + \frac{4331.63}{\vartheta - 247.639} \end{aligned}`;

export const CHECKS = exhibitChecks(cases, {
  liquid_700: { tex: MELT, symbols: [ETA, THETA] },
  liquid_600: { tex: MELT, symbols: [ETA, THETA] },
  transition: {
    tex: String.raw`\log_{10} \eta(537.5\ ^\circ\text{C}) \approx 12`,
    symbols: [ETA],
  },
  foot_800: {
    tex: String.raw`\Delta d = \frac{d_0\,p\,t}{6\,\eta}`,
    symbols: [
      { tex: String.raw`\Delta d`, key: "windowglass_dd", unit: "m" },
      { tex: "d_0", key: "windowglass_d0", unit: "m" },
      PRESSURE,
      { tex: "t", key: "windowglass_t", unit: "s" },
      ETA,
    ],
  },
  hot_600: {
    tex: String.raw`t_{10} = \frac{0.63\,\eta}{p}`,
    symbols: [{ tex: "t_{10}", key: "windowglass_t10", unit: "s" }, ETA, PRESSURE],
  },
  seen_800: {
    tex: String.raw`\begin{gathered} \frac{1}{T} = \frac{1}{T_g} + s \left( \frac{1}{T_r} - \frac{1}{T_g} \right) \\ s = \frac{\log_{10} \eta - \log_{10} \eta_g}{24 - \log_{10} \eta_g} \end{gathered}`,
    symbols: [
      { tex: "T", key: "windowglass_T", unit: "K" },
      { tex: "T_g", key: "windowglass_Tg", unit: "K" },
      { tex: "T_r", key: "windowglass_Tr", unit: "K" },
      { tex: "s", key: "windowglass_s", unit: "" },
      { tex: String.raw`\eta`, key: "windowglass_eta10", unit: "Pa·s" },
      { tex: String.raw`\eta_g`, key: "windowglass_etag", unit: "Pa·s" },
    ],
  },
});
