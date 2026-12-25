/**
 * The text below the two threads' play: `WhichthreadModel`, `WhichthreadComputed`, `WhichthreadTrick`.
 *
 * Apart from `whichthread-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `whichthread-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Pull } from "./simulate/whichthread";
import { BorderChart } from "./whichthread-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.whichthread.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.whichthread.${key}`), symbol };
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

export function WhichthreadModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F_u = F_b\,\frac{t}{\tau} \\ F_o = m\,g + k\,x \end{gathered}`}
        reads={p("model.forces")}
        symbols={[
          symbol("F_u", "Fu", "N"),
          symbol("F_o", "Fo", "N"),
          symbol("F_b", "Fb", "N"),
          symbol("t", "t", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("k", "k", "N/m"),
          symbol("x", "x", "m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`m\,\ddot x = F_u - k\,x`}
        reads={p("model.motion")}
        symbols={[symbol(String.raw`\ddot x`, "xdd", "m/s²")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\sin u}{u} > \frac{m\,g}{F_b} \\ u = \omega\,\tau, \quad \omega = \sqrt{\frac{k}{m}} \end{gathered}`}
        reads={p("model.border")}
        symbols={[symbol("u", "u", "rad"), symbol(String.raw`\omega`, "omega", "rad/s")]}
      />
      <p>{p("model.border_numbers")}</p>
      <p>{p("model.again")}</p>
      <Linked text={p("model.tablecloth")} exhibit="tablecloth" />
    </>
  );
}

export function WhichthreadComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`k\,x = \frac{F_b}{\tau}\left(t - \frac{\sin \omega t}{\omega}\right)`}
        reads={p("computed.solution")}
        symbols={[symbol("x", "x", "m"), symbol(String.raw`\omega`, "omega", "rad/s")]}
      />
      <p>{p("computed.snap")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WhichthreadTrick({ pull }: { pull: Pull | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.time")}</p>
      {pull && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BorderChart pull={pull} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.mass")}</p>
      <Equation
        tex={String.raw`\tau_{\max} = 1.35\,\sqrt{\frac{d}{g}}`}
        reads={p("sweet.best")}
        symbols={[symbol(String.raw`\tau_{\max}`, "taumax", "s"), symbol("d", "d", "m"), symbol("g", "g", "m/s²")]}
      />
    </>
  );
}
