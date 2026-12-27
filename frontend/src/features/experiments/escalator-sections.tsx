/**
 * The text below the play of "stand on the right, walk on the left?": `EscalatorModel`, `EscalatorComputed`, `EscalatorTrick`.
 *
 * Apart from `escalator-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `escalator-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PlacesView } from "./escalator-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/escalator";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.escalator.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.escalator.${key}`), symbol };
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

export function EscalatorModel() {
  const { p, symbol } = useWords();
  const stand = symbol("C_s", "Cs", "1/min");
  const walk = symbol("C_w", "Cw", "1/min");
  const belt = symbol("v", "v", "m/s");
  const own = symbol("u", "u", "m/s");
  const step = symbol("D", "D", "m");
  const clears = symbol("Q", "Q", "1/min");
  const height = symbol("h", "h", "m");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`C_s = \frac{60\,v}{D\,n_s}`}
        reads={p("model.stand")}
        symbols={[stand, belt, step, symbol("n_s", "ns")]}
      />
      <Equation
        tex={String.raw`C_w = \frac{60\,(v + u)}{3\,D}`}
        reads={p("model.walk")}
        symbols={[walk, belt, own, step]}
      />
      <p>{p("model.crowd")}</p>
      <Equation
        tex={String.raw`Q = \min\left(\frac{C_s}{1 - p},\ \frac{C_w}{p}\right)`}
        reads={p("model.clears")}
        symbols={[clears, stand, walk, symbol("p", "p")]}
      />
      <p>{p("model.queues")}</p>
      <Equation
        tex={String.raw`T = \frac{30\,N}{Q} + \frac{h}{v\,\sin 30^\circ}`}
        reads={p("model.time")}
        symbols={[symbol("T", "T", "s"), symbol("N", "N"), clears, height, belt]}
      />
      <Equation
        tex={String.raw`h_w = h\,\frac{u}{v + u}`}
        reads={p("model.own")}
        symbols={[symbol("h_w", "hw", "m"), height, own, belt]}
      />
      <Linked text={p("model.link_queue")} exhibit="queue" />
    </>
  );
}

export function EscalatorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\frac12 < p < \frac{C_w}{2\,C_s}`}
        reads={p("computed.window")}
        symbols={[symbol("p", "p"), symbol("C_w", "Cw", "1/min"), symbol("C_s", "Cs", "1/min")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EscalatorTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlacesView f={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.half")}</p>
      <p>{p("sweet.you")}</p>
      <p>{p("sweet.holborn")}</p>
      <Linked text={p("sweet.link_jam")} exhibit="jam" />
    </>
  );
}
