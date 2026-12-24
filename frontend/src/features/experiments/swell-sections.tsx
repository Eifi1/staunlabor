/**
 * The text below the play of the long waves that come first: `SwellModel`, `SwellComputed`, `SwellTrick`.
 *
 * Apart from `swell-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `swell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./swell-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.swell.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.swell.${key}`), symbol };
}

/** A sentence that leads to another exhibit. */
function Leads({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** One wave on deep water, two of them as a set, and the set's speed. */
function WaveEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \omega^2 &= g\,k \\ c &= \frac{\omega}{k} = \frac{g\,T}{2\pi} \\ \lambda &= \frac{g\,T^2}{2\pi} \end{aligned}`}
        reads={p("model.wave")}
        symbols={[
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("g", "g", "m/s²"),
          symbol("k", "k", "1/m"),
          symbol("c", "c", "m/s"),
          symbol("T", "T", "s"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("model.wave_numbers")}</p>
      <Equation
        tex={String.raw`\eta = \cos(\delta k\,x - \delta\omega\,t)\;\cos(k\,x - \omega\,t)`}
        reads={p("model.set")}
        symbols={[
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`\delta k`, "dk", "1/m"),
          symbol(String.raw`\delta\omega`, "domega", "1/s"),
          symbol("x", "x", "m"),
          symbol("t", "tau", "s"),
        ]}
      />
      <Equation
        tex={String.raw`c_g = \frac{\delta\omega}{\delta k} = \frac{g\,T}{4\pi} = \frac{c}{2}`}
        reads={p("model.group")}
        symbols={[symbol("c_g", "cg", "m/s")]}
      />
      <p>{p("model.group_numbers")}</p>
    </>
  );
}

/** When which wave comes, and the straight line it makes. */
function ArrivalEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`t = \frac{X}{c_g} = \frac{4\pi\,X}{g\,T}`}
        reads={p("model.arrival")}
        symbols={[symbol("t", "t", "s"), symbol("X", "X", "m")]}
      />
      <p>{p("model.arrival_numbers")}</p>
      <Equation
        tex={String.raw`f = \frac{1}{T} = \frac{g}{4\pi\,X}\;t`}
        reads={p("model.line")}
        symbols={[symbol("f", "f", "1/s")]}
      />
      <p>{p("model.line_numbers")}</p>
    </>
  );
}

export function SwellModel() {
  const { p } = useWords();
  return (
    <>
      <WaveEquations />
      <ArrivalEquations />
      <p>{p("model.history")}</p>
      <p>{p("model.munk")}</p>
      <p>{p("model.more")}</p>
      <Leads words={p("model.tsunami")} to="tsunami" />
      <Leads words={p("model.beats")} to="beats" />
    </>
  );
}

export function SwellComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} X_{\min} &= \frac{g\,\Delta t}{4\pi}\Big/\Big(\frac{1}{T_2 - h} - \frac{1}{T_1 + h}\Big) \\ X_{\max} &= \frac{g\,\Delta t}{4\pi}\Big/\Big(\frac{1}{T_2 + h} - \frac{1}{T_1 - h}\Big) \end{aligned}`}
        reads={p("computed.bounds")}
        symbols={[
          symbol(String.raw`X_{\min},\,X_{\max}`, "Xbounds", "m"),
          symbol(String.raw`\Delta t`, "dt", "s"),
          symbol("T_1,\\,T_2", "T12", "s"),
          symbol("h", "h", "s"),
        ]}
      />
      <p>{p("computed.drawn")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SwellTrick({ longest }: { longest: number | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`X = \frac{g\,\Delta t}{4\pi\,\Delta f}`}
        reads={p("sweet.distance")}
        symbols={[
          symbol("X", "X", "m"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\Delta t`, "dt", "s"),
          symbol(String.raw`\Delta f`, "df", "1/s"),
        ]}
      />
      <p>{p("sweet.numbers")}</p>
      {longest !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView longest={longest} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
