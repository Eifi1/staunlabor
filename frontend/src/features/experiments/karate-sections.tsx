/**
 * The text below the play of the hand through the board: `KarateModel`, `KarateComputed`, `KarateTrick`.
 *
 * Apart from `karate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `karate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BorderChart } from "./karate-views";
import { figures, type Blow } from "./simulate/karate";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.karate.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.karate.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function KarateModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.board_intro")}</p>
      <Equation
        tex={String.raw`F = \frac{2\,\sigma\,b\,d^2}{3\,L}, \qquad D = \frac{\sigma\,L^2}{6\,E\,d}`}
        reads={p("model.board")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("D", "D", "m"),
          symbol(String.raw`\sigma`, "sigma", "Pa"),
          symbol("E", "E", "Pa"),
          symbol("b", "b", "m"),
          symbol("d", "d", "m"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("model.wood")}</p>
      <Equation
        tex={String.raw`U = \tfrac{1}{2}\,F\,D`}
        reads={p("model.stored")}
        symbols={[symbol("U", "U", "J"), symbol("F", "F", "N"), symbol("D", "D", "m")]}
      />
      <p>{p("model.knock_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,v &= (m + M)\,u \\ M &= \tfrac{17}{35}\,\varrho\,b\,L\,d \end{aligned}`}
        reads={p("model.knock")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("M", "M", "kg"),
          symbol("u", "u", "m/s"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
        ]}
      />
      <p>{p("model.knock_numbers")}</p>
      <Equation
        tex={String.raw`\frac{m\,v^2}{2}\cdot\frac{m}{m + M} + P\,D \;\ge\; U`}
        reads={p("model.balance")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("M", "M", "kg"),
          symbol("P", "P", "N"),
          symbol("D", "D", "m"),
          symbol("U", "U", "J"),
        ]}
      />
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_girder")} exhibit="girder" />
    </>
  );
}

export function KarateComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} (m + M)\,\ddot{x} &= P - k\,x \\ x(0) &= 0, \quad \dot{x}(0) = u \\ k &= F/D \end{aligned}`}
        reads={p("computed.swing")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("k", "k", "N/m"),
          symbol("P", "P", "N"),
          symbol("m", "m", "kg"),
          symbol("M", "M", "kg"),
          symbol("u", "u", "m/s"),
          symbol("F", "F", "N"),
          symbol("D", "D", "m"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function KarateTrick({ blow }: { blow: Blow | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.fast")}</p>
      <p>{p("sweet.push")}</p>
      {blow && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BorderChart shown={figures(blow)} />
          <figcaption className="text-center text-caption text-muted">{p("border.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.hand")}</p>
      <Linked text={p("sweet.to_tablecloth")} exhibit="tablecloth" />
    </>
  );
}
