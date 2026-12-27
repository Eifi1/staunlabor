/**
 * The text below the play of "Three coins against three": `ThreeflipsModel`, `ThreeflipsComputed`, `ThreeflipsTrick`.
 *
 * Apart from `threeflips-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `threeflips-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { duel, leading } from "./simulate/threeflips";
import { CircleView, useLetters } from "./threeflips-views";

/** The two rows of the play: the reader's and the answer. */
interface Rows {
  first: string;
  second: string;
}

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.threeflips.${part}.${key}`, values);
}

export function ThreeflipsModel({ first, second }: Rows) {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const letters = useLetters();
  const numbers = { tex: String.raw`AA,\, AB,\, BB,\, BA`, meaning: s("numbers") };
  const example: Record<string, string> = {
    first: letters(first),
    second: letters(second),
    aa: String(leading(first, first)),
    ab: String(leading(first, second)),
    bb: String(leading(second, second)),
    ba: String(leading(second, first)),
    odds: duel(first, second).odds.join(" : "),
  };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A &= a\,b\,c \\ B &= \bar b\,a\,b \end{aligned}`}
        reads={m("rule")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "B", meaning: s("B") },
          { tex: String.raw`a,\, b,\, c`, meaning: s("abc") },
          { tex: String.raw`\bar b`, meaning: s("opposite") },
        ]}
      />
      <Equation
        tex={String.raw`P_A = \tfrac18 + \tfrac1{16} + \tfrac1{32} + \cdots = \tfrac14`}
        reads={m("series")}
        symbols={[{ tex: "P_A", meaning: s("PA") }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} XY = {} & 4 \cdot [X = Y] \\ & {} + 2 \cdot [x_2 x_3 = y_1 y_2] \\ & {} + 1 \cdot [x_3 = y_1] \end{aligned}`}
        reads={m("leading")}
        symbols={[
          { tex: "XY", meaning: s("XY") },
          { tex: String.raw`x_1 x_2 x_3`, meaning: s("x") },
          { tex: String.raw`y_1 y_2 y_3`, meaning: s("y") },
          { tex: String.raw`[\;]`, meaning: s("bracket") },
        ]}
      />
      <Equation
        tex={String.raw`\frac{P_B}{P_A} = \frac{AA - AB}{BB - BA}`}
        reads={m("odds")}
        symbols={[{ tex: String.raw`P_A,\, P_B`, meaning: s("chances") }, numbers]}
      />
      <p>{m("example", example)}</p>
      <Equation
        tex={String.raw`w_A = 2 \cdot AA`}
        reads={m("wait")}
        symbols={[
          { tex: "w_A", meaning: s("w") },
          { tex: "AA", meaning: s("AA") },
        ]}
      />
      <p>{m("wait_misleads")}</p>
      <p>{m("history")}</p>
      <p>
        {m("dice_link")} <TextLink href={exhibitEntry("dice").path}>{t("experiments.exhibits.dice.title")}</TextLink>
      </p>
      <p>
        {m("runs_link")} <TextLink href={exhibitEntry("runs").path}>{t("experiments.exhibits.runs.title")}</TextLink>
      </p>
    </>
  );
}

export function ThreeflipsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("exact")}</p>
      <Equation
        tex={String.raw`\ell = \frac{2\,(AA \cdot BB - AB \cdot BA)}{AA + BB - AB - BA}`}
        reads={c("length")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("length") },
          { tex: String.raw`AA,\, AB,\, BB,\, BA`, meaning: s("numbers") },
        ]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The rule, why it works, and why no row is the best one. */
export function ThreeflipsTrick({ first, second }: Rows) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <CircleView first={first} second={second} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("opposite")}</p>
      <p>{w("circle")}</p>
    </>
  );
}
