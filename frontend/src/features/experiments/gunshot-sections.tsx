/**
 * The text below the play of the crack before the shot: `GunshotModel`, `GunshotComputed`, `GunshotTrick`.
 *
 * Apart from `gunshot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `gunshot-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LeadView } from "./gunshot-views";
import { figures, type Setup } from "./simulate/gunshot";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gunshot.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.gunshot.${key}`), symbol };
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

export function GunshotModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta t = \frac{L}{c} - \frac{L}{v} \;\Rightarrow\; L = \frac{\Delta t}{\dfrac{1}{c} - \dfrac{1}{v}}`}
        reads={p("model.gap")}
        symbols={[
          symbol(String.raw`\Delta t`, "dt", "s"),
          symbol("L", "L", "m"),
          symbol("c", "c", "m/s"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.speed")}</p>
      <p>{p("model.cone_intro")}</p>
      <Equation
        tex={String.raw`\cos\theta = \frac{c}{v}, \qquad \mu = 90^\circ - \theta`}
        reads={p("model.cone")}
        symbols={[symbol(String.raw`\theta`, "theta", "°"), symbol(String.raw`\mu`, "mu", "°")]}
      />
      <p>{p("model.aside")}</p>
      <Linked text={p("model.link_boom")} exhibit="boom" />
    </>
  );
}

export function GunshotComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sound_intro")}</p>
      <Equation
        tex={String.raw`c = 331.3\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\vartheta}{273.15\ {}^\circ\text{C}}}`}
        reads={p("computed.sound")}
        symbols={[symbol("c", "c", "m/s"), symbol(String.raw`\vartheta`, "temperature", "°C")]}
      />
      <p>{p("computed.brake_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sqrt{v(x)} &= \sqrt{v_0} - \kappa\,x \\ t(x) &= \frac{x}{\sqrt{v_0\,v(x)}} \end{aligned}`}
        reads={p("computed.brake")}
        symbols={[
          symbol("v(x)", "vx", "m/s"),
          symbol("v_0", "v0", "m/s"),
          symbol(String.raw`\kappa`, "kappa", "√(m/s)/m"),
          symbol("x", "x", "m"),
          symbol("t(x)", "tx", "s"),
        ]}
      />
      <p>{p("computed.first_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t_K = \min_x\left[t(x) + \frac{\rho(x)}{c}\right] \\ \rho(x) = \sqrt{(L - x)^2 + b^2} \end{gathered}`}
        reads={p("computed.first")}
        symbols={[
          symbol("t_K", "tK", "s"),
          symbol(String.raw`\rho(x)`, "rho", "m"),
          symbol("L", "L", "m"),
          symbol("b", "b", "m"),
        ]}
      />
      <p>{p("computed.limit")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GunshotTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LeadView sound={figures(start).sound_m_s} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.unknown")}</p>
      <p>{p("sweet.direction")}</p>
      <Linked text={p("sweet.link_thunder")} exhibit="thunder" />
    </>
  );
}
