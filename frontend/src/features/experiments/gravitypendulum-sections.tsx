/**
 * The text below the pendulum clock's play: `GravitypendulumModel`, `GravitypendulumComputed`, `GravitypendulumTrick`.
 * The page holds the state and the play, `gravitypendulum-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HeightChart } from "./gravitypendulum-views";

/** The swing, the rate it makes, and the rock's pull. */
function ClockEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gravitypendulum.model.${key}`);
  const s = (key: string) => t(`experiments.gravitypendulum.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T = 2\pi \sqrt{\frac{l}{g}}`}
        reads={m("period")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta t = 86400\ \text{s} \left(\sqrt{\frac{g}{g_0}\,\frac{l_0}{l}} - 1\right)`}
        reads={m("gain")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "g_0", meaning: s("g0"), unit: "m/s²" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "l_0", meaning: s("l0"), unit: "m" },
        ]}
      />
      <p>{m("places")}</p>
      <Equation
        tex={String.raw`g_F = p \cdot 2\pi G \rho\, h`}
        reads={m("rock")}
        symbols={[
          { tex: "g_F", meaning: s("gplate"), unit: "m/s²" },
          { tex: "p", meaning: s("p") },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Where to read on: what keeps a pendulum going, and the pendulum that shows the earth's turning. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["escapement", "to_escapement"],
    ["foucault", "to_foucault"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.gravitypendulum.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function GravitypendulumModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gravitypendulum.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <ClockEquations />
      <p>{m("richer")}</p>
      <p>{m("caves")}</p>
      <Neighbours />
    </>
  );
}

export function GravitypendulumComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.gravitypendulum.computed.${key}`);
  const s = (key: string) => t(`experiments.gravitypendulum.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\gamma = \gamma_e\, \frac{1 + k \sin^2\varphi}{\sqrt{1 - e^2 \sin^2\varphi}}`}
        reads={c("normal")}
        symbols={[
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "m/s²" },
          { tex: String.raw`\gamma_e`, meaning: s("gammae"), unit: "m/s²" },
          { tex: "k", meaning: s("k") },
          { tex: "e^2", meaning: s("e2") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \gamma_h = \gamma \Bigl[ 1 &- \frac{2h}{a}\,(1 + f + m \\ &- 2f \sin^2\varphi) + \frac{3h^2}{a^2} \Bigr] \end{aligned}`}
        reads={c("fall")}
        symbols={[
          { tex: String.raw`\gamma_h`, meaning: s("gh"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "f", meaning: s("f") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta l = \frac{g}{\pi^2}\,\text{s}^2 - l`}
        reads={c("screw")}
        symbols={[
          { tex: String.raw`\Delta l`, meaning: s("dl"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "l", meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{c("parts")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GravitypendulumTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.gravitypendulum.sweet.rock")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HeightChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.gravitypendulum.chart.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.gravitypendulum.sweet.measured")}</p>
      <p>{t("experiments.gravitypendulum.sweet.cold")}</p>
    </>
  );
}
