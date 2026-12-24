/**
 * The text below the strip's play: `HallModel`, `HallComputed`, `HallTrick`.
 *
 * Apart from `hall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `hall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { KindsView } from "./hall-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hall.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hall.${key}`), symbol };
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

export function HallModel() {
  const { p, symbol } = useWords();
  const [q, v, B] = [symbol("q", "q", "C"), symbol("v", "v", "m/s"), symbol("B", "B", "T")];
  const [n, w, d] = [symbol("n", "n", "1/m³"), symbol("w", "w", "m"), symbol("d", "d", "m")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`q\,E = q\,v\,B`}
        reads={p("model.balance")}
        symbols={[q, symbol("E", "E", "V/m"), v, B]}
      />
      <Linked text={p("model.beam")} exhibit="beam" />
      <Equation
        tex={String.raw`I = n\,q\,v\,w\,d`}
        reads={p("model.current")}
        symbols={[symbol("I", "I", "A"), n, q, v, w, d]}
      />
      <Equation
        tex={String.raw`\begin{gathered} U = E\,w = \frac{I\,B}{n\,q\,d} = R\,\frac{I\,B}{d} \\[4pt] R = \frac{1}{n\,q} \end{gathered}`}
        reads={p("model.voltage")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("E", "E", "V/m"),
          symbol("I", "I", "A"),
          B,
          n,
          q,
          w,
          d,
          symbol("R", "R", "m³/C"),
        ]}
      />
      <p>{p("model.few")}</p>
      <p>{p("model.holes")}</p>
      <Linked text={p("model.transistor")} exhibit="transistor" />
      <p>{p("model.both")}</p>
    </>
  );
}

export function HallComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`v = \frac{|U|}{|B|\,w} = \frac{|R|\,I}{w\,d}, \qquad n = \frac{1}{|R|\,e}`}
        reads={p("computed.back")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("U", "U", "V"),
          symbol("B", "B", "T"),
          symbol("w", "w", "m"),
          symbol("d", "d", "m"),
          symbol("R", "R", "m³/C"),
          symbol("I", "I", "A"),
          symbol("n", "n", "1/m³"),
          symbol("e", "e", "C"),
        ]}
      />
      <p>{p("computed.strips")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HallTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <KindsView />
        <figcaption className="text-center text-caption text-muted">{p("kinds.caption")}</figcaption>
      </figure>
      <p>{p("sweet.history")}</p>
      <p>{p("sweet.sensor")}</p>
      <Linked text={p("sweet.inductor")} exhibit="inductor" />
    </>
  );
}
