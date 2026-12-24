/**
 * The text below the play of the bay that swings with the tide: `FundyModel`, `FundyComputed`, `FundyTrick`.
 *
 * Apart from `fundy-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `fundy-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ThreeBaysView } from "./fundy-views";
import type { Setup } from "./simulate/fundy";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fundy.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.fundy.${key}`), symbol };
}

/** The wave, the bay's own slosh and the lake's. */
function SloshEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`c = \sqrt{g\,h}, \qquad \Lambda = c\,T`}
        reads={p("model.speed")}
        symbols={[
          symbol("c", "c", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
          symbol(String.raw`\Lambda`, "wave", "m"),
          symbol("T", "T", "s"),
        ]}
      />
      <Equation
        tex={String.raw`T_0 = \frac{4L}{c}`}
        reads={p("model.own")}
        symbols={[symbol("T_0", "T0", "s"), symbol("L", "L", "m"), symbol("c", "c", "m/s")]}
      />
      <p>{p("model.fundy")}</p>
      <Equation
        tex={String.raw`T_\mathrm{S} = \frac{2L}{c}`}
        reads={p("model.lake")}
        symbols={[symbol(String.raw`T_\mathrm{S}`, "TS", "s"), symbol("L", "L", "m"), symbol("c", "c", "m/s")]}
      />
      <p>{p("model.geneva")}</p>
    </>
  );
}

/** How far the tide is raised, and how friction holds it. */
function RaisedEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`V = \frac{1}{\left|\cos\left(\dfrac{\pi}{2}\,\dfrac{T_0}{T}\right)\right|}`}
        reads={p("model.raised")}
        symbols={[symbol("V", "V"), symbol("T_0", "T0", "s"), symbol("T", "T", "s")]}
      />
      <Equation
        tex={String.raw`Q = \pi\,\frac{\tau}{T_0}`}
        reads={p("model.quality")}
        symbols={[symbol("Q", "Q"), symbol(String.raw`\tau`, "tau", "s"), symbol("T_0", "T0", "s")]}
      />
      <p>{p("model.rest")}</p>
    </>
  );
}

export function FundyModel() {
  const { t, p } = useWords();
  const links = [
    ["tides", "to_tides"],
    ["resonance", "to_resonance"],
    ["tsunami", "to_tsunami"],
  ] as const;
  return (
    <>
      <SloshEquations />
      <RaisedEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FundyComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial u}{\partial t} = -g\,\frac{\partial \eta}{\partial x} - \lambda u \\ \frac{\partial \eta}{\partial t} = -h\,\frac{\partial u}{\partial x} \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          symbol("u", "u", "m/s"),
          symbol(String.raw`\eta`, "eta", "m"),
          symbol("x", "x", "m"),
          symbol("t", "t", "s"),
          symbol(String.raw`\lambda`, "lambda", "1/s"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \eta(x) = \eta_0\,\frac{\cos \kappa (L - x)}{\cos \kappa L} \\ \kappa = \frac{\omega}{c}\sqrt{1 - \frac{i\lambda}{\omega}} \end{gathered}`}
        reads={p("computed.solution")}
        symbols={[
          symbol(String.raw`\eta_0`, "eta0", "m"),
          symbol(String.raw`\kappa`, "kappa", "1/m"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("i", "i"),
          symbol("L", "L", "m"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FundyTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.push")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ThreeBaysView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.fundy")}</p>
      <p>{p("sweet.both")}</p>
    </>
  );
}
