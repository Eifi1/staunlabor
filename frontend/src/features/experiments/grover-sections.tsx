/**
 * The text below the play of Grover's search: `GroverModel`, `GroverComputed`, `GroverTrick`.
 *
 * Apart from `grover-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `grover-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TurnView } from "./grover-views";

/** The page's words, and an equation's symbol with its meaning. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.grover.symbols.${key}`) });
  return { t, p: (key: string) => t(`experiments.grover.${key}`), symbol };
}

const THETA = String.raw`\theta`;

export function GroverModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`N = 2^n\,,\qquad v = l = \frac{1}{\sqrt{N}}\,,\qquad P = t\,v^2`}
        reads={p("model.start")}
        symbols={[
          symbol("N", "N"),
          symbol("n", "n"),
          symbol("v", "v"),
          symbol("l", "l"),
          symbol("P", "P"),
          symbol("t", "t"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} v &\to -v \\ m &= \frac{t\,v + (N - t)\,l}{N} \\ v &\to 2m - v\,,\quad l \to 2m - l \end{aligned}`}
        reads={p("model.round")}
        symbols={[symbol("v", "v"), symbol("l", "l"), symbol("m", "m"), symbol("t", "t"), symbol("N", "N")]}
      />
      <p>{p("model.four")}</p>
      <Equation
        tex={String.raw`P_r = \sin^2\bigl((2r + 1)\,\theta\bigr)\,,\qquad \sin\theta = \sqrt{\frac{t}{N}}`}
        reads={p("model.closed")}
        symbols={[symbol("P_r", "Pr"), symbol("r", "r"), symbol(THETA, "theta"), symbol("t", "t"), symbol("N", "N")]}
      />
      <Equation
        tex={String.raw`r_1 \approx \frac{\pi}{4}\sqrt{\frac{N}{t}}`}
        reads={p("model.best")}
        symbols={[symbol("r_1", "r1"), symbol("N", "N"), symbol("t", "t")]}
      />
      <p>{p("model.unknown")}</p>
    </>
  );
}

export function GroverComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.two")}</p>
      <Equation
        tex={String.raw`\bar{q} = \frac{N + 1}{t + 1}\,,\qquad K_q = \frac{q + 1}{N}\ \ (t = 1)`}
        reads={p("computed.by_hand")}
        symbols={[
          symbol(String.raw`\bar{q}`, "qmean"),
          symbol("K_q", "K"),
          symbol("q", "q"),
          symbol("N", "N"),
          symbol("t", "t"),
        ]}
      />
      <p>{p("computed.draw")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.list")}</p>
    </>
  );
}

export function GroverTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.root")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TurnView />
        <figcaption className="text-center text-caption text-muted">{p("turn.caption")}</figcaption>
      </figure>
      <p>{p("sweet.turn")}</p>
      <p>{p("sweet.cannot")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.more")}{" "}
        {(["halving", "spin", "entangled", "twoways"] as const).map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}
