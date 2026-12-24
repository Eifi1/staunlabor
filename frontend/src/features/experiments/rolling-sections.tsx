/**
 * The text below the rolling ship's play: `RollingModel`, `RollingComputed`, `RollingTrick`.
 *
 * Apart from `rolling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `rolling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BeatChart } from "./rolling-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rolling.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.rolling.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The beat in which the waves come, and how far the ship's stability swings with them. */
function WaveEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\omega_e = \omega + \frac{\omega^2\,V\cos\alpha}{g}`}
        reads={p("model.encounter")}
        symbols={[
          symbol(String.raw`\omega_e`, "omega_e", "1/s"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("V", "V", "m/s"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.encounter_numbers")}</p>
      <Equation
        tex={String.raw`GM(t) = GM_0\,(1 + C\cos\omega_e t)`}
        reads={p("model.stability")}
        symbols={[
          symbol("GM", "GM", "m"),
          symbol("GM_0", "GM0", "m"),
          symbol("C", "C"),
          symbol(String.raw`\omega_e`, "omega_e", "1/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.stability_numbers")}</p>
    </>
  );
}

/** How fast a small roll grows, and what stops it. */
function GrowthEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\varphi_{n+1}}{\varphi_n} \approx e^{2\pi\,(C/4 - \zeta)}`}
        reads={p("model.growth")}
        symbols={[symbol(String.raw`\varphi_n`, "phi_n", "rad"), symbol("C", "C"), symbol(String.raw`\zeta`, "zeta")]}
      />
      <p>{p("model.growth_numbers")}</p>
      <Equation
        tex={String.raw`C > 4\,\zeta`}
        reads={p("model.threshold")}
        symbols={[symbol("C", "C"), symbol(String.raw`\zeta`, "zeta")]}
      />
      <p>{p("model.threshold_numbers")}</p>
    </>
  );
}

export function RollingModel() {
  const { p } = useWords();
  return (
    <>
      <WaveEquations />
      <GrowthEquations />
      <p>{p("model.limit")}</p>
      <p>{p("model.held")}</p>
      <Linked text={p("model.ship")} exhibit="ship" />
      <Linked text={p("model.pumping")} exhibit="pumping" />
      <Linked text={p("model.kapitza")} exhibit="kapitza" />
    </>
  );
}

export function RollingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \ddot\varphi ={}& -2\zeta\omega_0\,\dot\varphi \\ &- \omega_0^2\,(1 + C\cos\omega_e t)\,\varphi\left(1 - \frac{\varphi^2}{\varphi_v^2}\right) \end{aligned}`}
        reads={p("computed.roll")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol(String.raw`\omega_0`, "omega_0", "1/s"),
          symbol("C", "C"),
          symbol(String.raw`\omega_e`, "omega_e", "1/s"),
          symbol(String.raw`\varphi_v`, "phi_v", "rad"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{pmatrix} \varphi \\ \dot\varphi \end{pmatrix}_{t + T_e} = \mathbf{M} \begin{pmatrix} \varphi \\ \dot\varphi \end{pmatrix}_{t}`}
        reads={p("computed.matrix")}
        symbols={[
          symbol(String.raw`\mathbf{M}`, "M"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\dot\varphi`, "rate", "rad/s"),
          symbol("T_e", "Te", "s"),
        ]}
      />
      <p>{p("computed.needed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RollingTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BeatChart />
        <figcaption className="text-center text-caption text-muted">{p("beat.caption")}</figcaption>
      </figure>
      <p>{p("sweet.twice")}</p>
      <p>{p("sweet.speed")}</p>
      <p>{p("sweet.over")}</p>
    </>
  );
}
