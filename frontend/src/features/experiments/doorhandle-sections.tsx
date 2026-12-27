/**
 * The text below the door handle's play: `DoorhandleModel`, `DoorhandleComputed`, `DoorhandleTrick`.
 *
 * Apart from `doorhandle-page.tsx` (the size limits): the page holds the state and the play, `doorhandle-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ChargeLadder, CurrentChart } from "./doorhandle-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Walk } from "./simulate/doorhandle";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.doorhandle.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.doorhandle.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function DoorhandleModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.charging")}</p>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`U(t) = \frac{q}{T}\,R\,\left(1 - e^{-t/(RC)}\right)`}
        reads={p("model.voltage")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("q", "q", "C"),
          symbol("T", "T", "s"),
          symbol("R", "R", "Ω"),
          symbol("C", "C", "F"),
          symbol("t", "t_walk", "s"),
        ]}
      />
      <Equation
        tex={String.raw`Q = C\,U, \qquad E = \tfrac12\,C\,U^2`}
        reads={p("model.stored")}
        symbols={[symbol("Q", "Q", "C"), symbol("E", "E", "J"), symbol("C", "C", "F"), symbol("U", "U", "V")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} I(t) &= \frac{U}{R_K}\;e^{-t/\tau} \\ \tau &= R_K\,C \end{aligned}`}
        reads={p("model.current")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("U", "U", "V"),
          symbol("R_K", "RK", "Ω"),
          symbol("t", "t_shock", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("C", "C", "F"),
        ]}
      />
      <p>{p("model.felt")}</p>
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function DoorhandleComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`d = d_1 + (d_2 - d_1)\,\frac{U - U_1}{U_2 - U_1}`}
        reads={p("computed.gap")}
        symbols={[
          symbol("d", "d", "mm"),
          symbol("U", "U", "kV"),
          symbol("d_1, d_2", "d12", "mm"),
          symbol("U_1, U_2", "U12", "kV"),
        ]}
      />
      <p>{p("computed.hand")}</p>
      <p>{p("computed.chosen")}</p>
    </>
  );
}

/** The trick's walk: the page's start, whatever the sliders say. */
const START: Walk = { steps: 15, step_uc: 0.08, leak_gohm: 200, body_pf: 100 };

export function DoorhandleTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.little")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <CurrentChart walk={START} />
        <figcaption className="text-center text-caption text-muted">{p("trick.current")}</figcaption>
      </figure>
      <p>{p("sweet.compare")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ChargeLadder walk={START} />
        <figcaption className="text-center text-caption text-muted">{p("trick.ladder")}</figcaption>
      </figure>
      <p>{p("sweet.firm")}</p>
      <p>{p("sweet.not_all")}</p>
      <Linked text={p("sweet.fence")} exhibit="electricfence" />
      <Linked text={p("sweet.balloon")} exhibit="clingballoon" />
      <Linked text={p("sweet.spark")} exhibit="spark" />
    </>
  );
}
