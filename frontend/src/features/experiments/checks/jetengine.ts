import { exhibitChecks } from "../check-types";
import cases from "./jetengine.json";

export const CHECKS = exhibitChecks(cases, {
  small_fan: {
    tex: String.raw`\begin{aligned} \frac{\dot m_\mathrm{f}}{T} &= \frac{\dot m_\mathrm{f}}{\sqrt{2P\,\dot m}} \\ \dot m &= \dot m_\mathrm{c}\,(1 + B) \end{aligned}`,
    symbols: [
      { tex: String.raw`\dot m_\mathrm{f}`, key: "jetengine_fuel", unit: "kg/s" },
      { tex: "T", key: "jetengine_T", unit: "N" },
      { tex: "P", key: "jetengine_P", unit: "W" },
      { tex: String.raw`\dot m`, key: "jetengine_air", unit: "kg/s" },
      { tex: String.raw`\dot m_\mathrm{c}`, key: "jetengine_core", unit: "kg/s" },
      { tex: "B", key: "jetengine_B" },
    ],
  },
  middle_fan: {
    tex: String.raw`\frac{\dot m_\mathrm{f}}{T} = \frac{\dot m_\mathrm{f}}{\sqrt{2P\,\dot m_\mathrm{c}\,(1 + B)}}`,
    symbols: [
      { tex: String.raw`\dot m_\mathrm{f}`, key: "jetengine_fuel", unit: "kg/s" },
      { tex: "T", key: "jetengine_T", unit: "N" },
      { tex: "P", key: "jetengine_P", unit: "W" },
      { tex: String.raw`\dot m_\mathrm{c}`, key: "jetengine_core", unit: "kg/s" },
      { tex: "B", key: "jetengine_B" },
    ],
  },
  cruise: {
    tex: String.raw`\frac{\dot m_\mathrm{f}}{T} = \frac{\dot m_\mathrm{f}}{\dot m\,(v_\mathrm{out} - v_\mathrm{in})}`,
    symbols: [
      { tex: String.raw`\dot m_\mathrm{f}`, key: "jetengine_fuel", unit: "kg/s" },
      { tex: "T", key: "jetengine_T", unit: "N" },
      { tex: String.raw`\dot m`, key: "jetengine_air", unit: "kg/s" },
      { tex: String.raw`v_\mathrm{out}`, key: "jetengine_out", unit: "m/s" },
      { tex: String.raw`v_\mathrm{in}`, key: "jetengine_in", unit: "m/s" },
    ],
  },
  efficiency: {
    tex: String.raw`\eta = \frac{2}{1 + v_\mathrm{out}/v_\mathrm{in}}`,
    symbols: [
      { tex: String.raw`\eta`, key: "jetengine_eta" },
      { tex: String.raw`v_\mathrm{out}`, key: "jetengine_out", unit: "m/s" },
      { tex: String.raw`v_\mathrm{in}`, key: "jetengine_in", unit: "m/s" },
    ],
  },
  no_fan: {
    tex: String.raw`T_0 = \sqrt{2P\,\dot m_\mathrm{c}} = \frac{T}{\sqrt{1 + 6}}`,
    symbols: [
      { tex: "T_0", key: "jetengine_T0", unit: "N" },
      { tex: "P", key: "jetengine_P", unit: "W" },
      { tex: String.raw`\dot m_\mathrm{c}`, key: "jetengine_core", unit: "kg/s" },
      { tex: "T", key: "jetengine_T", unit: "N" },
    ],
  },
  wake: {
    tex: String.raw`P - T\,v_\mathrm{in} = \tfrac{1}{2}\,\dot m\,(v_\mathrm{out} - v_\mathrm{in})^2`,
    symbols: [
      { tex: "P", key: "jetengine_P", unit: "W" },
      { tex: "T", key: "jetengine_T", unit: "N" },
      { tex: String.raw`\dot m`, key: "jetengine_air", unit: "kg/s" },
      { tex: String.raw`v_\mathrm{out}`, key: "jetengine_out", unit: "m/s" },
      { tex: String.raw`v_\mathrm{in}`, key: "jetengine_in", unit: "m/s" },
    ],
  },
});
