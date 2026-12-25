import { exhibitChecks } from "../check-types";
import cases from "./powerline.json";

export const CHECKS = exhibitChecks(cases, {
  rail: {
    tex: String.raw`P_h = R\left(\frac{P}{U}\right)^2, \quad R = \frac{0.05988}{4}\ \tfrac{\Omega}{\text{km}} \cdot 160.9\ \text{km}, \quad P = 1000\ \text{MW}, \quad U = 765\ \text{kV}`,
    symbols: [
      { tex: "P_h", key: "powerline_Ph", unit: "W" },
      { tex: "R", key: "powerline_R", unit: "Ω" },
      { tex: "P", key: "powerline_P", unit: "W" },
      { tex: "U", key: "powerline_U", unit: "V" },
    ],
  },
  square: {
    tex: String.raw`\frac{P_h(U_1)}{P_h(U_2)} = \left(\frac{U_2}{U_1}\right)^2 = 4`,
    symbols: [
      { tex: "P_h", key: "powerline_Ph", unit: "W" },
      { tex: "U_1", key: "powerline_U1", unit: "V" },
      { tex: "U_2", key: "powerline_U2", unit: "V" },
    ],
  },
  half: {
    tex: String.raw`v = \frac{R}{R + R} = 50\,\%`,
    symbols: [
      { tex: "v", key: "powerline_v" },
      { tex: "R", key: "powerline_R", unit: "Ω" },
    ],
  },
  socket: {
    tex: String.raw`P_{\max} = \frac{(U/2)^2}{R} = \frac{(200\ \text{V})^2}{5.94\ \Omega}`,
    symbols: [
      { tex: String.raw`P_{\max}`, key: "powerline_Pmax", unit: "W" },
      { tex: "U", key: "powerline_U", unit: "V" },
      { tex: "R", key: "powerline_R", unit: "Ω" },
    ],
  },
  lauffen: {
    tex: String.raw`P_h = 3\,I^2 R, \qquad I = \frac{P/3}{U/\sqrt{3} - I\,R}`,
    symbols: [
      { tex: "P_h", key: "powerline_Ph", unit: "W" },
      { tex: "I", key: "powerline_I", unit: "A" },
      { tex: "R", key: "powerline_R", unit: "Ω" },
      { tex: "P", key: "powerline_P", unit: "W" },
      { tex: "U", key: "powerline_U", unit: "V" },
    ],
  },
  bird: {
    tex: String.raw`\Delta U = \frac{P}{\sqrt{3}\,U}\,r\,a`,
    symbols: [
      { tex: String.raw`\Delta U`, key: "powerline_dU", unit: "V" },
      { tex: "P", key: "powerline_P", unit: "W" },
      { tex: "U", key: "powerline_U", unit: "V" },
      { tex: "r", key: "powerline_r", unit: "Ω/m" },
      { tex: "a", key: "powerline_a", unit: "m" },
    ],
  },
});
