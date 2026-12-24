/**
 * The text below the washing machine's play: `SpindryerModel`, `SpindryerComputed`, `SpindryerTrick`.
 *
 * Apart from `spindryer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `spindryer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/spindryer";
import { TrickView } from "./spindryer-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spindryer.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.spindryer.${key}`), symbol };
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

/** The lump's pull, and when the feet slip under it. */
function PullEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`F = m_u\,R\,\omega^2`}
        reads={p("model.pull")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("m_u", "mu", "kg"),
          symbol("R", "R", "m"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <p>{p("model.pull_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F_T\,\sqrt{1 + \mu^2} \le \mu\,W \\ W = (M + m)\,g \end{gathered}`}
        reads={p("model.slip")}
        symbols={[
          symbol("F_T", "FT", "N"),
          symbol(String.raw`\mu`, "friction"),
          symbol("W", "W", "N"),
          symbol("M", "M", "kg"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.slip_numbers")}</p>
      <p>{p("model.way")}</p>
    </>
  );
}

/** The tub on its springs: its swing, what reaches the cabinet, and the common centre of mass. */
function SpringEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.springs")}</p>
      <Equation
        tex={String.raw`\begin{aligned} X &= \frac{m_u R}{m} \cdot \frac{r^2}{\sqrt{(1 - r^2)^2 + (2 \zeta r)^2}} \\ r &= \frac{\omega}{\omega_n}, \qquad \omega_n = \sqrt{\frac{k}{m}} \end{aligned}`}
        reads={p("model.swing")}
        symbols={[
          symbol("X", "X", "m"),
          symbol("r", "r"),
          symbol(String.raw`\omega_n`, "omega_n", "rad/s"),
          symbol("k", "k", "N/m"),
          symbol(String.raw`\zeta`, "zeta"),
        ]}
      />
      <Linked text={p("model.swing_numbers")} exhibit="whirl" />
      <Equation
        tex={String.raw`F_T = F \cdot \sqrt{\frac{1 + (2 \zeta r)^2}{(1 - r^2)^2 + (2 \zeta r)^2}}`}
        reads={p("model.share")}
        symbols={[symbol("F_T", "FT", "N"), symbol("F", "F", "N")]}
      />
      <Linked text={p("model.share_numbers")} exhibit="damper" />
      <Equation
        tex={String.raw`s = \frac{F_T}{m\,\omega^2}`}
        reads={p("model.centre")}
        symbols={[symbol("s", "s", "m")]}
      />
    </>
  );
}

export function SpindryerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <PullEquations />
      <SpringEquations />
      <p>{p("model.concrete")}</p>
      <Equation
        tex={String.raw`z = \frac{R\,\omega^2}{g}`}
        reads={p("model.dry")}
        symbols={[symbol("z", "z"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.dry_numbers")}</p>
      <p>{p("model.sorting")}</p>
    </>
  );
}

export function SpindryerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,(\ddot x + \dot V) &= m_u R\,\omega^2 \cos\theta - k\,x - c\,\dot x \\ m\,\ddot y &= m_u R\,\omega^2 \sin\theta - k\,y - c\,\dot y \\ M\,\dot V &= k\,x + c\,\dot x - R_f \\ |R_f| &\le \mu\,(W + k\,y + c\,\dot y) \end{aligned}`}
        reads={p("computed.equations")}
        symbols={[
          symbol("x, y", "xy", "m"),
          symbol("V", "V", "m/s"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("c", "c", "N·s/m"),
          symbol("R_f", "Rf", "N"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SpindryerTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <Linked text={p("sweet.resonance")} exhibit="resonance" />
    </>
  );
}
