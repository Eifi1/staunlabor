/**
 * The text below the car's play: `ShockabsorberModel`, `ShockabsorberComputed`, `ShockabsorberTrick`.
 *
 * Apart from `shockabsorber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `shockabsorber-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { ShockabsorberRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./shockabsorber-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shockabsorber.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.shockabsorber.${key}`), symbol };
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

/** The body's beat and the wheel's, and the damping ratio. */
function BeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f_s &= \frac{1}{2\pi}\sqrt{\frac{K}{m_s}}, \quad K = \frac{k\,k_t}{k + k_t} \\ f_u &= \frac{1}{2\pi}\sqrt{\frac{k + k_t}{m_u}} \end{aligned}`}
        reads={p("model.beats")}
        symbols={[
          symbol("f_s", "fs", "Hz"),
          symbol("f_u", "fu", "Hz"),
          symbol("K", "K", "N/m"),
          symbol("k", "k", "N/m"),
          symbol("k_t", "kt", "N/m"),
          symbol("m_s", "ms", "kg"),
          symbol("m_u", "mu", "kg"),
        ]}
      />
      <p>{p("model.beat_numbers")}</p>
      <Equation
        tex={String.raw`\zeta = \frac{c}{2\sqrt{K m_s}}`}
        reads={p("model.ratio")}
        symbols={[
          symbol(String.raw`\zeta`, "zeta"),
          symbol("c", "c", "N·s/m"),
          symbol("K", "K", "N/m"),
          symbol("m_s", "ms", "kg"),
        ]}
      />
      <p>{p("model.ratio_numbers")}</p>
    </>
  );
}

/** Shaking and grip on a rough road, and the damper with the least shaking. */
function RoughEquations() {
  const { p, symbol } = useWords();
  const parts = [
    symbol("c", "c", "N·s/m"),
    symbol("k", "k", "N/m"),
    symbol("k_t", "kt", "N/m"),
    symbol("m_s", "ms", "kg"),
    symbol("m_u", "mu", "kg"),
    symbol("M", "M", "kg"),
  ];
  return (
    <>
      <p>{p("model.rough_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} J_1^2 &\propto \frac{k^2 M + c^2 k_t}{c} \\ J_2^2 &\propto \frac{M^2\,(k^2 M + c^2 k_t) + A}{c} \\ A &= k_t m_s m_u\,(k_t m_s - 2 k M) \\ M &= m_s + m_u \end{aligned}`}
        reads={p("model.rough")}
        symbols={[symbol("J_1", "J1", "m/s²"), symbol("J_2", "J2", "N"), ...parts, symbol("A", "A", "kg³·N²/m²")]}
      />
      <Equation
        tex={String.raw`c_1 = k\sqrt{\frac{M}{k_t}}`}
        reads={p("model.best")}
        symbols={[
          symbol("c_1", "c1", "N·s/m"),
          symbol("k", "k", "N/m"),
          symbol("M", "M", "kg"),
          symbol("k_t", "kt", "N/m"),
        ]}
      />
      <p>{p("model.best_numbers")}</p>
    </>
  );
}

export function ShockabsorberModel() {
  const { p } = useWords();
  return (
    <>
      <BeatEquations />
      <p>{p("model.energy")}</p>
      <RoughEquations />
      <Linked text={p("model.damper")} exhibit="damper" />
      <Linked text={p("model.washboard")} exhibit="washboard" />
    </>
  );
}

export function ShockabsorberComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} m_s\ddot x_s &= -S \\ m_u\ddot x_u &= S + k_t\,(y - x_u) \\ S &= k\,(x_s - x_u) + c\,(\dot x_s - \dot x_u) \end{aligned}`}
        reads={p("computed.pair")}
        symbols={[
          symbol("x_s", "xs", "m"),
          symbol("x_u", "xu", "m"),
          symbol("y", "y", "m"),
          symbol("S", "S", "N"),
          symbol("m_s", "ms", "kg"),
          symbol("m_u", "mu", "kg"),
          symbol("k", "k", "N/m"),
          symbol("c", "c", "N·s/m"),
          symbol("k_t", "kt", "N/m"),
        ]}
      />
      <p>{p("computed.air")}</p>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShockabsorberTrick() {
  const { p } = useWords();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shockabsorber as ShockabsorberRequest | undefined;
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.jolt")}</p>
      <p>{p("sweet.compromise")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView ride={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.limit")}</p>
    </>
  );
}
