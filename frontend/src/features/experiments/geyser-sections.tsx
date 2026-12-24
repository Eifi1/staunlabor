/**
 * The text below the play of why a geyser takes breaks: `GeyserModel`,
 * `GeyserComputed`, `GeyserTrick`.
 *
 * Apart from `geyser-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `geyser-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./geyser-views";
import { cycle, type Shaft } from "./simulate/geyser";

/** Where water boils under how much water, and the heat that is needed to get past the first splash. */
function BoilingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.geyser.model.${key}`);
  const s = (key: string) => t(`experiments.geyser.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`p = p_0 + \rho\,g\,z`}
        reads={m("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{1}{T_s} = \frac{1}{T_{100}} - \frac{R}{M L}\,\ln\frac{p}{p_{100}}`}
        reads={m("boiling")}
        symbols={[
          { tex: "T_s", meaning: s("Ts"), unit: "K" },
          { tex: "T_{100}, p_{100}", meaning: s("hundred"), unit: "K, Pa" },
          { tex: "R", meaning: s("R"), unit: "J/(mol K)" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
        ]}
      />
      <p>{m("curve")}</p>
      <p>{m("splash")}</p>
      <Equation
        tex={String.raw`P > K\,\big(T_s(\tfrac{d}{3} - 2\,\text{m}) - T_s(0)\big)`}
        reads={m("threshold")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "K", meaning: s("K"), unit: "W/K" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "T_s", meaning: s("Tsz"), unit: "°C" },
        ]}
      />
    </>
  );
}

/** The share of the water that turns to steam, and how high it could throw the rest. */
function SteamEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.geyser.model.${key}`);
  const s = (key: string) => t(`experiments.geyser.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`x = \frac{c\,(T - T_0)}{L}`}
        reads={m("steam")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "c", meaning: s("c"), unit: "J/(kg K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
        ]}
      />
      <p>{m("steam_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w = c\,\Big(T - T_0 - T_0 \ln\frac{T}{T_0}\Big) \\[4pt] h = \eta\,\frac{\overline{w}}{g}, \qquad v = \sqrt{2\,g\,h} \end{gathered}`}
        reads={m("jet")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "J/kg" },
          { tex: String.raw`\overline{w}`, meaning: s("wmean"), unit: "J/kg" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("jet_numbers")}</p>
    </>
  );
}

export function GeyserModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.geyser.model.intro")}</p>
      <BoilingEquations />
      <SteamEquations />
    </>
  );
}

export function GeyserComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.geyser.computed.${key}`);
  const s = (key: string) => t(`experiments.geyser.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m\,c\,\frac{\mathrm{d}T_1}{\mathrm{d}t} = P - K\,(T_1 - T_2) \\[4pt] m\,c\,\frac{\mathrm{d}T_2}{\mathrm{d}t} = K\,(T_1 - T_2) - K\,(T_2 - T_3) \\[4pt] m\,c\,\frac{\mathrm{d}T_3}{\mathrm{d}t} = K\,(T_2 - T_3) \end{gathered}`}
        reads={c("balance")}
        symbols={[
          { tex: "T_1, T_2, T_3", meaning: s("T123"), unit: "°C" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg K)" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "K", meaning: s("K"), unit: "W/K" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("set")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GeyserTrick({ shaft }: { shaft: Shaft | null }) {
  const { t } = useTranslation();
  const way = useMemo(() => shaft && cycle(shaft), [shaft]);
  return (
    <>
      <p>{t("experiments.geyser.sweet.trick")}</p>
      <p>{t("experiments.geyser.sweet.numbers")}</p>
      {shaft && way && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shaft={shaft} way={way} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.geyser.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.geyser.sweet.wait")}</p>
      <p>{t("experiments.geyser.sweet.rangers")}</p>
    </>
  );
}
