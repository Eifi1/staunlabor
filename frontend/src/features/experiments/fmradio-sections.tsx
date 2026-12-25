/**
 * The text below the play of "Noise one does not hear": `FmradioModel`, `FmradioComputed`, `FmradioTrick`.
 *
 * Apart from `fmradio-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fmradio-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TurnView } from "./fmradio-views";
import { figures, type Broadcast, type Read } from "./simulate/fmradio";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fmradio.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.fmradio.${key}`), symbol };
}

const ALPHA = String.raw`\alpha_\mathrm{max}`;
const SWING = String.raw`\Delta f`;
const HIGHEST = String.raw`f_\mathrm{max}`;
const CARRIER = String.raw`f_0`;

/** The trick's drawing: a station half as strong; its figures need no reading of the wave. */
const HALF: Broadcast = { kind: "station", strength: 0.5, spread: 5 };
const UNREAD: Read = {
  along: new Float64Array(),
  across: new Float64Array(),
  out: new Float64Array(),
  clear_db: null,
};
const HALF_FIGURES = figures(HALF, UNREAD, UNREAD);

export function FmradioTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.hand")}</p>
      <p>{p("sweet.turn")}</p>
      <figure className="mx-auto w-full max-w-3xl space-y-2">
        <TurnView broadcast={HALF} figures={HALF_FIGURES} />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\sin ${ALPHA} = r \qquad (r < 1)`}
        reads={p("sweet.most")}
        symbols={[symbol(ALPHA, "alpha", "°"), symbol("r", "r")]}
      />
      <p>{p("sweet.limit")}</p>
    </>
  );
}

/** The way to a neighbour, a sentence and its title. */
function Near({ words, to }: { words: string; to: Exhibit }) {
  const { t, p } = useWords();
  return (
    <p>
      {p(words)} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function FmradioModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A(t) &= 1 + x(t) \\ f(t) &= ${CARRIER} + ${SWING}\,x(t) \end{aligned}`}
        reads={p("model.two")}
        symbols={[
          symbol("A", "A"),
          symbol("f", "f", "Hz"),
          symbol("x", "x"),
          symbol(CARRIER, "f0", "Hz"),
          symbol(SWING, "df", "Hz"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`B = 2\,(${SWING} + ${HIGHEST})`}
        reads={p("model.width")}
        symbols={[symbol("B", "B", "Hz"), symbol(SWING, "df", "Hz"), symbol(HIGHEST, "fm", "Hz")]}
      />
      <Equation
        tex={String.raw`G = 10\,\lg\left(3\,D^2\right), \quad D = \frac{${SWING}}{${HIGHEST}}`}
        reads={p("model.gain")}
        symbols={[symbol("G", "G", "dB"), symbol("D", "D"), symbol(SWING, "df", "Hz"), symbol(HIGHEST, "fm", "Hz")]}
      />
      <p>{p("model.wide")}</p>
      <p>{p("model.station")}</p>
      <p>{p("model.real")}</p>
      <Near words="model.to_radio" to="radio" />
      <Near words="model.to_sampling" to="sampling" />
    </>
  );
}

export function FmradioComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.noise")}</p>
      <p>{p("computed.clear")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
