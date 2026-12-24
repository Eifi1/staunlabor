/**
 * The text below the house on cushions' play: `BaseisolationModel`, `BaseisolationComputed`, `BaseisolationTrick`.
 *
 * Apart from `baseisolation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `baseisolation-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SpectrumView } from "./baseisolation-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { course, figures, type Setup } from "./simulate/baseisolation";

const OMEGA_B = String.raw`\omega_\mathrm{L}`;
const ZETA_B = String.raw`\zeta_\mathrm{L}`;
const OMEGA_G = String.raw`\omega_\mathrm{B}`;

/** What the trick's chart shows: the page's quake and houses on a ground that swings like Mexico City's lakebed. */
const LAKEBED: Setup = {
  seed: 8,
  strength_g: 0.3,
  ground_s: 2.5,
  house_s: 0.5,
  bearing_s: 2.5,
  bearing_damping: 0.15,
};

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.baseisolation.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.baseisolation.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BaseisolationModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\ddot x + 2\zeta\omega\,\dot x + \omega^2 x = -a, \qquad \omega = \frac{2\pi}{T}`}
        reads={p("model.stiff")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("a", "a", "m/s²"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("T", "T", "s"),
          symbol(String.raw`\zeta`, "zeta"),
        ]}
      />
      <p>{p("model.slow")}</p>
      <Equation
        tex={String.raw`A \approx \left(\frac{2\pi}{T_\mathrm{L}}\right)^2 y`}
        reads={p("model.price")}
        symbols={[symbol("A", "A", "m/s²"), symbol(String.raw`T_\mathrm{L}`, "TL", "s"), symbol("y", "y", "m")]}
      />
      <p>{p("model.damping")}</p>
      <p>{p("model.sendai")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function BaseisolationComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} A &= -\omega^2 x - 2\zeta\omega\,\dot x \\ S &= -\frac{\omega_\mathrm{L}^2\,y + 2\zeta_\mathrm{L}\omega_\mathrm{L}\,\dot y + \gamma A}{1 - \gamma} \\ \ddot x &= A - S \\ \ddot y &= S - a \end{aligned}`}
        reads={p("computed.two")}
        symbols={[
          symbol("A", "A", "m/s²"),
          symbol("S", "S", "m/s²"),
          symbol("x", "x", "m"),
          symbol("y", "y", "m"),
          symbol("a", "a", "m/s²"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol(OMEGA_B, "omegaL", "1/s"),
          symbol(ZETA_B, "zetaL"),
          symbol(String.raw`\gamma`, "gamma"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} (1-\gamma)\,\Omega^4 &- (\omega^2 + \omega_\mathrm{L}^2)\,\Omega^2 \\ &+ \omega^2\,\omega_\mathrm{L}^2 = 0 \end{aligned}`}
        reads={p("computed.beats")}
        symbols={[
          symbol(String.raw`\Omega`, "Omega", "1/s"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol(OMEGA_B, "omegaL", "1/s"),
          symbol(String.raw`\gamma`, "gamma"),
        ]}
      />
      <p>{p("computed.quake")}</p>
      <Equation
        tex={String.raw`\begin{aligned} D &= \frac{\omega_\mathrm{B}^4 + r^2}{(\omega_\mathrm{B}^2 - w^2)^2 + r^2} \cdot h \\ r &= 2\beta\,\omega_\mathrm{B}\,w \end{aligned}`}
        reads={p("computed.ground")}
        symbols={[
          symbol("D", "D"),
          symbol("w", "w", "1/s"),
          symbol(OMEGA_G, "omegaB", "1/s"),
          symbol(String.raw`\beta`, "beta"),
          symbol("r", "r", "1/s²"),
          symbol("h", "h"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The lakebed's spectrum with both houses on it. */
function LakebedChart() {
  const { p } = useWords();
  const run = useMemo(() => course(LAKEBED), []);
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
      <SpectrumView setup={LAKEBED} run={run} shown={figures(LAKEBED, run)} label={p("view_trick")} />
      <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
    </figure>
  );
}

export function BaseisolationTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.price")}</p>
      <p>{p("sweet.lakebed")}</p>
      <LakebedChart />
      <p>{p("sweet.many")}</p>
      <Linked text={p("sweet.damper")} exhibit="damper" />
      <Linked text={p("sweet.quake")} exhibit="quake" />
    </>
  );
}
