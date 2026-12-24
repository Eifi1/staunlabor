/**
 * The text below the play of the click at the dark exit: `TwowaysModel`, `TwowaysComputed`, `TwowaysTrick`.
 *
 * Apart from `twoways-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `twoways-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./twoways-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.twoways.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.twoways.${key}`), symbol };
}

const PHI = String.raw`\varphi`;
const HIT = String.raw`P_\mathrm{H}`;

export function TwowaysModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A_1 &= T + R\,e^{i\varphi} \\ A_2 &= \sqrt{T R}\,\bigl(1 - e^{i\varphi}\bigr) \end{aligned}`}
        reads={p("model.amplitudes")}
        symbols={[
          symbol("A_1", "A1"),
          symbol("A_2", "A2"),
          symbol("T", "T"),
          symbol("R", "R"),
          symbol(PHI, "phi", "°"),
          symbol("i", "i"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} P_2 &= |A_2|^2 = 4\,T R\,\sin^2\frac{\varphi}{2} \\ P_1 &= |A_1|^2 = 1 - P_2 \end{aligned}`}
        reads={p("model.free")}
        symbols={[
          symbol("P_1", "P1"),
          symbol("P_2", "P2"),
          symbol("T", "T"),
          symbol("R", "R"),
          symbol(PHI, "phi", "°"),
        ]}
      />
      <p>{p("model.wave")}</p>
      <Equation
        tex={String.raw`P_\mathrm{H} = R\,,\qquad P_1 = T^2\,,\qquad P_2 = T\,R`}
        reads={p("model.blocked")}
        symbols={[symbol(HIT, "PH"), symbol("P_1", "P1"), symbol("P_2", "P2"), symbol("T", "T"), symbol("R", "R")]}
      />
      <p>{p("model.again")}</p>
      <Equation
        tex={String.raw`G = \frac{P_2}{P_2 + P_\mathrm{H}} = \frac{T}{1 + T}`}
        reads={p("model.found")}
        symbols={[symbol("G", "G"), symbol("P_2", "P2"), symbol(HIT, "PH"), symbol("T", "T")]}
      />
      <p>{p("model.history")}</p>
      <p>{p("model.later")}</p>
    </>
  );
}

export function TwowaysComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.draws")}</p>
      <Equation
        tex={String.raw`W_n = \bigl(T^2\bigr)^n\,,\qquad m = \frac{1}{1 - T^2}`}
        reads={p("computed.rounds")}
        symbols={[symbol("W_n", "W"), symbol("n", "n"), symbol("m", "m"), symbol("T", "T")]}
      />
      <p>{p("computed.spots")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TwowaysTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.found")}</p>
      <p>{p("sweet.laser")}</p>
      <p>{p("sweet.touch")}</p>
      <p>{p("sweet.argued")}</p>
      <p>
        {p("sweet.more")}{" "}
        {(["slits", "electrons", "photonkey"] as const).map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}
